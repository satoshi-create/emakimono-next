import { useMemo } from "react";

/**
 * ビューア Chrome（ズーム層・コメンタリーバー）のレイアウト種別を統一判定する。
 * @returns {{ isPortraitLike: boolean, isImmersed: boolean, isShortUI: boolean, isDesktopLandscapeZoom: boolean, chromeVariant: "inline-portrait" | "short" | "desktop" }}
 */
export function resolveViewerChromeVariant({
  orientation,
  isMobileLandscape,
  isZoomed,
  isFullscreen,
}) {
  const isPortraitLike = orientation === "portrait";
  const isImmersed = Boolean(isZoomed || isFullscreen);
  const isDesktopLandscapeZoom =
    orientation === "landscape" && !isMobileLandscape && Boolean(isZoomed);
  const isShortUI =
    isPortraitLike ||
    (isMobileLandscape && isImmersed) ||
    isDesktopLandscapeZoom;

  let chromeVariant = "desktop";
  if (isPortraitLike && !isImmersed) {
    chromeVariant = "inline-portrait";
  } else if (isShortUI && isImmersed) {
    chromeVariant = "short";
  }

  return {
    isPortraitLike,
    isImmersed,
    isShortUI,
    isDesktopLandscapeZoom,
    chromeVariant,
  };
}

export function useViewerChromeVariant({
  orientation,
  isMobileLandscape,
  isZoomed,
  isFullscreen,
}) {
  return useMemo(
    () =>
      resolveViewerChromeVariant({
        orientation,
        isMobileLandscape,
        isZoomed,
        isFullscreen,
      }),
    [orientation, isMobileLandscape, isZoomed, isFullscreen]
  );
}