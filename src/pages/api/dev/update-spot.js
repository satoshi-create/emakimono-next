import fs from "fs";
import path from "path";
import {
  readScrollMetadata,
  writeScrollMetadata,
} from "@/libs/scroll-pipeline/scrollMetadataFs";
import { mergeBayeuxScrollMetadata, inscriptionsFromEmakis } from "@/data/bayeux-tapestry/mergeBayeuxMetadata";
import { resolvePanoramaCoordToSlice } from "@/hooks/emaki/useEmakiSpotNavigation";

const BAYEUX_INSCRIPTIONS_PATH = path.join(
  process.cwd(),
  "src/data/bayeux-tapestry/bayeux_inscriptions.json"
);

function clampAndRound(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  const clamped = Math.min(100, Math.max(0, n));
  return Math.round(clamped * 10) / 10;
}

function clampAndRoundBadge(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  const clamped = Math.min(250, Math.max(-150, n));
  return Math.round(clamped * 10) / 10;
}

/** 統合編集レイヤの全巻 x% を emakis[].spots 用のスライス内座標へ変換 */
function panoramaSpotFieldsForEmakis(emakis, readingDirection, roundedX, roundedY, roundedRect, roundedBadgePos) {
  const resolved = resolvePanoramaCoordToSlice(
    emakis,
    roundedX,
    roundedY,
    readingDirection,
  );
  if (!resolved) {
    return {
      sliceIndex: undefined,
      x: roundedX,
      y: roundedY,
      rect: roundedRect,
      badgePos: roundedBadgePos,
    };
  }
  const imageSlices = emakis.filter((item) => item?.cat === "image");
  const target = imageSlices[resolved.sliceIndex] ?? emakis[resolved.sliceIndex];
  const sliceIdx = target ? emakis.indexOf(target) : resolved.sliceIndex;
  const widths = imageSlices.map((s) =>
    Number.isFinite(Number(s.srcWidth)) && Number(s.srcWidth) > 0
      ? Number(s.srcWidth)
      : 1,
  );
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) || 1;
  const sliceSpan =
    (Number.isFinite(Number(target?.srcWidth)) && Number(target.srcWidth) > 0
      ? Number(target.srcWidth)
      : 1) /
    totalWidth *
    100;
  let rect = roundedRect;
  if (rect && Number.isFinite(rect.w) && sliceSpan > 0) {
    rect = {
      ...rect,
      w: Math.round(Math.min(100, Math.max(1, (rect.w / sliceSpan) * 100)) * 10) / 10,
    };
  }
  let badgePos = roundedBadgePos;
  if (badgePos && Number.isFinite(badgePos.x) && sliceSpan > 0) {
    const badgeResolved = resolvePanoramaCoordToSlice(
      emakis,
      badgePos.x,
      roundedY,
      readingDirection,
    );
    const localBadgeX =
      badgeResolved?.centerX != null
        ? badgeResolved.centerX
        : resolved.centerX;
    badgePos = { ...badgePos, x: localBadgeX };
  }
  return {
    sliceIndex: sliceIdx,
    x: resolved.centerX,
    y: roundedY,
    rect,
    badgePos,
  };
}

