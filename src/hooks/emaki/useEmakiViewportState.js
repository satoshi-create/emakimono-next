import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { trackManualScroll } from "@/libs/api/measurementUtils";
import { resolveViewerLayoutMode } from "@/theme/colorMode";
import { resolveSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";

export default function useEmakiViewportState({
  orientation,
  toggleFullscreen,
  data,
  query,
  pathname,
  replace,
  isPalmMode,
  detectCurrentSceneRef,
  isPlayMode,
  stopPlayMode,
  isAutoScrolling,
  emakiId,
  suppressClickUntilRef,
  touchDoubleTapAtRef,
  handleFullScreen,
  setOepnSidebar,
  handleRailTouchStart,
  handleRailTouchEnd,
}) {
  const [isMdLandscape, setIsMdLandscape] = useState(false);
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);
  const commentaryFloating = Boolean(toggleFullscreen) || isMdLandscape;

  useLayoutEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setIsMdLandscape(orientation === "landscape" && mq.matches);
    };
    update();
    mq.addEventListener?.("change", update);
    window.addEventListener("orientationchange", update);
    return () => {
      mq.removeEventListener?.("change", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [orientation]);

  // スマホ横画面（landscape かつ幅 <= 767px）: 縦画面ズームのショート UI/レイアウトを踏襲する
  useLayoutEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mqPhone = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setIsMobileLandscape(orientation === "landscape" && mqPhone.matches);
    };
    update();
    mqPhone.addEventListener?.("change", update);
    window.addEventListener("orientationchange", update);
    window.addEventListener("resize", update);
    return () => {
      mqPhone.removeEventListener?.("change", update);
      window.removeEventListener("orientationchange", update);
      window.removeEventListener("resize", update);
    };
  }, [orientation]);

  const wasPalmActiveRef = useRef(false);
  useEffect(() => {
    if (isPalmMode) {
      wasPalmActiveRef.current = true;
      return undefined;
    }
    if (!wasPalmActiveRef.current) return undefined;
    wasPalmActiveRef.current = false;
    const t = setTimeout(() => {
      if (typeof detectCurrentSceneRef.current === "function") {
        detectCurrentSceneRef.current();
      }
    }, 120);
    return () => clearTimeout(t);
  }, [isPalmMode]);

  const { isSpotEditMode, isQuizEditMode, isEditSpotsMode } =
    resolveSpotEditQueryMode(query);

  const handleToggleEditSpots = () => {
    const nextQuery = { ...query };
    delete nextQuery.editQuiz;
    if (isSpotEditMode) {
      delete nextQuery.editSpots;
    } else {
      nextQuery.editSpots = "1";
    }
    replace({ pathname, query: nextQuery }, undefined, { shallow: true });
  };

  const handleToggleEditQuiz = () => {
    const nextQuery = { ...query };
    delete nextQuery.editSpots;
    if (isQuizEditMode) {
      delete nextQuery.editQuiz;
    } else {
      nextQuery.editQuiz = "1";
    }
    replace({ pathname, query: nextQuery }, undefined, { shallow: true });
  };

  const viewerLayout = resolveViewerLayoutMode({
    data,
    commentaryFloating,
    isFullscreen: toggleFullscreen,
  });

  const stageHandlers = {
    onClick: () => {
      if (isPlayMode) {
        stopPlayMode();
        return;
      }
      if (Date.now() < suppressClickUntilRef.current) return;
      setOepnSidebar(false);
    },
    // デスクトップ: ダブルクリックで全画面切替（ヘルプ文言・従来操作と一致）。
    // タッチ由来の合成 dblclick は touchDoubleTapAtRef で抑止し、
    // モバイルのワンタップ／ダブルタップ全画面は発火させない。
    onDoubleClick: (e) => {
      if (e.target.closest("button, a, [role='button']")) return;
      if (Date.now() < suppressClickUntilRef.current) return;
      if (Date.now() - touchDoubleTapAtRef.current < 600) return;
      handleFullScreen("landscape");
    },
    onTouchStart: (e) => {
      handleRailTouchStart(e);
      if (isPlayMode) {
        stopPlayMode();
      }
      if (!isAutoScrolling) {
        trackManualScroll(emakiId, "touch");
      }
    },
    onTouchEnd: (e) => {
      handleRailTouchEnd(e);
    },
  };

  return {
    commentaryFloating,
    isMobileLandscape,
    viewerLayout,
    isEditSpotsMode,
    isSpotEditMode,
    isQuizEditMode,
    handleToggleEditSpots,
    handleToggleEditQuiz,
    stageHandlers,
  };
}