/**
 * フルスクリーン / 向き切替時のスクロール位置復元。
 *
 * - 向き変更前に beginScrollRestore() で isTransitioning を立て、再マウント中の ratio 上書きを防ぐ
 * - 画像読込で scrollWidth が伸びる間（RESTORE_WINDOW_MS）は ResizeObserver で ratio を再適用
 * - unmount cleanup では isTransitioning を落とさない（新旧インスタンスのレース防止）
 * - ratio が無い／復元失敗時は navIndex へ handleToId フォールバック
 * - navIndex 変化では再実行しない（ref で最新値のみ参照）
 */
import { useEffect, useRef } from "react";
import { resolveEdgeState } from "@/utils/emakiScrollEdge";

const RESTORE_WINDOW_MS = 2000;

const useScrollPositionRestore = ({
  articleRef,
  dataId,
  toggleFullscreen,
  orientation,
  scrollPositionStore,
  navIndex = 0,
  handleToId,
  detectCurrentSceneRef,
  readingDirection = "rtl",
  isZoomed = false,
}) => {
  const navIndexRef = useRef(navIndex);
  const handleToIdRef = useRef(handleToId);
  const isZoomedRef = useRef(isZoomed);
  navIndexRef.current = navIndex;
  handleToIdRef.current = handleToId;
  isZoomedRef.current = isZoomed;

  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;

    const hasRatio = scrollPositionStore.scrollRatio > 0;
    const sameEmaki =
      scrollPositionStore.emakiId === null ||
      scrollPositionStore.emakiId === dataId;

    if (!sameEmaki) return;
    if (!hasRatio && !scrollPositionStore.isTransitioning) {
      let abortedInit = false;
      const r1 = requestAnimationFrame(() => {
        const r2 = requestAnimationFrame(() => {
          if (abortedInit) return;
          // ズーム突入直後は先頭初期化で先頭ズレを起こさないようスキップ
          if (isZoomedRef.current) return;
          const el = articleRef?.current;
          if (el) el.scrollLeft = 0;
          if (typeof handleToIdRef?.current === "function") {
            handleToIdRef.current(0);
          }
        });
        return () => cancelAnimationFrame(r2);
      });
      return () => {
        abortedInit = true;
        cancelAnimationFrame(r1);
      };
    }

    scrollPositionStore.restored = false;
    scrollPositionStore.isTransitioning = true;

    // 切替後のユーザー操作で復元を中断する。2秒ウインドウ中は isTransitioning のため
    // handleScroll が store の ratio を更新せず、ratio は切替前の値で凍結される。
    // 中断しないと凍結 ratio の再適用が、切替後の左スクロール位置を巻き戻す。
    let aborted = false;
    const abortRestore = () => {
      aborted = true;
    };
    const interactionEvents = ["pointerdown", "touchstart", "wheel"];
    interactionEvents.forEach((type) =>
      el.addEventListener(type, abortRestore, { passive: true, once: true })
    );
    window.addEventListener("keydown", abortRestore, { once: true });

    let lastApplied = null;
    const applyRatio = () => {
      if (aborted) return false;
      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      if (maxScrollLeft <= 0 || scrollPositionStore.scrollRatio <= 0) {
        return false;
      }
      // 直前の適用位置から動いていればユーザー操作（慣性含む）とみなし中断
      if (lastApplied !== null && Math.abs(el.scrollLeft - lastApplied) > 8) {
        aborted = true;
        return false;
      }
      const isLtr = readingDirection === "ltr";
      lastApplied = isLtr
        ? scrollPositionStore.scrollRatio * maxScrollLeft
        : -(scrollPositionStore.scrollRatio * maxScrollLeft);
      el.scrollLeft = lastApplied;
      return true;
    };

    const startedAt = Date.now();

    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        applyRatio();
      });
    });

    const ro = new ResizeObserver(() => {
      if (aborted || Date.now() - startedAt > RESTORE_WINDOW_MS) return;
      applyRatio();
    });
    ro.observe(el);

    const doneTimer = setTimeout(() => {
      const ok = aborted ? true : applyRatio();
      scrollPositionStore.restored = true;
      scrollPositionStore.isTransitioning = false;

      // 復元確定後に現在段を再同期する（キャッシュ再構築後の再判定漏れ対策。
      // これが無いと復元後もスクロールイベントが発火せず解説バーが固まる）
      const detect = detectCurrentSceneRef?.current;
      if (typeof detect === "function") detect();

      const sceneId = navIndexRef.current;
      const toId = handleToIdRef.current;
      const isLtr = readingDirection === "ltr";
      const edgeState = resolveEdgeState({
        scrollLeft: el.scrollLeft,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        isLtr,
        threshold: 8,
      });
      const stuckAtStart =
        scrollPositionStore.scrollRatio > 0.05 && edgeState.atStart;
      if (
        !aborted &&
        typeof toId === "function" &&
        sceneId >= 0 &&
        (!ok || stuckAtStart)
      ) {
        toId(sceneId);
      }
    }, RESTORE_WINDOW_MS);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      clearTimeout(doneTimer);
      interactionEvents.forEach((type) =>
        el.removeEventListener(type, abortRestore)
      );
      window.removeEventListener("keydown", abortRestore);
      // isTransitioning は落とさない（次インスタンスの begin〜restore に引き継ぐ）
    };
  }, [
    toggleFullscreen,
    orientation,
    dataId,
    articleRef,
    scrollPositionStore,
    readingDirection,
  ]);
};

export default useScrollPositionRestore;
