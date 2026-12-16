/**
 * Panorama spot list: merge data.spots with quiz targets, dedupe by spot id / quizQuestionId.
 */

import { useEffect, useMemo, useState } from "react";
import {
  getAddedSpotsForSlug,
  getPendingUpdatesForSlug,
  resolveEffectiveQuizQuestionTarget,
  subscribePendingUpdates,
  normalizeEditSlug,
} from "@/components/emaki/viewer/spotPins/spotPinsEditStore";
import {
  buildPanoramaLayout,
  getSliceStripBounds,
  round1,
  round2,
  stripLocalPercentToPanoramaPercent,
} from "@/libs/viewer/emakiCameraEngine";

const makeQuizSpot = (q, target) => ({
  id: `quiz_target_${q.id}`,
  quizQuestionId: q.id,
  name: `【Q${q.order ?? ""}】${q.jumpLabelJa || q.id}`,
  x: target.x, y: target.y,
  rect: { w: target.w ?? 6, h: target.h ?? 12 },
  scale: target.scale ?? 4.6, hidden: true, isPanorama: true,
});

function removeQuizSpots(byId, quizQuestionIds, q) {
  for (const [id, spot] of [...byId.entries()]) {
    if (spot.quizQuestionId === q.id || id === `quiz_target_${q.id}`) byId.delete(id);
  }
  quizQuestionIds.delete(q.id);
}

function applyDevQuizTargetOverrides(byId, quizQuestionIds, slug, quizQuestions) {
  if (process.env.NODE_ENV !== "development" || !slug) return;
  for (const q of Array.isArray(quizQuestions) ? quizQuestions : []) {
    if (!q?.id) continue;
    const effective = resolveEffectiveQuizQuestionTarget(slug, q.id, q?.target);
    if (effective === null) {
      removeQuizSpots(byId, quizQuestionIds, q);
      continue;
    }
    if (typeof effective?.x !== "number" || typeof effective?.y !== "number") continue;
    removeQuizSpots(byId, quizQuestionIds, q);
    byId.set(`quiz_target_${q.id}`, makeQuizSpot(q, effective));
    quizQuestionIds.add(q.id);
  }
}

function convertAddedSpotToPanorama(added, layout, emakisList) {
  if (Number.isFinite(added.panoramaX) && Number.isFinite(added.panoramaY)) {
    return { ...added, id: added.spotId, x: round1(added.panoramaX), y: round1(added.panoramaY), isPanorama: true };
  }
  if (added.isPanorama === true) {
    return { ...added, id: added.spotId, x: round1(Number(added.x)), y: round1(Number(added.y)), isPanorama: true };
  }
  let slice = null;
  if (Number.isInteger(added.sliceIndex)) {
    slice =
      layout.slices.find((s) => s.emakiIndex === added.sliceIndex) ||
      layout.slices.find((s) => s.imageSliceIndex === added.sliceIndex) ||
      null;
  }
  if (!slice && added.sliceImageName) {
    slice = layout.slices.find((s) => {
      const item = emakisList[s.emakiIndex];
      if (!item) return false;
      const name = typeof item.name === "string" ? item.name : "";
      const src = typeof item.src === "string" ? item.src : "";
      return name.includes(added.sliceImageName) || src.includes(added.sliceImageName);
    }) || null;
  }
  if (!slice) return null;
  const localX = Number(added.x);
  const localY = Number(added.y);
  if (!Number.isFinite(localX) || !Number.isFinite(localY)) return null;
  return {
    ...added,
    id: added.spotId,
    x: round1(slice.leftPct + (localX / 100) * slice.spanPct),
    y: localY,
    isPanorama: true,
  };
}

function applyDevSpotDeltaOverrides(byId, editSlug, layout, emakisList) {
  const added = getAddedSpotsForSlug(editSlug);
  for (const a of added) {
    if (!a?.spotId) continue;
    const converted = convertAddedSpotToPanorama(a, layout, emakisList);
    if (converted) byId.set(converted.id, converted);
  }
  const pending = getPendingUpdatesForSlug(editSlug);
  if (!pending) return;
  for (const [key, patch] of pending.entries()) {
    if (!patch) continue;
    if (patch.quizQuestionId || String(key).startsWith("quiz_target_")) continue;
    if (patch.deleted === true) {
      const delId = patch.spotId || String(key).split("::")[0];
      if (delId) byId.delete(delId);
      continue;
    }
    const spotId = patch.spotId || key;
    const existing = byId.get(spotId);
    if (existing) {
      const next = { ...existing, id: existing.id, isPanorama: true };
      for (const [field, value] of Object.entries(patch)) {
        if (value !== undefined && field !== "deleted" && field !== "stripBounds") next[field] = value;
      }
      byId.set(spotId, next);
    } else if (patch.isNew === true && Number.isFinite(patch.x) && Number.isFinite(patch.y)) {
      byId.set(spotId, { ...patch, id: spotId, isPanorama: true });
    }
  }
}

