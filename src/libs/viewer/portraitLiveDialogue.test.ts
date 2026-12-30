import { describe, expect, it } from "vitest";
import {
  isPortraitLiveDialogueActive,
  shouldHidePortraitCommentary,
} from "./portraitLiveDialogue";

describe("portraitLiveDialogue", () => {
  it("is active only on portrait with clean mode", () => {
    expect(
      isPortraitLiveDialogueActive({ orientation: "portrait", isZoomCleanMode: true })
    ).toBe(true);
    expect(
      isPortraitLiveDialogueActive({ orientation: "portrait", isZoomCleanMode: false })
    ).toBe(false);
    expect(
      isPortraitLiveDialogueActive({ orientation: "landscape", isZoomCleanMode: true })
    ).toBe(false);
  });

  it("hides portrait commentary when live dialogue is on (unless fullscreen)", () => {
    expect(
      shouldHidePortraitCommentary({
        orientation: "portrait",
        isZoomCleanMode: true,
      })
    ).toBe(true);
    expect(
      shouldHidePortraitCommentary({
        orientation: "portrait",
        isZoomCleanMode: true,
        isFullscreen: true,
      })
    ).toBe(false);
  });
});