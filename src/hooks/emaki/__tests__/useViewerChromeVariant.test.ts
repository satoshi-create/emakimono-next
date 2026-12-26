import { describe, expect, it } from "vitest";
import { resolveViewerChromeVariant } from "../useViewerChromeVariant";

describe("resolveViewerChromeVariant", () => {
  it("1. 縦画面・通常 → inline-portrait", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "portrait",
        isMobileLandscape: false,
        isZoomed: false,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: true,
      isImmersed: false,
      isShortUI: true,
      isDesktopLandscapeZoom: false,
      chromeVariant: "inline-portrait",
    });
  });

  it("2. 縦画面・ズームのみ → short", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "portrait",
        isMobileLandscape: false,
        isZoomed: true,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: true,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: false,
      chromeVariant: "short",
    });
  });

  it("3. 縦画面・全画面のみ → short", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "portrait",
        isMobileLandscape: false,
        isZoomed: false,
        isFullscreen: true,
      })
    ).toEqual({
      isPortraitLike: true,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: false,
      chromeVariant: "short",
    });
  });

  it("4. スマホ横・通常 → desktop", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: true,
        isZoomed: false,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: false,
      isShortUI: false,
      isDesktopLandscapeZoom: false,
      chromeVariant: "desktop",
    });
  });

  it("5. スマホ横・ズームのみ → short", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: true,
        isZoomed: true,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: false,
      chromeVariant: "short",
    });
  });

  it("6. スマホ横・全画面のみ → short", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: true,
        isZoomed: false,
        isFullscreen: true,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: false,
      chromeVariant: "short",
    });
  });

  it("7. デスクトップ横・通常 → desktop", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: false,
        isZoomed: false,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: false,
      isShortUI: false,
      isDesktopLandscapeZoom: false,
      chromeVariant: "desktop",
    });
  });

  it("8. デスクトップ横・全画面のみ → short", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: false,
        isZoomed: false,
        isFullscreen: true,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: true,
      chromeVariant: "short",
    });
  });

  it("9. デスクトップ横・ズーム → short（スマホ縦ショート UI と統一）", () => {
    expect(
      resolveViewerChromeVariant({
        orientation: "landscape",
        isMobileLandscape: false,
        isZoomed: true,
        isFullscreen: false,
      })
    ).toEqual({
      isPortraitLike: false,
      isImmersed: true,
      isShortUI: true,
      isDesktopLandscapeZoom: true,
      chromeVariant: "short",
    });
  });
});