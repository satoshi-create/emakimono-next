import {
  buildSceneLayoutFromEmakis,
  computeZoomStripRange,
  sceneIndexAtContentX,
  sceneWidthPx,
} from "@/utils/emakiContentWindow";

/** スライス境界上では直後の image を優先（第4段左端で第3段 image が選ばれるのを防ぐ） */
export function sceneIndexAtContentXForZoom(emakis, contentX, rowHeightPx) {
  const idx = sceneIndexAtContentX(emakis, contentX, rowHeightPx);
  if (!emakis?.length || !(rowHeightPx > 0)) return idx;
  const layout = buildSceneLayoutFromEmakis(emakis, rowHeightPx);
  const x = Number.isFinite(contentX) ? contentX : 0;
  for (let i = 0; i < layout.widths.length - 1; i += 1) {
    if (!(layout.widths[i] > 0)) continue;
    const boundary = layout.starts[i] + layout.widths[i];
    if (Math.abs(x - boundary) < 0.5 && emakis[i + 1]?.cat === "image") return i + 1;
  }
  return idx;
}

export function contentXFromArticleClientPoint({
  scrollLeftPx,
  rect,
  clientX,
  isLtr,
}) {
  if (!rect) return 0;
  const focusX = Number.isFinite(clientX)
    ? clientX
    : rect.left + rect.width / 2;
  if (isLtr) {
    return (scrollLeftPx || 0) + (focusX - rect.left);
  }
  return Math.abs(scrollLeftPx || 0) + (rect.right - focusX);
}

export function computeArticleStageInsetX(articleRect, stageRect) {
  if (!articleRect || !stageRect) return 0;
  if (Math.abs(articleRect.width - stageRect.width) <= 1) return 0;
  return articleRect.left - stageRect.left;
}

export function computeArticleToStripHeightScale(rowHeightPx, articleUnitHeightPx) {
  if (!(articleUnitHeightPx > 0)) return 1;
  const row = rowHeightPx > 0 ? rowHeightPx : articleUnitHeightPx;
  return row / articleUnitHeightPx;
}

export function computeZoomAlignPanXContent({
  emakis,
  centerIndex,
  rowHeightPx,
  stageWidthPx,
  zoomMinSlices,
  articleWidthPx,
  scrollAlongPx,
  articleInsetX,
  k,
  isLtr,
}) {
  const items = emakis;
  if (!items?.length || !(rowHeightPx > 0)) return 0;
  const stageW = stageWidthPx || 0;
  const articleW = articleWidthPx || 0;
  const insetX = Number.isFinite(articleInsetX) ? articleInsetX : 0;
  const scaleK = Number.isFinite(k) && k > 0 ? k : 1;
  const { from, to } = computeZoomStripRange(
    items,
    centerIndex,
    rowHeightPx,
    stageW,
    zoomMinSlices
  );
  let offsetFrom = 0;
  for (let i = 0; i < from; i += 1) {
    offsetFrom += sceneWidthPx(items[i], rowHeightPx);
  }
  let stripWidth = 0;
  for (let i = from; i <= to; i += 1) {
    stripWidth += sceneWidthPx(items[i], rowHeightPx);
  }
  const scrollAlong = Number.isFinite(scrollAlongPx) ? scrollAlongPx : 0;
  const viewportCenterFromStart = (scrollAlong + articleW / 2 + insetX) * scaleK;
  const deltaFromStripCenter =
    viewportCenterFromStart - offsetFrom - stripWidth / 2;
  return isLtr ? -deltaFromStripCenter : deltaFromStripCenter;
}

export function computeTouchAnchoredPanAdjust({
  alignPanXContent,
  clientX,
  clientY,
  stageRect,
  startScale,
}) {
  const alignAtCenter = Number.isFinite(alignPanXContent) ? alignPanXContent : 0;
  if (
    !stageRect ||
    !(startScale > 0) ||
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY)
  ) {
    return {
      initialPanX: alignAtCenter,
      initialPanY: 0,
      contentPanAdjust: 0,
    };
  }
  const stageCenterX = stageRect.left + stageRect.width / 2;
  const stageCenterY = stageRect.top + stageRect.height / 2;
  const initialPanX = alignAtCenter - (clientX - stageCenterX) / startScale;
  const initialPanY = -(clientY - stageCenterY) / startScale;
  return {
    initialPanX,
    initialPanY,
    contentPanAdjust: initialPanX - alignAtCenter,
  };
}

export function computeZoomRealignScreenPan({
  alignPanXContent,
  contentPanAdjust,
  scale,
}) {
  const alignPanX = Number.isFinite(alignPanXContent) ? alignPanXContent : 0;
  const adjust = Number.isFinite(contentPanAdjust) ? contentPanAdjust : 0;
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return (alignPanX + adjust) * safeScale;
}

/** DOM 実測を 1 箇所に集約（ズーム突入・アライン用） */
export function readZoomViewportSnapshot(articleEl, stageEl, isLtr) {
  const stageW = stageEl?.clientWidth || articleEl?.clientWidth || 0;
  const articleW = articleEl?.clientWidth || 0;
  let articleInsetX = 0;
  if (Math.abs(stageW - articleW) > 1) {
    const articleRect = articleEl?.getBoundingClientRect?.();
    const stageRect = stageEl?.getBoundingClientRect?.();
    if (articleRect && stageRect) {
      articleInsetX = computeArticleStageInsetX(articleRect, stageRect);
    }
  }
  const articleUnitHeightPx = articleEl
    ? articleEl.offsetHeight || articleEl.clientHeight || 0
    : 0;
  const scrollLeftPx = articleEl?.scrollLeft ?? 0;
  const scrollAlongPx = isLtr
    ? Math.max(0, scrollLeftPx)
    : Math.abs(scrollLeftPx);
  return {
    stageWidthPx: stageW,
    articleWidthPx: articleW,
    articleInsetX,
    articleUnitHeightPx,
    scrollLeftPx,
    scrollAlongPx,
  };
}