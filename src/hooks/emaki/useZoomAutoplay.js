/**
 * useZoomAutoplay — ズーム中 自動パン再生。
 *
 * SNSショート風の「流し見」用に、可動域の終端まで横方向へ滑らかにパンする。
 * 速度は現在倍率で除算し、拡大しても体感速度が一定になるよう補正する。
 */
import { useCallback, useEffect, useRef, useState } from "react";

// ズーム中 自動パン再生の基準速度（等倍時 px/秒）。倍率で除算して体感速度を一定に保つ
const ZOOM_AUTOPLAY_BASE_SPEED = 42;

const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

export default function useZoomAutoplay({
  isZoomedRef,
  isLtrRef,
  scaleRef,
  panRef,
  clampPan,
  setPanX,
  setPanY,
}) {
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const isAutoPlayingRef = useRef(false);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);

  const stopAutoPlay = useCallback(() => {
    isAutoPlayingRef.current = false;
    setIsAutoPlaying(false);
    lastTsRef.current = 0;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const startAutoPlay = useCallback(() => {
    if (isAutoPlayingRef.current || !isZoomedRef.current) return;
    isAutoPlayingRef.current = true;
    setIsAutoPlaying(true);
    lastTsRef.current = 0;

    const loop = (ts) => {
      if (!isAutoPlayingRef.current) return;
      const last = lastTsRef.current || ts;
      lastTsRef.current = ts;
      // タブ復帰などで dt が跳ねても 1 フレーム相当に丸める
      const dt = Math.min(Math.max(ts - last, 0), 64) / 1000;
      const currentScale =
        isFiniteNumber(scaleRef.current) && scaleRef.current > 0
          ? scaleRef.current
          : 1;
      // LTR: 左方向（panX 減少） / RTL: 右方向（panX 増加）
      const dir = isLtrRef.current ? -1 : 1;
      const targetX =
        panRef.current.x +
        dir * (ZOOM_AUTOPLAY_BASE_SPEED / currentScale) * dt;
      const [x, y] = clampPan(targetX, panRef.current.y, scaleRef.current);
      panRef.current = { x, y };
      setPanX(x);
      setPanY(y);
      // 可動域の終端に到達（要求値と実値がズレた）ら自動停止
      if (Math.abs(x - targetX) > 0.5) {
        stopAutoPlay();
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [
    clampPan,
    isLtrRef,
    isZoomedRef,
    panRef,
    scaleRef,
    setPanX,
    setPanY,
    stopAutoPlay,
  ]);

  const toggleAutoPlay = useCallback(() => {
    if (isAutoPlayingRef.current) {
      stopAutoPlay();
      return;
    }
    startAutoPlay();
  }, [startAutoPlay, stopAutoPlay]);

  // アンマウント時: 予約中の rAF を破棄
  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  return {
    isAutoPlaying,
    startAutoPlay,
    stopAutoPlay,
    toggleAutoPlay,
  };
}
