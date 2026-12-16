/**
 * useZoomPointerHandlers — ズーム中のマウス／ポインタドラッグ操作とダブルクリック解除。
 *
 * タッチはネイティブの touch イベント（useZoomTouchGestures）で処理するため
 * pointerType === "touch" は扱わない。
 */
import { useCallback } from "react";

const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

// コメンタリーバー内ジェスチャはパン／ズームの対象外（React stopPropagation は
// ルート委譲のため entry-container のネイティブリスナーを止められない）
const isCommentaryBarTarget = (target) =>
  Boolean(target?.closest?.("[data-commentary-bar]"));

// 配置ポップアップ・スポット編集ハンドル上の操作はズームパン捕捉の対象外
const isSpotEditControlTarget = (target) =>
  Boolean(
    target?.closest?.(
      '[data-spot-place-popup="1"], [data-spot-edit-anchor], [data-spot-resize-handle], [data-spot-edit-edge], [data-spot-pin]'
    )
  );

export default function useZoomPointerHandlers({
  dragRef,
  cursorRef,
  lastTapRef,
  stopZoomPlay,
  endProgrammaticTransition,
  resetZoom,
  beginRasterSession,
  endRasterSession,
  clampPan,
  scaleRef,
  panRef,
  setPanX,
  setPanY,
}) {
  const onPointerDown = useCallback(
    (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) return;
      if (isSpotEditControlTarget(event.target)) return;
      // コントロールUI（ボタン）上の押下時はドラッグを開始せず、通常のclickを通す
      if (event.target.closest?.("button, a, [role='button']")) return;
      // ドラッグ開始で自動パン再生は止める
      stopZoomPlay();

      // タッチはネイティブの onTouch*（パン/ピンチ）で処理するため pointer では扱わない
      if (event.pointerType === "touch") return;

      cursorRef.current = { x: event.clientX, y: event.clientY };
      endProgrammaticTransition();

      // 拡大表示中のダブルクリック: 横スクロール画像の表示へ戻す
      const now = Date.now();
      const prev = lastTapRef.current;
      if (
        now - prev.time < 320 &&
        Math.abs(event.clientX - prev.x) < 8 &&
        Math.abs(event.clientY - prev.y) < 8
      ) {
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        event.preventDefault();
        event.stopPropagation();
        resetZoom();
        return;
      }
      lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };

      // ブラウザ標準の画像ドラッグ／テキスト選択によるパン中断を防止
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      // ドラッグ中は will-change を維持して再ラスタライズを促す
      beginRasterSession();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [
      beginRasterSession,
      cursorRef,
      dragRef,
      endProgrammaticTransition,
      lastTapRef,
      resetZoom,
      stopZoomPlay,
    ]
  );

  const onPointerMove = useCallback(
    (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      cursorRef.current = { x: event.clientX, y: event.clientY };
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.stopPropagation();
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      const [nextX, nextY] = clampPan(
        panRef.current.x + (isFiniteNumber(dx) ? dx : 0),
        panRef.current.y + (isFiniteNumber(dy) ? dy : 0),
        scaleRef.current
      );
      panRef.current = { x: nextX, y: nextY };
      setPanX(nextX);
      setPanY(nextY);
    },
    [clampPan, cursorRef, dragRef, panRef, scaleRef, setPanX, setPanY]
  );

  const onPointerEnd = useCallback(
    (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.stopPropagation();
      dragRef.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      // 操作確定: 最終倍率で再ラスタライズしてから will-change を外す
      endRasterSession();
    },
    [dragRef, endRasterSession]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };
}
