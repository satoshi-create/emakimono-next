/**
 * useEmakiZoomActions.js
 *
 * ズーム進入コールバック（useEmakiZoomPan 直前）と、
 * ブリッジ接続後のズーム UI ハンドラ・シーン派生データを集約する。
 */
import { ChaptersTitle } from "@/utils/emakiChapterText";
import { useCallback, useEffect, useMemo } from "react";

// useEmakiZoomPan に渡す onOpen / onDoubleTap 等（オーケストレーター内の呼び出し順序の都合で分離）
export function useEmakiZoomPanCallbacks({
  touchDoubleTapAtRef,
  zoomFullscreenFromWheelRef,
  handleZoomOpenWithTrack,
  toggleFullscreen,
  handleFullScreen,
}) {
  const handleViewerDoubleTap = useCallback(() => {
    touchDoubleTapAtRef.current = Date.now();
  }, [touchDoubleTapAtRef]);

  const exitLinkedFullscreenIfNeeded = useCallback(() => {
    if (!toggleFullscreen) return;
    handleFullScreen("landscape");
  }, [toggleFullscreen, handleFullScreen]);

  const handleZoomOpen = useCallback(() => {
    handleZoomOpenWithTrack("unknown");
    if (zoomFullscreenFromWheelRef.current) {
      zoomFullscreenFromWheelRef.current = false;
      return;
    }
    if (!toggleFullscreen) {
      handleFullScreen("landscape");
    }
  }, [
    handleZoomOpenWithTrack,
    toggleFullscreen,
    handleFullScreen,
    zoomFullscreenFromWheelRef,
  ]);

  const handleWheelZoomEnter = useCallback(() => {
    // wheel イベントは browser の user gesture 制約で requestFullscreen() が拒否されるため、
    // handleZoomOpen 側の handleFullScreen("landscape") をスキップさせ、CSS 没入モードのみで遷移させる。
    zoomFullscreenFromWheelRef.current = true;
  }, [zoomFullscreenFromWheelRef]);

  return {
    handleViewerDoubleTap,
    exitLinkedFullscreenIfNeeded,
    handleZoomOpen,
    handleWheelZoomEnter,
  };
}

export default function useEmakiZoomActions({
  resetZoom,
  toggleZoom,
  isZoomed,
  toggleFullscreen,
  handleFullScreen,
  exitLinkedFullscreenIfNeeded,
  data,
  liveSceneIndex,
  locale,
}) {
  const handleResetZoom = useCallback(() => {
    resetZoom();
    exitLinkedFullscreenIfNeeded();
  }, [resetZoom, exitLinkedFullscreenIfNeeded]);

  const handleExitImmersed = useCallback(() => {
    if (isZoomed) {
      handleResetZoom();
      return;
    }
    exitLinkedFullscreenIfNeeded();
  }, [isZoomed, handleResetZoom, exitLinkedFullscreenIfNeeded]);

  useEffect(() => {
    if (!toggleFullscreen || isZoomed) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      handleExitImmersed();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleFullscreen, isZoomed, handleExitImmersed]);

  const handleToggleZoom = useCallback(
    (e) => {
      const closing = Boolean(isZoomed);
      if (closing) {
        toggleZoom(e);
        if (toggleFullscreen) handleFullScreen("landscape");
      } else {
        toggleZoom(e);
      }
    },
    [isZoomed, toggleZoom, toggleFullscreen, handleFullScreen]
  );

  const handleOpenCommentaryFromZoom = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("emaki:commentary-open"));
  }, []);

  const zoomSceneMeta = useMemo(() => {
    const emakis = data?.emakis;
    const fallbackChapter =
      emakis?.[liveSceneIndex]?.chapter ?? emakis?.[liveSceneIndex]?.title ?? "";
    if (!Array.isArray(emakis)) {
      return { likeIndex: liveSceneIndex, chapter: fallbackChapter };
    }
    const ekotobas = emakis.filter((item) => item.cat === "ekotoba");
    if (!ekotobas.length) {
      return { likeIndex: liveSceneIndex, chapter: fallbackChapter };
    }
    let active = ekotobas[0];
    ekotobas.forEach((item) => {
      if (item.linkId <= liveSceneIndex) active = item;
    });
    return {
      likeIndex: active.linkId,
      chapter: active.chapter || fallbackChapter,
      sectionEkotoba: active,
    };
  }, [data?.emakis, liveSceneIndex]);

  const zoomSceneHeading = useMemo(() => {
    const current =
      zoomSceneMeta.sectionEkotoba ?? data?.emakis?.[liveSceneIndex];
    if (!current) return "";
    const panelsArg = data?.panels;
    const titleen = data?.titleen;
    const title = data?.title;
    const fromTexts =
      locale === "ja"
        ? ChaptersTitle(
            titleen,
            title,
            current.chapter,
            "title",
            current.genji_chapter,
            panelsArg
          )
        : ChaptersTitle(
            titleen,
            title,
            current.chapter,
            locale === "en"
              ? "titleen"
              : locale === "zh-Hans"
                ? "title_zh"
                : `title_${locale}`,
            current.genji_chapter,
            panelsArg
          ) ||
          ChaptersTitle(
            titleen,
            title,
            current.chapter,
            "titleen",
            current.genji_chapter,
            panelsArg
          );
    if (fromTexts) {
      if (typeof fromTexts === "string") {
        const trimmed = fromTexts.trim();
        if (trimmed && !/^\d+$/.test(trimmed)) return trimmed;
      } else {
        return fromTexts;
      }
    }
    if (locale === "ja") {
      const ch = String(current.chapter || "").trim();
      return /^\d+$/.test(ch) ? "" : ch;
    }
    const locKey = `chapter_${locale}`;
    const fallback = String(
      current[locKey] || current.chapteren || current.chapter || ""
    ).trim();
    return /^\d+$/.test(fallback) ? "" : fallback;
  }, [
    zoomSceneMeta.sectionEkotoba,
    data?.emakis,
    data?.panels,
    data?.titleen,
    data?.title,
    liveSceneIndex,
    locale,
  ]);

  return {
    handleResetZoom,
    handleExitImmersed,
    handleToggleZoom,
    handleOpenCommentaryFromZoom,
    zoomSceneMeta,
    zoomSceneHeading,
  };
}