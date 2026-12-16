/**
 * Panorama spot list: merge data.spots with quiz targets, dedupe by spot id / quizQuestionId.
 */

import { useEffect, useMemo, useState } from "react";
import {
  resolveEffectiveQuizQuestionTarget,
  subscribePendingUpdates,
  normalizeEditSlug,
} from "@/components/emaki/viewer/spotPins/spotPinsEditStore";
import {
  buildPanoramaLayout,
  getSliceStripBounds,
  round1,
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
      const fullRect = s.rect && Number.isFinite(Number(s.rect.w))
        ? { ...s.rect, w: (Number(s.rect.w) / 100) * slice.spanPct } : s.rect;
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
  if (editSlug) applyDevQuizTargetOverrides(byId, quizQuestionIds, editSlug, quizQuestions);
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

/** 全巻パノラマ座標 ➔ ズーム帯（strip）写像 */
export function mapPanoramaSpotsToStrip(panoramaSpots, allEmakis, stripSlices, readingDirection = "rtl") {
  if (!Array.isArray(panoramaSpots) || panoramaSpots.length === 0) return [];
  if (!Array.isArray(stripSlices) || stripSlices.length === 0) return panoramaSpots;
  const emakis = Array.isArray(allEmakis) ? allEmakis : [];
  const layout = buildPanoramaLayout(emakis, readingDirection === "ltr" ? "ltr" : "rtl");
  if (!layout.slices.length) return panoramaSpots;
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
  if (!Number.isFinite(stripLeftPct) || !Number.isFinite(stripRightPct)) return panoramaSpots;
  const stripSpanPct = Math.max(0.001, stripRightPct - stripLeftPct);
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