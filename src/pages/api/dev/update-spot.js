import fs from "fs";
import path from "path";
import { readScrollMetadata, writeScrollMetadata } from "@/libs/scroll-pipeline/scrollMetadataFs";
import { mergeBayeuxScrollMetadata, inscriptionsFromEmakis } from "@/data/bayeux-tapestry/mergeBayeuxMetadata";
import { resolvePanoramaCoordToSlice } from "@/libs/viewer/emakiCameraEngine";

const BAYEUX_INSCRIPTIONS_PATH = path.join(process.cwd(), "src/data/bayeux-tapestry/bayeux_inscriptions.json");

const clampWithRange = (val, min, max) => {
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  return Math.round(Math.min(max, Math.max(min, n)) * 10) / 10;
};
const clampAndRound = (val) => clampWithRange(val, 0, 100);
const clampAndRoundBadge = (val) => clampWithRange(val, -150, 250);

const SPOT_NAME_FIELDS = ["name", "nameen", "name_zh", "name_fr", "name_es", "name_ko"];
const SPOT_DESCRIPTION_FIELDS = ["description", "descriptionen", "description_zh", "description_fr", "description_es", "description_ko"];
const SPOT_TEXT_FIELDS = [...SPOT_NAME_FIELDS, ...SPOT_DESCRIPTION_FIELDS];
const SPOT_KIND_OPTIONS = ["highlight", "character", "architecture", "ritual", "inscription", "detail"];

const imageSlicesOf = (emakis) => emakis.filter((item) => item?.cat === "image");

function matchSliceByImageName(emakis, sliceImageName) {
  if (typeof sliceImageName !== "string" || sliceImageName === "") return null;
  const keys = [sliceImageName, sliceImageName.replace(/__+/g, "_"), sliceImageName.match(/(\d+_\d+__\d+)$/)?.[1]]
    .filter((k) => typeof k === "string" && k !== "");
  return emakis.find(
    (item) =>
      item?.cat === "image" &&
      keys.some((key) => (item.name && item.name.includes(key)) || (item.src && item.src.includes(key))),
  ) || null;
}

function findSpotInEmakis(emakis, spotId) {
  for (const emaki of emakis) {
    const found = Array.isArray(emaki?.spots) ? emaki.spots.find((s) => s && s.id === spotId) : null;
    if (found) return found;
  }
  return null;
}

function removeSpotFromEmakis(emakisList, id) {
  for (const item of emakisList) {
    if (item?.cat === "image" && Array.isArray(item.spots)) {
      item.spots = item.spots.filter((s) => s && s.id !== id);
    }
  }
}

function collectSpotIds(dataObj, emakisList) {
  const ids = new Set();
  const push = (spot) => { if (spot?.id) ids.add(spot.id); };
  (Array.isArray(dataObj?.spots) ? dataObj.spots : []).forEach(push);
  emakisList.forEach((item) => { if (Array.isArray(item?.spots)) item.spots.forEach(push); });
  return ids;
}

function resolveSliceForDelete(emakis, p) {
  if (typeof p.sliceImageName === "string" && p.sliceImageName !== "") {
    const matched = matchSliceByImageName(emakis, p.sliceImageName);
    if (matched) return matched;
  }
  if (Number.isInteger(p.sliceIndex)) {
    if (emakis[p.sliceIndex]?.cat === "image") return emakis[p.sliceIndex];
    const imageSlices = imageSlicesOf(emakis);
    if (imageSlices[p.sliceIndex]) return imageSlices[p.sliceIndex];
  }
  if (!p.sliceImageName && !Number.isInteger(p.sliceIndex)) {
    return emakis.find(
      (item) => item?.cat === "image" && Array.isArray(item.spots) && item.spots.some((s) => s && s.id === p.spotId),
    ) || null;
  }
  return null;
}

function resolveSliceForNewSpot(emakis, imageSlices, p, resolvedSliceIdx) {
  const byEmaki = (idx) => (Number.isInteger(idx) && emakis[idx]?.cat === "image" ? emakis[idx] : null);
  if (p.isPanorama && byEmaki(resolvedSliceIdx)) return emakis[resolvedSliceIdx];
  const byName = matchSliceByImageName(emakis, p.sliceImageName);
  if (byName) return byName;
  if (Number.isInteger(p.sliceIndex)) {
    if (emakis[p.sliceIndex]?.cat === "image") return emakis[p.sliceIndex];
    if (imageSlices[p.sliceIndex]) return imageSlices[p.sliceIndex];
  }
  return byEmaki(resolvedSliceIdx);
}

