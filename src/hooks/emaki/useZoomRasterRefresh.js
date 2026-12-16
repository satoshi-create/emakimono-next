/**
 * useZoomRasterRefresh — ズーム操作時の Android Chrome ラスタ固着対策と遷移 DOM 同期。
 *
 * 拡大時にコンポジタが等倍テクスチャを保持したまま GPU で引き伸ばす現象（ラスタ固着）への対策。
 * 操作セッション中だけ will-change: transform を strip へ付与して合成レイヤーを作り直させ、
 * 確定時にサブピクセルの transform 変化を与えて現在倍率での再ラスタライズを強制する。
 * 常時付与は iOS WebKit の固着・GPU メモリ圧迫を招くため行わない。
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const PROGRAMMATIC_TRANSITION_MS = 550;

export default function useZoomRasterRefresh({ stripRef, isZoomed }) {
  const [isAnimatingTransition, setIsAnimatingTransition] = useState(false);
  const rasterActiveRef = useRef(false); // ピンチ / ドラッグ / ホイール継続中
  const rasterStagingRafRef = useRef(0);
  const rasterRestoreRafRef = useRef(0);
  const rasterPendingRef = useRef(null); // { base, nudged } 一時的なサブピクセル変化
  const transitionTimerRef = useRef(0);

  const syncStripTransitionDom = useCallback((enabled) => {
    const strip = stripRef.current;
    if (!strip) return;
    if (enabled) {
      strip.setAttribute("data-animate-transition", "true");
    } else {
      strip.removeAttribute("data-animate-transition");
    }
  }, [stripRef]);

  const endProgrammaticTransition = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = 0;
    }
    setIsAnimatingTransition(false);
    syncStripTransitionDom(false);
  }, [syncStripTransitionDom]);

  const beginProgrammaticTransition = useCallback(() => {
    setIsAnimatingTransition(true);
    syncStripTransitionDom(true);
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => {
      transitionTimerRef.current = 0;
      setIsAnimatingTransition(false);
      syncStripTransitionDom(false);
    }, PROGRAMMATIC_TRANSITION_MS);
  }, [syncStripTransitionDom]);

  // 未実行のサブピクセル変化を即座に戻す（復元予約も破棄）
  const flushRasterNudge = useCallback(() => {
    const pending = rasterPendingRef.current;
    const el = stripRef.current;
    if (pending && el && el.style.transform === pending.nudged) {
      el.style.transform = pending.base;
    }
    rasterPendingRef.current = null;
    cancelAnimationFrame(rasterStagingRafRef.current);
    rasterStagingRafRef.current = 0;
    cancelAnimationFrame(rasterRestoreRafRef.current);
  }, [stripRef]);

  // transform へ微小なスケール変化（+0.01%）を与える（肉眼では不可視・レイアウト影響なし）。
  // 平行移動だけではコンポジタのテクスチャ解像度が再計算されないため、
  // ラスタスケールの再計算を誘発する scale の変化を用いる。
  // React の再レンダーで transform が更新済みの場合は触らない。
  const applyRasterNudge = useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const base = strip.style.transform;
    if (!base) return;
    const nudged = `${base} scale(1.0001)`;
    strip.style.transform = nudged;
    rasterPendingRef.current = { base, nudged };
    rasterRestoreRafRef.current = requestAnimationFrame(() => {
      const target = stripRef.current;
      const pending = rasterPendingRef.current;
      rasterPendingRef.current = null;
      if (!target || !pending) return;
      if (target.style.transform === pending.nudged) {
        target.style.transform = pending.base;
      }
      // ジェスチャ継続中でなければ合成レイヤーを解放する
      if (!rasterActiveRef.current) target.style.willChange = "";
    });
  }, [stripRef]);

  // 二重 rAF: React の再レンダー（transform 反映）後にサブピクセル変化を与え、
  // コンポジタにキャッシュ破棄 → 現在倍率での再ラスタライズを行わせる。
  const scheduleRasterRefresh = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    el.style.willChange = "transform";
    flushRasterNudge();
    rasterStagingRafRef.current = requestAnimationFrame(() => {
      rasterStagingRafRef.current = requestAnimationFrame(() => {
        rasterStagingRafRef.current = 0;
        applyRasterNudge();
      });
    });
  }, [applyRasterNudge, flushRasterNudge, stripRef]);

  // ジェスチャ中の連続 commit では nudge 実行中をスキップして間引く
  const requestRasterRefresh = useCallback(() => {
    if (rasterStagingRafRef.current || rasterPendingRef.current) return;
    scheduleRasterRefresh();
  }, [scheduleRasterRefresh]);

  // ジェスチャ開始: セッション中は will-change を維持して再ラスタライズを促す
  const beginRasterSession = useCallback(() => {
    rasterActiveRef.current = true;
    const el = stripRef.current;
    if (el) el.style.willChange = "transform";
  }, [stripRef]);

  // ジェスチャ終了: 最終倍率で再ラスタライズしてから will-change を外す
  const endRasterSession = useCallback(() => {
    rasterActiveRef.current = false;
    scheduleRasterRefresh();
  }, [scheduleRasterRefresh]);

  // ズーム解除時: ラスタセッションを終了し、未実行の再ラスタライズ予約を破棄する
  const clearRasterSession = useCallback(() => {
    rasterActiveRef.current = false;
    flushRasterNudge();
    if (stripRef.current) stripRef.current.style.willChange = "";
  }, [flushRasterNudge, stripRef]);

  // アンマウント時: 予約中の再ラスタライズと遷移タイマーを破棄
  useEffect(
    () => () => {
      cancelAnimationFrame(rasterStagingRafRef.current);
      cancelAnimationFrame(rasterRestoreRafRef.current);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    },
    []
  );

  useLayoutEffect(() => {
    syncStripTransitionDom(isAnimatingTransition);
  }, [isAnimatingTransition, isZoomed, syncStripTransitionDom]);

  return {
    isAnimatingTransition,
    endProgrammaticTransition,
    beginProgrammaticTransition,
    flushRasterNudge,
    requestRasterRefresh,
    beginRasterSession,
    endRasterSession,
    clearRasterSession,
  };
}
