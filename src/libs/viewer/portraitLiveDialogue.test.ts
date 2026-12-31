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

  it("keeps portrait commentary visible during live dialogue (Gemini Live / screen share)", () => {
    expect(
      shouldHidePortraitCommentary({
        orientation: "portrait",
        isZoomCleanMode: true,
      })
    ).toBe(false);
    expect(
      shouldHidePortraitCommentary({
        orientation: "portrait",
        isZoomCleanMode: true,
        isFullscreen: true,
      })
    ).toBe(false);
  });
});