export function buildPanoramaSpots(data, quizQuestions = [], slug = "") {
  const byId = new Map();
  const quizQuestionIds = new Set();
  for (const s of Array.isArray(data?.spots) ? data.spots : []) {
    if (s?.id == null) continue;
    byId.set(s.id, { ...s, isPanorama: true });
    if (s.quizQuestionId != null) quizQuestionIds.add(s.quizQuestionId);
  }
  const emakisList = Array.isArray(data?.emakis) ? data.emakis : [];
  const layout = buildPanoramaLayout(emakisList, data?.readingDirection === "ltr" ? "ltr" : "rtl");
  for (const slice of layout.slices) {
    const spots = emakisList[slice.emakiIndex]?.spots;
    if (!Array.isArray(spots)) continue;
    for (const s of spots) {
      if (s?.id == null || byId.has(s.id)) continue;
      let fullRect;
      if (s.rect && Number.isFinite(Number(s.rect.w))) {
        fullRect = { ...s.rect, w: round2((Number(s.rect.w) / 100) * slice.spanPct) };
      } else {
        fullRect = {
          w: round2((22 / 100) * slice.spanPct),
          h: 28,
        };
      }
      const fullBadgePos = s.badgePos && Number.isFinite(Number(s.badgePos.x))
        ? { ...s.badgePos, x: round1(slice.leftPct + (Number(s.badgePos.x) / 100) * slice.spanPct) }
        : s.badgePos;
      byId.set(s.id, {
        ...s,
        x: round1(slice.leftPct + ((Number(s.x) || 0) / 100) * slice.spanPct),
        ...(fullRect ? { rect: fullRect } : {}),
        ...(fullBadgePos ? { badgePos: fullBadgePos } : {}),
        isPanorama: true,
      });
      if (s.quizQuestionId != null) quizQuestionIds.add(s.quizQuestionId);
    }
  }
  for (const q of Array.isArray(quizQuestions) ? quizQuestions : []) {
    const target = q?.target;
    if (!target || typeof target.x !== "number" || typeof target.y !== "number") continue;
    if (byId.has(`quiz_target_${q.id}`) || quizQuestionIds.has(q.id)) continue;
    byId.set(`quiz_target_${q.id}`, makeQuizSpot(q, target));
    quizQuestionIds.add(q.id);
  }
  const editSlug = process.env.NODE_ENV === "development" ? normalizeEditSlug(slug || data?.titleen || "") : "";
  if (editSlug) {
    applyDevSpotDeltaOverrides(byId, editSlug, layout, emakisList);
    applyDevQuizTargetOverrides(byId, quizQuestionIds, editSlug, quizQuestions);
  }
  const panoramaSpots = Array.from(byId.values());
  return { panoramaSpots, hasPanoramaSpots: panoramaSpots.length > 0 };
}

export function usePanoramaSpots(data, quizQuestions = [], slug = "") {
  const editSlug = normalizeEditSlug(slug || data?.titleen || "");
  const [storeTick, setStoreTick] = useState(0);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !editSlug) return undefined;
    return subscribePendingUpdates(() => setStoreTick((n) => n + 1));
  }, [editSlug]);
  return useMemo(() => buildPanoramaSpots(data, quizQuestions, editSlug), [data, quizQuestions, editSlug, storeTick]);
}

/** ズーム帯（strip）を構成するスライス群のパノラマ水平レンジを解決 */
export function resolveStripBoundsForSlices(allEmakis, stripSlices, readingDirection = "rtl") {
  if (!Array.isArray(stripSlices) || stripSlices.length === 0) return null;
  const emakis = Array.isArray(allEmakis) ? allEmakis : [];
  const layout = buildPanoramaLayout(emakis, readingDirection === "ltr" ? "ltr" : "rtl");
  if (!layout.slices.length) return null;
  const indexBySrc = new Map();
  for (const slice of layout.slices) {
    const item = emakis[slice.emakiIndex];
    if (item?.src) indexBySrc.set(item.src, slice.emakiIndex);
  }
  let stripLeftPct = Infinity;
  let stripRightPct = -Infinity;
  for (const s of stripSlices) {
    const keyNum = Number(s.key);
    const emakiIndex = Number.isInteger(keyNum) ? keyNum : s.src ? indexBySrc.get(s.src) : undefined;
    const bounds = emakiIndex === undefined ? null : getSliceStripBounds(layout, emakiIndex);
    if (!bounds) continue;
    stripLeftPct = Math.min(stripLeftPct, bounds.leftPct);
    stripRightPct = Math.max(stripRightPct, bounds.leftPct + bounds.spanPct);
  }
  if (!Number.isFinite(stripLeftPct) || !Number.isFinite(stripRightPct)) return null;
  return { leftPct: stripLeftPct, spanPct: Math.max(0.001, stripRightPct - stripLeftPct) };
}

/** 全巻パノラマ座標 ➔ ズーム帯（strip）写像 */
export function mapPanoramaSpotsToStrip(panoramaSpots, allEmakis, stripSlices, readingDirection = "rtl") {
  if (!Array.isArray(panoramaSpots) || panoramaSpots.length === 0) return [];
  if (!Array.isArray(stripSlices) || stripSlices.length === 0) return panoramaSpots;
  const stripBounds = resolveStripBoundsForSlices(allEmakis, stripSlices, readingDirection);
  if (!stripBounds) return panoramaSpots;
  const stripLeftPct = stripBounds.leftPct;
  const stripSpanPct = stripBounds.spanPct;
  const toStripX = (v) => ((Number(v) - stripLeftPct) / stripSpanPct) * 100;
  return panoramaSpots.map((spot) => ({
    ...spot,
    stripBounds: { leftPct: stripLeftPct, spanPct: stripSpanPct },
    x: toStripX(spot.x),
    rect: spot.rect ? { ...spot.rect, w: spot.rect?.w ? (spot.rect.w / stripSpanPct) * 100 : spot.rect.w } : spot.rect,
    badgePos: spot.badgePos && Number.isFinite(Number(spot.badgePos.x))
      ? { ...spot.badgePos, x: toStripX(spot.badgePos.x) } : spot.badgePos,
  }));
}

export function unmapStripCoordToPanorama({ x, w }, stripBounds) {
  return stripLocalPercentToPanoramaPercent(x, stripBounds, w);
}