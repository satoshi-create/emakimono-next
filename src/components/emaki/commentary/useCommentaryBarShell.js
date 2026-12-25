/**
 * コメントバー共通枠: 開閉・展開・一覧モード、フローティングカード DnD、CSS 変数同期。
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  SCB_TITLE_ACTIONS,
  SCB_TITLE_BTN,
  SCB_TITLE_LINE,
} from "@/components/emaki/commentary/sceneCommentaryBarStyles";

const SAFE_SHEET_BOTTOM = "460px";

// 1. フローティングカードのドラッグ位置をコンテナ内にクランプする
const clampCardDelta = (dx, dy, anchor) => {
  const c = anchor.containerEl;
  if (!c || !anchor) return { x: dx, y: dy };
  const maxX = c.clientWidth - anchor.w - anchor.defLeft;
  const maxY = c.clientHeight - anchor.h - anchor.defTop;
  return {
    x: Math.min(Math.max(dx, -anchor.defLeft), maxX),
    y: Math.min(Math.max(dy, -anchor.defTop), maxY),
  };
};

/**
 * @param {object} opts
 * @param {boolean} opts.isFullscreen
 * @param {boolean} opts.commentaryFloating
 * @param {import('react').RefObject} opts.entryContainerRef
 * @param {string} opts.orientation
 * @param {(open: boolean) => void} [opts.setIsFolkloreOpen]
 * @param {boolean} [opts.isFolkloreOpen]
 * @param {string} [opts.workKey] 作品識別（titleen 等）— 遷移ごとの小画面初期クローズ用
 */
const COMPACT_VIEWPORT_MQ = "(max-width: 768px), (max-height: 800px)";

export function isCompactViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(COMPACT_VIEWPORT_MQ).matches;
}