export default function handler(req, res) {
  if (process.env.NODE_ENV !== "development") {
    return res.status(403).json({ error: "Development only" });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    slug,
    updates,
    spotId,
    sliceIndex,
    x,
    y,
    rect,
    badgePos,
    name,
    nameen,
    description,
    isNew,
    isPanorama,
  } = req.body ?? {};

  const cleanSlug = decodeURIComponent(String(req.body.slug || "")).trim().replace(/^\/+|\/+$/g, "");
  if (!cleanSlug || !/^[a-zA-Z0-9_-]+$/.test(cleanSlug)) {
    return res.status(400).json({ error: "Invalid slug" });
  }

  const items = Array.isArray(updates)
    ? updates
    : [
        {
          spotId,
          sliceIndex,
          x,
          y,
          rect,
          badgePos,
          name,
          nameen,
          description,
          isNew,
          isPanorama,
        },
      ];

  if (items.length === 0) {
    return res.status(400).json({ error: "No updates" });
  }

  function findSpot(emakis, spotId) {
    for (const emaki of emakis) {
      if (!Array.isArray(emaki?.spots)) continue;
      const found = emaki.spots.find((s) => s && s.id === spotId);
      if (found) return found;
    }
    return null;
  }

  function removeSpotFromEmakis(emakisList, id) {
    for (const item of emakisList) {
      if (item?.cat !== "image" || !Array.isArray(item.spots)) continue;
      item.spots = item.spots.filter((s) => s && s.id !== id);
    }
  }

  const prepared = [];
  for (const item of items) {
    const id = item?.spotId;
    if (id == null || id === "") {
      return res.status(400).json({ error: "Invalid spotId" });
    }

    const isDeleted = item?.deleted === true;
    let roundedX;
    let roundedY;
    if (!isDeleted) {
      roundedX = clampAndRound(item.x);
      roundedY = clampAndRound(item.y);
      if (roundedX === null || roundedY === null) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }
    }

    let roundedRect = null;
    const itemRect = item.rect;
    if (
      itemRect &&
      typeof itemRect === "object" &&
      Number.isFinite(itemRect.w) &&
      Number.isFinite(itemRect.h)
    ) {
      const w =
        Math.round(Math.min(100, Math.max(1, itemRect.w)) * 10) / 10;
      const h =
        Math.round(Math.min(100, Math.max(1, itemRect.h)) * 10) / 10;
      roundedRect = { w, h };
    }

    let roundedBadgePos = null;
    const badgePos = item.badgePos;
    if (
      badgePos &&
      typeof badgePos === "object" &&
      Number.isFinite(badgePos.x) &&
      Number.isFinite(badgePos.y)
    ) {
      const bx = clampAndRoundBadge(badgePos.x);
      const by = clampAndRoundBadge(badgePos.y);
      if (bx !== null && by !== null) {
        roundedBadgePos = { x: bx, y: by };
      }
    }

    const sliceIndexRaw = item?.sliceIndex;
    const normalizedSliceIndex =
      sliceIndexRaw !== undefined &&
      sliceIndexRaw !== null &&
      sliceIndexRaw !== "" &&
      !Number.isNaN(Number(sliceIndexRaw))
        ? Number(sliceIndexRaw)
        : sliceIndexRaw;

    const targetSliceIndexRaw = item?.targetSliceIndex;
    const targetSliceIndex =
      targetSliceIndexRaw != null &&
      targetSliceIndexRaw !== "" &&
      Number.isInteger(Number(targetSliceIndexRaw))
        ? Number(targetSliceIndexRaw)
        : undefined;

    prepared.push({
      spotId: id,
      sliceIndex: normalizedSliceIndex,
      sliceImageName: item?.sliceImageName,
      targetSliceIndex,
      roundedX,
      roundedY,
      roundedRect,
      roundedBadgePos,
      name: item?.name,
      nameen: item?.nameen,
      description:
        typeof item?.description === "string" ? item.description.trim() : undefined,
      isNew: item?.isNew === true,
      deleted: isDeleted,
      isPanorama: item?.isPanorama === true,
    });
  }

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

  const readingDirection = data?.readingDirection === "ltr" ? "ltr" : "rtl";

  for (const p of prepared) {
    const hasPanelsPipeline =
      Array.isArray(data.panels) && data.panels.length > 0;
    const usePanorama =
      !isBayeux &&
      (Array.isArray(data.spots) || hasPanelsPipeline);
    if (usePanorama) {
      data.spots = Array.isArray(data.spots) ? data.spots : [];
      const panoIdx = data.spots.findIndex((s) => s && s.id === p.spotId);

      if (p.deleted === true) {
        if (panoIdx !== -1) {
          data.spots.splice(panoIdx, 1);
        }
        removeSpotFromEmakis(emakis, p.spotId);
        continue;
      }

      if (panoIdx !== -1) {
        const panoSpot = data.spots[panoIdx];
        panoSpot.x = p.roundedX;
        panoSpot.y = p.roundedY;
        if (p.roundedRect) {
          panoSpot.rect = p.roundedRect;
        }
        if (p.roundedBadgePos) {
          panoSpot.badgePos = p.roundedBadgePos;
        }
        if (p.name != null && p.name !== "") {
          panoSpot.name = p.name;
        }
        if (p.nameen != null && p.nameen !== "") {
          panoSpot.nameen = p.nameen;
        }
        if (p.description != null && p.description !== "") {
          panoSpot.description = p.description;
        }
        continue;
      }

      data.spots.push({
        id: p.spotId,
        name: p.name || p.spotId,
        ...(p.nameen ? { nameen: p.nameen } : {}),
        ...(p.description ? { description: p.description } : {}),
        x: p.roundedX,
        y: p.roundedY,
        ...(p.roundedRect ? { rect: p.roundedRect } : {}),
        ...(p.roundedBadgePos ? { badgePos: p.roundedBadgePos } : {}),
      });
      continue;
    }

    if (p.deleted === true) {
      const sliceIdx = p.sliceIndex;
      const sliceImageName = p.sliceImageName;
      const imageSlices = emakis.filter((item) => item?.cat === "image");
      const hasSliceImageName =
        typeof sliceImageName === "string" && sliceImageName !== "";
      const hasSliceIndex =
        Number.isInteger(sliceIdx) && imageSlices[sliceIdx];
      let slice = null;
      if (hasSliceImageName) {
        const normalizedSliceKey = sliceImageName.replace(/__+/g, "_");
        const trailingSliceKey = sliceImageName.match(/(\d+_\d+__\d+)$/)?.[1];
        const sliceMatchKeys = [
          sliceImageName,
          normalizedSliceKey,
          trailingSliceKey,
        ].filter((key) => typeof key === "string" && key !== "");
        slice = emakis.find((item) => {
          if (item?.cat !== "image") return false;
          return sliceMatchKeys.some(
            (key) =>
              (item.name && item.name.includes(key)) ||
              (item.src && item.src.includes(key))
          );
        });
      }
      if (!slice && hasSliceIndex) {
        slice = imageSlices[sliceIdx];
      }
      if (
        !slice &&
        !hasSliceImageName &&
        !Number.isInteger(sliceIdx)
      ) {
        slice = emakis.find(
          (item) =>
            item?.cat === "image" &&
            Array.isArray(item.spots) &&
            item.spots.some((s) => s && s.id === p.spotId)
        );
      }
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
    if (p.isPanorama && !p.deleted) {
      const converted = panoramaSpotFieldsForEmakis(
        emakis,
        readingDirection,
        p.roundedX,
        p.roundedY,
        p.roundedRect,
        p.roundedBadgePos,
      );
      storeX = converted.x;
      storeY = converted.y;
      storeRect = converted.rect;
      storeBadgePos = converted.badgePos;
      if (Number.isInteger(converted.sliceIndex)) {
        resolvedSliceIdx = converted.sliceIndex;
      }
    }

    const spot = findSpot(emakis, p.spotId);
    if (spot) {
      const imageSlices = emakis.filter((item) => item?.cat === "image");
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
      const tsi =
        Number.isInteger(p.targetSliceIndex) ? p.targetSliceIndex : resolvedSliceIdx;
      if (
        Number.isInteger(tsi) &&
        emakis[tsi]?.cat === "image" &&
        emakis[tsi] !== currentSlice &&
        currentSlice &&
        currentIdx !== -1
      ) {
        currentSlice.spots.splice(currentIdx, 1);
        const targetSlice = emakis[tsi];
        targetSlice.spots = Array.isArray(targetSlice.spots)
          ? targetSlice.spots
          : [];
        targetSlice.spots.push(spot);
      }
      spot.x = storeX;
      spot.y = storeY;
      if (storeRect) {
        spot.rect = storeRect;
      }
      if (storeBadgePos) {
        spot.badgePos = storeBadgePos;
      }
      if (p.name != null && p.name !== "") {
        spot.name = p.name;
      }
      if (p.nameen != null && p.nameen !== "") {
        spot.nameen = p.nameen;
      }
      if (p.description != null && p.description !== "") {
        spot.description = p.description;
      }
      continue;
    }

    const sliceIdx = p.sliceIndex;
    const sliceImageName = p.sliceImageName;
    const imageSlices = emakis.filter((item) => item?.cat === "image");
    let slice = null;
    if (typeof sliceImageName === "string" && sliceImageName !== "") {
      const normalizedSliceKey = sliceImageName.replace(/__+/g, "_");
      const trailingSliceKey = sliceImageName.match(/(\d+_\d+__\d+)$/)?.[1];
      const sliceMatchKeys = [
        sliceImageName,
        normalizedSliceKey,
        trailingSliceKey,
      ].filter((key) => typeof key === "string" && key !== "");
      slice = emakis.find((item) => {
        if (item?.cat !== "image") return false;
        return sliceMatchKeys.some(
          (key) =>
            (item.name && item.name.includes(key)) ||
            (item.src && item.src.includes(key))
        );
      });
    }
    if (
      !slice &&
      Number.isInteger(resolvedSliceIdx) &&
      emakis[resolvedSliceIdx]?.cat === "image"
    ) {
      slice = emakis[resolvedSliceIdx];
    }
    if (!slice && Number.isInteger(sliceIdx) && imageSlices[sliceIdx]) {
      slice = imageSlices[sliceIdx];
    }
    if (slice) {
      if (!Array.isArray(slice.spots)) {
        slice.spots = [];
      }
      slice.spots.push({
        id: p.spotId,
        name: p.name || p.spotId,
        ...(p.nameen ? { nameen: p.nameen } : {}),
        ...(p.description ? { description: p.description } : {}),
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
    fs.writeFileSync(
      BAYEUX_INSCRIPTIONS_PATH,
      JSON.stringify(bayeuxExtra, null, 2) + "\n",
      "utf8"
    );
  } else {
    writeScrollMetadata(filePath, data);
  }

  return res.status(200).json({
    ok: true,
    slug: cleanSlug,
    updatedCount: items.length,
  });
}