/** undefined / 非文字列は「未指定（既存値維持）」、空文字は「クリア」として扱う */
function readTextPatch(source) {
  const patch = {};
  for (const field of SPOT_TEXT_FIELDS) {
    if (typeof source?.[field] === "string") patch[field] = source[field].trim();
  }
  return patch;
}

const readKindPatch = (source) => (typeof source?.kind === "string" ? source.kind.trim() : undefined);

function applySpotMetadata(spot, patch, kind) {
  for (const [key, value] of Object.entries(patch)) {
    if (value === "") delete spot[key];
    else spot[key] = value;
  }
  if (kind !== undefined) {
    if (kind === "") delete spot.kind;
    else spot.kind = kind;
  }
}

function buildNewSpotMetadata(patch, kind, spotId) {
  const metadata = { name: spotId, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== "")) };
  if (kind) metadata.kind = kind;
  return metadata;
}

const generateAutoSpotId = () => `spot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function handleBatchSpotImport(res, cleanSlug, body) {
  const rawSpots = body?.spots;
  if (!Array.isArray(rawSpots) || rawSpots.length === 0) return res.status(400).json({ error: "spots 配列を1件以上指定してください" });
  let filePath;
  let data;
  try {
    const loaded = readScrollMetadata(cleanSlug);
    if (!loaded) {
      return res.status(404).json({ error: "Scroll metadata not found", slug: cleanSlug });
    }
    filePath = loaded.filePath;
    data = loaded.data;
  } catch {
    return res.status(500).json({ error: "Failed to parse scroll metadata" });
  }
  const isBayeux = data.titleen === "bayeux_tapestry";
  let bayeuxExtra = null;
  if (isBayeux) {
    try {
      bayeuxExtra = JSON.parse(fs.readFileSync(BAYEUX_INSCRIPTIONS_PATH, "utf8"));
      data = mergeBayeuxScrollMetadata(data, bayeuxExtra);
    } catch {
      return res.status(500).json({ error: "Failed to load bayeux inscriptions" });
    }
  }
  const emakis = data.emakis;
  if (!Array.isArray(emakis)) {
    return res.status(400).json({ error: "Invalid metadata" });
  }
  const imageSlices = imageSlicesOf(emakis);
  const errors = [];
  const normalizedSpots = [];
  rawSpots.forEach((raw, index) => {
    const label = `spots[${index}]`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      errors.push(`${label}: オブジェクトではありません`);
      return;
    }
    const sliceIndex = Number(raw.sliceIndex);
    if (!Number.isInteger(sliceIndex) || sliceIndex < 0 || sliceIndex >= emakis.length) {
      errors.push(`${label}: sliceIndex は 0〜${emakis.length - 1} の整数で指定してください`);
      return;
    }
    const targetSlice = imageSlices[sliceIndex] || (emakis[sliceIndex]?.cat === "image" ? emakis[sliceIndex] : null);
    if (!targetSlice) {
      errors.push(`${label}: sliceIndex ${sliceIndex} に対応する画像スライスがありません`);
      return;
    }
    const kind = readKindPatch(raw);
    if (!kind || !SPOT_KIND_OPTIONS.includes(kind)) {
      errors.push(`${label}: kind は ${SPOT_KIND_OPTIONS.join(" / ")} のいずれかで指定してください`);
      return;
    }
    const xNum = Number(raw.x);
    const yNum = Number(raw.y);
    if (!Number.isFinite(xNum) || xNum < 0 || xNum > 100) errors.push(`${label}: x は 0〜100 の数値で指定してください`);
    else if (!Number.isFinite(yNum) || yNum < 0 || yNum > 100) errors.push(`${label}: y は 0〜100 の数値で指定してください`);
    else {
      const name = typeof raw.name === "string" ? raw.name.trim() : "";
      if (!name) errors.push(`${label}: name（日本語名）は必須です`);
      else normalizedSpots.push({
        slice: targetSlice, kind, x: clampAndRound(xNum), y: clampAndRound(yNum),
        textPatch: { ...readTextPatch(raw), name },
      });
    }
  });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.slice(0, 10).join("\n"), errors, errorCount: errors.length });
  }
  for (const slice of imageSlices) slice.spots = [];
  const usedIds = new Set(
    (Array.isArray(data.spots) ? data.spots : []).map((spot) => spot?.id).filter(Boolean),
  );
  const createdIds = [];
  for (const item of normalizedSpots) {
    let id = generateAutoSpotId();
    while (usedIds.has(id)) id = generateAutoSpotId();
    usedIds.add(id);
    const metadata = {};
    for (const [key, value] of Object.entries(item.textPatch)) {
      if (value !== "") metadata[key] = value;
    }
    if (!Array.isArray(item.slice.spots)) item.slice.spots = [];
    item.slice.spots.push({ id, ...metadata, kind: item.kind, x: item.x, y: item.y });
    createdIds.push(id);
  }
  if (isBayeux && bayeuxExtra) {
    bayeuxExtra.inscriptions = inscriptionsFromEmakis(data.emakis);
    fs.writeFileSync(BAYEUX_INSCRIPTIONS_PATH, JSON.stringify(bayeuxExtra, null, 2) + "\n", "utf8");
  } else {
    writeScrollMetadata(filePath, data);
  }
  return res.status(200).json({
    ok: true,
    slug: cleanSlug,
    replaceAll: true,
    importedCount: normalizedSpots.length,
    updatedCount: normalizedSpots.length,
    spotIds: createdIds,
  });
}

/** 統合編集レイヤの全巻 x% を emakis[].spots 用のスライス内座標へ変換（emakiCameraEngine 単一SSOT） */
function panoramaSpotFieldsForEmakis(emakis, readingDirection, roundedX, roundedY, roundedRect, roundedBadgePos) {
  const resolved = resolvePanoramaCoordToSlice(emakis, roundedX, roundedY, readingDirection, roundedRect);
  if (!resolved) return { sliceIndex: undefined, x: roundedX, y: roundedY, rect: roundedRect, badgePos: roundedBadgePos };
  let rect = roundedRect;
  if (rect && resolved.rect && Number.isFinite(resolved.rect.w)) {
    rect = { ...rect, w: Math.round(Math.min(100, Math.max(1, resolved.rect.w)) * 10) / 10 };
  }
  let badgePos = roundedBadgePos;
  if (badgePos && Number.isFinite(badgePos.x)) {
    const badgeResolved = resolvePanoramaCoordToSlice(emakis, badgePos.x, roundedY, readingDirection);
    badgePos = { ...badgePos, x: badgeResolved ? badgeResolved.centerX : resolved.centerX };
  }
  return { sliceIndex: resolved.sliceIndex, x: resolved.centerX, y: resolved.centerY, rect, badgePos };
}

export default function handler(req, res) {
  if (process.env.NODE_ENV !== "development") return res.status(403).json({ error: "Development only" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const body = req.body ?? {};
  const { slug, updates, spotId, sliceIndex, sliceImageName, targetSliceIndex, x, y, rect, badgePos, kind, isNew, isPanorama, deleted } = body;
  const cleanSlug = decodeURIComponent(String(body.slug || "")).trim().replace(/^\/+|\/+$/g, "");
  if (!cleanSlug || !/^[a-zA-Z0-9_-]+$/.test(cleanSlug)) {
    return res.status(400).json({ error: "Invalid slug" });
  }
  if (body.replaceAll === true || Array.isArray(body.spots)) {
    return handleBatchSpotImport(res, cleanSlug, body);
  }
  const textFields = Object.fromEntries(
    [...SPOT_NAME_FIELDS, ...SPOT_DESCRIPTION_FIELDS].map((field) => [field, body[field]]),
  );
  const items = Array.isArray(updates)
    ? updates
    : [{ spotId, sliceIndex, sliceImageName, targetSliceIndex, x, y, rect, badgePos, kind, isNew, isPanorama, deleted, ...textFields }];
  if (items.length === 0) return res.status(400).json({ error: "No updates" });

  const clampRectVal = (v) => Math.round(Math.min(100, Math.max(1, Number(v))) * 10) / 10;
  const prepared = [];
  for (const item of items) {
    let id = item?.spotId;
    const autoGeneratedId = (id == null || id === "") && item?.isNew === true;
    if (autoGeneratedId) id = generateAutoSpotId();
    if (id == null || id === "") return res.status(400).json({ error: "Invalid spotId" });
    const isDeleted = item?.deleted === true;
    const roundedX = isDeleted ? undefined : clampAndRound(item.x);
    const roundedY = isDeleted ? undefined : clampAndRound(item.y);
    if (!isDeleted && (roundedX === null || roundedY === null)) {
      return res.status(400).json({ error: "Invalid coordinates" });
    }
    const itemRect = item.rect;
    const roundedRect =
      itemRect && typeof itemRect === "object" && Number.isFinite(itemRect.w) && Number.isFinite(itemRect.h)
        ? { w: clampRectVal(itemRect.w), h: clampRectVal(itemRect.h) }
        : null;
    let roundedBadgePos = null;
    const rawBadge = item.badgePos;
    if (rawBadge && typeof rawBadge === "object" && Number.isFinite(rawBadge.x) && Number.isFinite(rawBadge.y)) {
      const bx = clampAndRoundBadge(rawBadge.x);
      const by = clampAndRoundBadge(rawBadge.y);
      if (bx !== null && by !== null) roundedBadgePos = { x: bx, y: by };
    }
    const sliceIndexRaw = item?.sliceIndex;
    const normalizedSliceIndex =
      sliceIndexRaw !== undefined && sliceIndexRaw !== null && sliceIndexRaw !== "" && !Number.isNaN(Number(sliceIndexRaw))
        ? Number(sliceIndexRaw)
        : sliceIndexRaw;
    const rawTarget = item?.targetSliceIndex;
    const parsedTarget =
      rawTarget != null && rawTarget !== "" && Number.isInteger(Number(rawTarget))
        ? Number(rawTarget)
        : undefined;
    prepared.push({
      spotId: id, autoGeneratedId, sliceIndex: normalizedSliceIndex,
      sliceImageName: item?.sliceImageName, targetSliceIndex: parsedTarget,
      roundedX, roundedY, roundedRect, roundedBadgePos,
      kind: readKindPatch(item), textPatch: readTextPatch(item),
      isNew: item?.isNew === true, deleted: isDeleted, isPanorama: item?.isPanorama === true,
    });
  }

  let filePath;
  let data;
  try {
    const loaded = readScrollMetadata(cleanSlug);
    if (!loaded) return res.status(404).json({ error: "Scroll metadata not found", slug: cleanSlug });
    filePath = loaded.filePath;
    data = loaded.data;
  } catch {
    return res.status(500).json({ error: "Failed to parse scroll metadata" });
  }
  const isBayeux = data.titleen === "bayeux_tapestry";
  let bayeuxExtra = null;
  if (isBayeux) {
    try {
      bayeuxExtra = JSON.parse(fs.readFileSync(BAYEUX_INSCRIPTIONS_PATH, "utf8"));
      data = mergeBayeuxScrollMetadata(data, bayeuxExtra);
    } catch {
      return res.status(500).json({ error: "Failed to load bayeux inscriptions" });
    }
  }
  const emakis = data.emakis;
  if (!Array.isArray(emakis)) return res.status(400).json({ error: "Invalid metadata" });

  const usedSpotIds = collectSpotIds(data, emakis);
  for (const p of prepared) {
    if (p.autoGeneratedId) {
      while (usedSpotIds.has(p.spotId)) p.spotId = generateAutoSpotId();
    }
    usedSpotIds.add(p.spotId);
  }
  const readingDirection = data?.readingDirection === "ltr" ? "ltr" : "rtl";

  for (const p of prepared) {
    const usePanorama = !isBayeux && (Array.isArray(data.spots) || (Array.isArray(data.panels) && data.panels.length > 0));
    if (usePanorama) {
      data.spots = Array.isArray(data.spots) ? data.spots : [];
      const panoIdx = data.spots.findIndex((s) => s && s.id === p.spotId);
      if (p.deleted === true) {
        if (panoIdx !== -1) data.spots.splice(panoIdx, 1);
        removeSpotFromEmakis(emakis, p.spotId);
        continue;
      }
      if (panoIdx !== -1) {
        const panoSpot = data.spots[panoIdx];
        panoSpot.x = p.roundedX;
        panoSpot.y = p.roundedY;
        if (p.roundedRect) panoSpot.rect = p.roundedRect;
        if (p.roundedBadgePos) panoSpot.badgePos = p.roundedBadgePos;
        applySpotMetadata(panoSpot, p.textPatch, p.kind);
        continue;
      }
      data.spots.push({
        id: p.spotId,
        ...buildNewSpotMetadata(p.textPatch, p.kind, p.spotId),
        x: p.roundedX,
        y: p.roundedY,
        ...(p.roundedRect ? { rect: p.roundedRect } : {}),
        ...(p.roundedBadgePos ? { badgePos: p.roundedBadgePos } : {}),
      });
      continue;
    }

    if (p.deleted === true) {
      const slice = resolveSliceForDelete(emakis, p);
      if (slice && Array.isArray(slice.spots)) {
        slice.spots = slice.spots.filter((s) => s && s.id !== p.spotId);
        continue;
      }
      return res.status(404).json({ error: "Spot not found", spotId: p.spotId });
    }

    let storeX = p.roundedX;
    let storeY = p.roundedY;
    let storeRect = p.roundedRect;
    let storeBadgePos = p.roundedBadgePos;
    let resolvedSliceIdx = p.sliceIndex;
    if (p.isPanorama) {
      const converted = panoramaSpotFieldsForEmakis(
        emakis, readingDirection, p.roundedX, p.roundedY, p.roundedRect, p.roundedBadgePos,
      );
      storeX = converted.x;
      storeY = converted.y;
      storeRect = converted.rect;
      storeBadgePos = converted.badgePos;
      if (Number.isInteger(converted.sliceIndex)) resolvedSliceIdx = converted.sliceIndex;
    }

    const imageSlices = imageSlicesOf(emakis);
    const spot = findSpotInEmakis(emakis, p.spotId);
    if (spot) {
      let currentSlice = null;
      let currentIdx = -1;
      for (const slice of imageSlices) {
        if (!Array.isArray(slice.spots)) continue;
        const idx = slice.spots.findIndex((s) => s && s.id === p.spotId);
        if (idx !== -1) {
          currentSlice = slice;
          currentIdx = idx;
          break;
        }
      }
      const tsi = Number.isInteger(p.targetSliceIndex) ? p.targetSliceIndex : resolvedSliceIdx;
      if (Number.isInteger(tsi) && emakis[tsi]?.cat === "image" && emakis[tsi] !== currentSlice && currentSlice && currentIdx !== -1) {
        currentSlice.spots.splice(currentIdx, 1);
        const targetSlice = emakis[tsi];
        targetSlice.spots = Array.isArray(targetSlice.spots) ? targetSlice.spots : [];
        targetSlice.spots.push(spot);
      }
      spot.x = storeX;
      spot.y = storeY;
      if (storeRect) spot.rect = storeRect;
      if (storeBadgePos) spot.badgePos = storeBadgePos;
      applySpotMetadata(spot, p.textPatch, p.kind);
      continue;
    }

    const slice = resolveSliceForNewSpot(emakis, imageSlices, p, resolvedSliceIdx);
    if (slice) {
      if (!Array.isArray(slice.spots)) slice.spots = [];
      slice.spots.push({
        id: p.spotId,
        ...buildNewSpotMetadata(p.textPatch, p.kind, p.spotId),
        x: storeX,
        y: storeY,
        ...(storeRect ? { rect: storeRect } : {}),
        ...(storeBadgePos ? { badgePos: storeBadgePos } : {}),
      });
      continue;
    }
    return res.status(404).json({ error: "Spot not found", spotId: p.spotId });
  }

  if (isBayeux && bayeuxExtra) {
    bayeuxExtra.inscriptions = inscriptionsFromEmakis(data.emakis);
    fs.writeFileSync(BAYEUX_INSCRIPTIONS_PATH, JSON.stringify(bayeuxExtra, null, 2) + "\n", "utf8");
  } else {
    writeScrollMetadata(filePath, data);
  }
  return res.status(200).json({
    ok: true,
    slug: cleanSlug,
    updatedCount: items.length,
    spotIds: prepared.map((p) => p.spotId),
  });
}