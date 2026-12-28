/**
 * useZoomTouchGestures — ズーム中のタッチジェスチャ（1本指パン / 2本指ピンチ）。
 *
 * entry-container へ常時ネイティブ登録する。touchRef はレイヤー側の
 * resetZoom 等からも参照されるため呼び出し元が保持し、本フックへ渡す。
 */
import { useEffect } from "react";

const FALLBACK_MIN_SCALE = 1; // 等倍（これ以下は通常スクロールへ復帰）
// ピンチイン / ホイール縮小が等倍まで戻ったときの復帰判定閾値
const MIN_SCALE_EPSILON = 0.001;
// ジェスチャ中に一度でもこの値以上まで拡大した場合のみ「ピンチイン復帰」を有効にする
// （等倍で始まるピンチアウト開始直後に誤って即復帰しないためのガード）
const PINCH_PEAK_EPSILON = 0.05;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// コメンタリーバー内ジェスチャはパン／ズームの対象外（React stopPropagation は
// ルート委譲のため entry-container のネイティブリスナーを止められない）
const isCommentaryBarTarget = (target) =>
  Boolean(target?.closest?.("[data-commentary-bar]"));

// 配置ポップアップ・スポット編集ハンドル上の操作はパン／ピンチ捕捉の対象外
const isSpotEditControlTarget = (target) =>
  Boolean(
    target?.closest?.(
      '[data-spot-place-popup="1"], [data-spot-edit-anchor], [data-spot-resize-handle], [data-spot-edit-edge], [data-spot-pin]'
    )
  );

const isSplitResizeTarget = (target) =>
  Boolean(target?.closest?.('[role="separator"]'));

const isSplitDraggingContainer = (containerEl) =>
  Boolean(
    containerEl?.closest?.('.entry-container[data-split-dragging="true"]')
  );

