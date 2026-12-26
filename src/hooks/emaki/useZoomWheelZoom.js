/**
 * useZoomWheelZoom — Ctrl/⌘+ホイールおよびズーム中のホイールによるズーム。
 *
 * entry-container（containerRef）へ常時ネイティブ登録する。
 * - Ctrl/⌘ + ホイール（トラックパッドのピンチ）: カーソル位置基準で拡大（モードレス移行）
 * - ズーム中のホイール: カーソル位置基準で拡大縮小
 * 通常のホイール回転は横スクロール（article のハンドラ）へ委ねる。
 */
import { useEffect, useRef } from "react";

const WHEEL_ZOOM_RATE = 0.002;
const FALLBACK_MIN_SCALE = 1; // 等倍（これ以下は通常スクロールへ復帰）
// ピンチイン / ホイール縮小が等倍まで戻ったときの復帰判定閾値
const MIN_SCALE_EPSILON = 0.001;

// コメンタリーバー内ジェスチャはパン／ズームの対象外（React stopPropagation は
// ルート委譲のため entry-container のネイティブリスナーを止められない）
const isCommentaryBarTarget = (target) =>
  Boolean(target?.closest?.("[data-commentary-bar]"));

export default function useZoomWheelZoom({
  containerRef,
  isPausedRef,
  zoomRef,
  isZoomedRef,
  scaleRef,
  requestZoomRef,
  cursorRef,
  focusPointRef,
  manualExitOnlyRef,
  stopZoomPlay,
  endProgrammaticTransition,
  beginRasterSession,
  endRasterSession,
  getMinScale,
  applyScaleAtPoint,
  resetZoom,
  onWheelZoomEnter,
}) {
  const wheelSettleTimerRef = useRef(0);

  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return undefined;

    const onWheel = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isPausedRef.current) return;
      if (isCommentaryBarTarget(event.target)) return;
      // ポラロイドモーダル等の外部ダイアログ内操作のみを除外（自前の ZoomLayer は除外しない）
      const dialogEl = event.target.closest?.('[role="dialog"], [aria-modal="true"]');
      if (dialogEl && !zoomRef.current?.contains(dialogEl) && !event.target.closest?.('[data-zoom-layer="true"]')) {
        return;
      }

      const zooming = isZoomedRef.current;
      const isModifierZoom = Boolean(event.ctrlKey || event.metaKey);

      // ピンチ相当（Ctrl/⌘+wheel）またはズーム中の操作は、deltaY の有無に関わらず先頭でブラウザズームを即時抑止
      if (zooming || isModifierZoom) {
        event.stopPropagation();
        event.preventDefault();
      } else {
        return;
      }

      if (!event.deltaY) return;
      // ユーザーの明示操作が入ったら自動パン再生は止める
      stopZoomPlay();
      // Firefox 等の deltaMode（1: line, 2: page）を px 相当へ正規化
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      const delta = event.deltaY * unit;
      cursorRef.current = { x: event.clientX, y: event.clientY };
      if (!zooming) {
        // 等倍以下へ縮小する向きではズーム状態へ入らない
        if (delta >= 0) return;
        if (typeof onWheelZoomEnter === "function") {
          onWheelZoomEnter();
        }
        if (typeof requestZoomRef?.current === "function") {
          requestZoomRef.current(
            event.clientX,
            event.clientY,
            FALLBACK_MIN_SCALE
          );
        }
      }
      endProgrammaticTransition();
      // ズーム操作セッション: ホイールが止まるまで will-change を維持する
      beginRasterSession();
      if (wheelSettleTimerRef.current) clearTimeout(wheelSettleTimerRef.current);
      wheelSettleTimerRef.current = setTimeout(() => {
        wheelSettleTimerRef.current = 0;
        endRasterSession();
      }, 160);
      const next = scaleRef.current - delta * WHEEL_ZOOM_RATE;
      focusPointRef.current = {
        ...focusPointRef.current,
        x: event.clientX,
        y: event.clientY,
        scale: next,
      };
      const applied = applyScaleAtPoint(next, event.clientX, event.clientY);
      // 縮小で下限付近に達したら通常スクロールへ復帰（スマホ縦は手動のみ）

    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (wheelSettleTimerRef.current) {
        clearTimeout(wheelSettleTimerRef.current);
        wheelSettleTimerRef.current = 0;
      }
    };
  }, [
    containerRef,
    applyScaleAtPoint,
    endProgrammaticTransition,
    getMinScale,
    resetZoom,
    beginRasterSession,
    endRasterSession,
    stopZoomPlay,
    isPausedRef,
    zoomRef,
    isZoomedRef,
    scaleRef,
    requestZoomRef,
    cursorRef,
    focusPointRef,
    manualExitOnlyRef,
    onWheelZoomEnter,
  ]);
}