export function useCommentaryBarShell({
  isFullscreen,
  commentaryFloating,
  entryContainerRef,
  orientation,
  setIsFolkloreOpen,
  isFolkloreOpen = false,
  workKey = "",
  isLtr = false,
  forceOpen = false,
}) {
  // 2. バー開閉・展開・段/スポット目次モード
  const [expanded, setExpanded] = useState(true);
  const [closedState, setClosedState] = useState(false);
  // 縦画面通常表示など、閉じ状態を廃止するモードでは常に開いた状態を返す
  const closed = forceOpen ? false : closedState;
  const setClosed = useCallback(
    (next) => {
      if (forceOpen) {
        setClosedState(false);
        return;
      }
      setClosedState(next);
    },
    [forceOpen]
  );
  useEffect(() => {
    if (forceOpen) setClosedState(false);
  }, [forceOpen]);
  const initializedCompactKeyRef = useRef(null);
  // バー内表示は常に解説に固定する。目次は独立モーダル(indexModalOpen)のみで制御する。
  const [viewMode] = useState("commentary");
  const setViewMode = useCallback(() => {
    // 旧 viewMode === "index" 切替は廃止（互換のため setter は no-op に留める）
  }, []);
  const [indexModalOpen, setIndexModalOpen] = useState(false);

  // 解説バーを開くときは目次モーダルの状態を必ずリセットし、本文も展開状態にする
  const openCommentary = useCallback(() => {
    setViewMode("commentary");
    setIndexModalOpen(false);
    setClosed(false);
    setExpanded(true);
  }, [setViewMode, setClosed]);

  // 独立目次トリガーはモーダルだけを開き、バー本体の開閉には触れない
  const openIndexModal = useCallback(() => {
    setViewMode("commentary");
    setIndexModalOpen(true);
  }, [setViewMode]);

  const closeIndexModal = useCallback(() => {
    setIndexModalOpen(false);
  }, []);

  const wrapRef = useRef(null);
  const barRef = useRef(null);
  const prevOrientationRef = useRef(orientation);

  // 2b. 作品遷移を記録（スマホ・タブレット横画面時は鑑賞妨害を防ぐためデフォルトで閉じる）
  useEffect(() => {
    const key = `${workKey ?? ""}`.trim();
    if (!key || typeof window === "undefined") return;
    if (initializedCompactKeyRef.current === key) return;
    initializedCompactKeyRef.current = key;
    // タブレット・スマホ横画面（<=1023px）は鑑賞妨害を防ぐためデフォルトで閉じる。
    // スマホ横画面の全画面・ズーム時はショートUIの「解説」ピルから開く。
    if (
      window.matchMedia("(max-width: 1023px)").matches &&
      orientation === "landscape"
    ) {
      setClosed(true);
    }
  }, [workKey, orientation, setClosed]);

  // 3. 横画面（<=1023px）時のみ閲覧域確保のため自動で閉じる（自動オープンはしない）
  useEffect(() => {
    if (prevOrientationRef.current === orientation) return;
    prevOrientationRef.current = orientation;
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    if (orientation === "landscape") {
      setViewMode("commentary");
      setIndexModalOpen(false);
      setIsFolkloreOpen?.(false);
      setClosed(true);
    }
  }, [orientation, setIsFolkloreOpen, setClosed]);

  // 4. フローティングカード DnD
  const cardFloats = isFullscreen || commentaryFloating;
  const [cardPos, setCardPos] = useState(null);
  const cardPosRef = useRef(null);
  const [isCardDragging, setIsCardDragging] = useState(false);
  const dragAnchorRef = useRef(null);
  const suppressCardClickRef = useRef(false);

  const onCardPointerDown = (e) => {
    if (!cardFloats) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!e.target.closest(`.${SCB_TITLE_LINE}`)) return;
    if (
      e.target.closest(
        `a, [role='button']:not(.${SCB_TITLE_BTN}), .${SCB_TITLE_ACTIONS}, button:not(.${SCB_TITLE_BTN})`
      )
    ) {
      return;
    }
    const wrap = wrapRef.current;
    const c = entryContainerRef?.current;
    if (!wrap || !c) return;
    const wrapRect = wrap.getBoundingClientRect();
    const cRect = c.getBoundingClientRect();
    const base = cardPosRef.current;
    const baseDx = base ? base.x : 0;
    const baseDy = base ? base.y : 0;
    dragAnchorRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseDx,
      baseDy,
      defLeft: wrapRect.left - cRect.left - baseDx,
      defTop: wrapRect.top - cRect.top - baseDy,
      w: wrapRect.width,
      h: wrapRect.height,
      moved: false,
      containerEl: c,
    };
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (err) {
      /* capture 不可環境 */
    }
  };

  const onCardPointerMove = (e) => {
    const a = dragAnchorRef.current;
    if (!a || a.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = a.baseDx + (e.clientX - a.startX);
    const dy = a.baseDy + (e.clientY - a.startY);
    if (!a.moved && Math.abs(dx - a.baseDx) + Math.abs(dy - a.baseDy) < 6) {
      return;
    }
    if (!a.moved) {
      a.moved = true;
      setIsCardDragging(true);
    }
    if (e.cancelable) e.preventDefault();
    const p = clampCardDelta(dx, dy, a);
    cardPosRef.current = p;
    setCardPos(p);
  };

  const endCardDrag = (e, { suppressClick }) => {
    const a = dragAnchorRef.current;
    if (!a || a.pointerId !== e.pointerId) return;
    e.stopPropagation();
    if (a.moved && suppressClick) {
      suppressCardClickRef.current = true;
      setTimeout(() => {
        suppressCardClickRef.current = false;
      }, 0);
    }
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch (err) {
      /* noop */
    }
    dragAnchorRef.current = null;
    setIsCardDragging(false);
  };

  const onCardPointerUp = (e) => endCardDrag(e, { suppressClick: true });
  const onCardPointerCancel = (e) => endCardDrag(e, { suppressClick: false });

  const onCardClickCapture = (e) => {
    if (!suppressCardClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    suppressCardClickRef.current = false;
  };

  const onCardDoubleClick = (e) => {
    if (!cardFloats) return;
    e.stopPropagation();
    cardPosRef.current = null;
    setCardPos(null);
  };

  // 5. 目次・絵引リスト表示中の Esc で解説へ戻す
  useEffect(() => {
    if (viewMode !== "index" && !isFolkloreOpen && !indexModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setViewMode("commentary");
        setIsFolkloreOpen?.(false);
        setIndexModalOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [viewMode, isFolkloreOpen, indexModalOpen, setIsFolkloreOpen]);

  // 5b. バー内ジェスチャの背後伝播遮断（React 委譲では entry-container の
  //     ネイティブ touch/wheel を止められないため）。
  //     pointerdown/touchstart は React の click・DnD を壊すので止めない。
  useEffect(() => {
    if (closed) return undefined;
    const el = wrapRef.current;
    if (!el) return undefined;
    const stopBubble = (e) => {
      e.stopPropagation();
    };
    el.addEventListener("wheel", stopBubble, { passive: true });
    el.addEventListener("touchmove", stopBubble, { passive: true });
    return () => {
      el.removeEventListener("wheel", stopBubble);
      el.removeEventListener("touchmove", stopBubble);
    };
  }, [closed, expanded, viewMode]);

  return {
    isLtr,
    expanded,
    setExpanded,
    closed,
    setClosed,
    viewMode,
    setViewMode,
    indexModalOpen,
    setIndexModalOpen,
    openCommentary,
    openIndexModal,
    closeIndexModal,
    wrapRef,
    barRef,
    cardFloats,
    cardPos,
    isCardDragging,
    onCardPointerDown,
    onCardPointerMove,
    onCardPointerUp,
    onCardPointerCancel,
    onCardClickCapture,
    onCardDoubleClick,
  };
}

/**
 * 6. バー高さ・Folklore シート下端の CSS 変数同期（ペイント前更新）
 */
export function useCommentaryBarMetrics({
  barRef,
  wrapRef,
  entryContainerRef,
  expanded,
  closed,
  textMode,
  contentTab,
  isFolkloreOpen,
  viewMode,
  cardPos,
  selectedSpot,
  barFloats = false,
  orientation = "",
}) {
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return undefined;
    const GAP = 12;
    const resolveContainer = () =>
      entryContainerRef?.current ?? el.closest(".entry-container");
    const update = () => {
      const h = el.getBoundingClientRect().height;
      const c = resolveContainer();
      if (!c) return;
      c.style.setProperty("--commentary-bar-full-h", `${h}px`);
      const chrome = wrapRef.current ?? el;
      const top = chrome.getBoundingClientRect().top;
      const cBottom = c.getBoundingClientRect().bottom;
      c.style.setProperty(
        "--folklore-sheet-bottom",
        `${Math.max(0, Math.round(cBottom - top + GAP))}px`
      );
      document.documentElement.style.removeProperty("--folklore-sheet-bottom");
    };
    update();
    window.addEventListener("resize", update);
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(update);
      ro.observe(el);
      if (wrapRef.current && wrapRef.current !== el) {
        ro.observe(wrapRef.current);
      }
    }
    return () => {
      window.removeEventListener("resize", update);
      ro?.disconnect();
      resolveContainer()?.style.setProperty(
        "--folklore-sheet-bottom",
        SAFE_SHEET_BOTTOM
      );
    };
  }, [
    barRef,
    wrapRef,
    entryContainerRef,
    expanded,
    closed,
    textMode,
    contentTab,
    isFolkloreOpen,
    viewMode,
    cardPos,
    selectedSpot,
    // フローティング／縦画面インライン等でバーDOMが差し替わったら再計測する
    barFloats,
    orientation,
  ]);
}