export default function useZoomTouchGestures({
  containerRef,
  touchRef,
  isZoomedRef,
  scaleRef,
  panRef,
  requestZoomRef,
  cursorRef,
  lastTapRef,
  focusPointRef,
  onDoubleTapRef,
  manualExitOnlyRef,
  stopZoomPlay,
  endProgrammaticTransition,
  beginRasterSession,
  endRasterSession,
  getMinScale,
  maxScale,
  clampPan,
  applyScaleAtPoint,
  resetZoom,
  setPanX,
  setPanY,
}) {
  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return undefined;

    const onTouchStart = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) return;
      if (isSpotEditControlTarget(event.target)) return;
      if (isSplitResizeTarget(event.target)) return;
      if (isSplitDraggingContainer(el)) return;
      if (event.target.closest?.("button, a, [role='button']")) return;
      const touches = event.touches;
      const t = touchRef.current;
      // 指の操作開始で自動パン再生は止める
      stopZoomPlay();
      if (touches.length >= 2) {
        endProgrammaticTransition();
        const [a, b] = [touches[0], touches[1]];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const cx = (a.clientX + b.clientX) / 2;
        const cy = (a.clientY + b.clientY) / 2;
        t.exited = false;
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        // モードレス移行: 触れた瞬間に等倍でズーム状態へ入る
        if (
          !isZoomedRef.current &&
          typeof requestZoomRef?.current === "function"
        ) {
          requestZoomRef.current(cx, cy, FALLBACK_MIN_SCALE);
        }
        t.mode = "pinch";
        t.startDist = dist > 0 ? dist : 1;
        t.startScale = scaleRef.current;
        t.peakScale = scaleRef.current;
        t.prevCenterX = cx;
        t.prevCenterY = cy;
        cursorRef.current = { x: cx, y: cy };
        // ピンチ中は will-change を維持して再ラスタライズを促す
        beginRasterSession();
        event.preventDefault();
        return;
      }
      if (touches.length === 1) {
        const p = touches[0];
        cursorRef.current = { x: p.clientX, y: p.clientY };
        const now = Date.now();
        const prev = lastTapRef.current;
        const isDoubleTap =
          now - prev.time < 320 &&
          Math.abs(p.clientX - prev.x) < 24 &&
          Math.abs(p.clientY - prev.y) < 24;
        if (!isZoomedRef.current) {
          // 通常スクロール中: ダブルタップは全画面切替（ズームは発火させない）
          if (isDoubleTap) {
            lastTapRef.current = { time: 0, x: 0, y: 0 };
            // ブラウザ標準のダブルタップズーム（ページ拡大）を明示的に抑止
            event.preventDefault();
            if (typeof onDoubleTapRef.current === "function") {
              onDoubleTapRef.current();
            }
            return;
          }
          lastTapRef.current = { time: now, x: p.clientX, y: p.clientY };
          t.mode = null;
          return; // 1本指スワイプはネイティブの横スクロールへ委ねる
        }
        // 拡大表示中のダブルタップ: 等倍時と同様に全画面表示をトグル（等倍復帰はピンチインのみ）
        if (isDoubleTap) {
          lastTapRef.current = { time: 0, x: 0, y: 0 };
          t.mode = null;
          event.preventDefault();
          if (typeof onDoubleTapRef.current === "function") {
            onDoubleTapRef.current();
          }
          return;
        }
        lastTapRef.current = { time: now, x: p.clientX, y: p.clientY };
        t.mode = "pan";
        t.lastX = p.clientX;
        t.lastY = p.clientY;
        endProgrammaticTransition();
        // パンドラッグ中も will-change を維持して再ラスタライズを促す
        beginRasterSession();
        event.preventDefault();
      }
    };

    const onTouchMove = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) {
        // バー内起点の残留モードを破棄（パン継続を防ぐ）
        if (touchRef.current.mode) touchRef.current.mode = null;
        return;
      }
      if (isSpotEditControlTarget(event.target)) {
        if (touchRef.current.mode) touchRef.current.mode = null;
        return;
      }
      const touches = event.touches;
      const t = touchRef.current;
      if (touches.length >= 2) {
        const [a, b] = [touches[0], touches[1]];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const cx = (a.clientX + b.clientX) / 2;
        const cy = (a.clientY + b.clientY) / 2;
        // 等倍まで縮小して通常スクロールへ復帰済み: 指を離すまで再進入しない
        if (t.exited) {
          event.preventDefault();
          return;
        }
        if (!isZoomedRef.current) {
          // 等倍へ戻した直後に再び広げた場合は再度ズーム状態へ入る（モードレス）
          if (typeof requestZoomRef?.current !== "function") return;
          requestZoomRef.current(cx, cy, FALLBACK_MIN_SCALE);
        }
        if (t.mode !== "pinch") {
          // 2本目が後から触れた場合はこのフレームを基準にする
          t.mode = "pinch";
          t.startDist = dist > 0 ? dist : 1;
          t.startScale = scaleRef.current;
          t.peakScale = scaleRef.current;
          t.prevCenterX = cx;
          t.prevCenterY = cy;
          event.preventDefault();
          return;
        }
        const ratio = dist > 0 && t.startDist > 0 ? dist / t.startDist : 1;
        const minScale = getMinScale();
        const rawTarget = t.startScale * ratio;
        if (rawTarget > t.peakScale) t.peakScale = rawTarget;
        const target = clamp(rawTarget, minScale, maxScale);
        // ピンチ中心を基準に拡大縮小し、指の移動分は平行移動として加算する
        focusPointRef.current = {
          x: t.prevCenterX,
          y: t.prevCenterY,
          scale: target,
        };
        const applied = applyScaleAtPoint(target, t.prevCenterX, t.prevCenterY);
        // 一度拡大したうえで下限付近までピンチインしたら自動復帰（スマホ縦は手動のみ）
        const exitFloor = getMinScale();
        if (
          !manualExitOnlyRef.current &&
          t.peakScale > FALLBACK_MIN_SCALE + PINCH_PEAK_EPSILON &&
          (rawTarget <= exitFloor + MIN_SCALE_EPSILON ||
            applied <= exitFloor + MIN_SCALE_EPSILON)
        ) {
          resetZoom();
          event.preventDefault();
          return;
        }
        const [nextX, nextY] = clampPan(
          panRef.current.x + (cx - t.prevCenterX),
          panRef.current.y + (cy - t.prevCenterY),
          scaleRef.current
        );
        panRef.current = { x: nextX, y: nextY };
        setPanX(nextX);
        setPanY(nextY);
        t.prevCenterX = cx;
        t.prevCenterY = cy;
        cursorRef.current = { x: cx, y: cy };
        event.preventDefault();
        return;
      }
      if (touches.length === 1) {
        const p = touches[0];
        if (!isZoomedRef.current) return; // 通常スクロールはネイティブに委ねる
        if (t.mode !== "pan") {
          // ピンチ → 1本指へ移行: パン基準をリセット
          t.mode = "pan";
          t.lastX = p.clientX;
          t.lastY = p.clientY;
          return;
        }
        const dx = p.clientX - t.lastX;
        const dy = p.clientY - t.lastY;
        t.lastX = p.clientX;
        t.lastY = p.clientY;
        const [nextX, nextY] = clampPan(
          panRef.current.x + dx,
          panRef.current.y + dy,
          scaleRef.current
        );
        panRef.current = { x: nextX, y: nextY };
        setPanX(nextX);
        setPanY(nextY);
        cursorRef.current = { x: p.clientX, y: p.clientY };
        event.preventDefault();
      }
    };

    const onTouchEnd = (event) => {
      const touches = event.touches;
      const t = touchRef.current;
      if (touches.length === 1) {
        // ピンチ → 1本指パンへ移行
        t.mode = "pan";
        t.lastX = touches[0].clientX;
        t.lastY = touches[0].clientY;
        return;
      }
      if (touches.length === 0) {
        t.mode = null;
        t.startDist = 0;
        t.exited = false;
        // 操作確定: 最終倍率で再ラスタライズしてから will-change を外す
        endRasterSession();
      }
    };
    const onTouchCancel = onTouchEnd;

    // iOS Safari はピンチを独自の gesture* イベントでも処理する。
    // touch-action: pan-x pan-y が効く iOS13+ では原則不要だが、旧 iOS の保険として
    // コンテナ内のネイティブピンチを明示的に抑止する（touch 側の処理は維持される）。
    const onGesture = (event) => {
      event.preventDefault();
    };

    el.addEventListener("gesturestart", onGesture, { passive: false });
    el.addEventListener("gesturechange", onGesture, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: false });
    el.addEventListener("touchcancel", onTouchCancel, { passive: false });
    return () => {
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
    };
  }, [
    containerRef,
    applyScaleAtPoint,
    clampPan,
    endProgrammaticTransition,
    getMinScale,
    resetZoom,
    maxScale,
    beginRasterSession,
    endRasterSession,
    stopZoomPlay,
    focusPointRef,
    isZoomedRef,
    scaleRef,
    panRef,
    requestZoomRef,
    cursorRef,
    lastTapRef,
    onDoubleTapRef,
    manualExitOnlyRef,
    touchRef,
    setPanX,
    setPanY,
  ]);
}
