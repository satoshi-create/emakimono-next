/**
 * スマホ縦（portrait）のライブ対話モード（zoom clean mode）判定。
 * デスクトップ・横画面には適用しない。
 */
export function isPortraitLiveDialogueActive({
  orientation,
  isZoomCleanMode,
}) {
  return orientation === "portrait" && Boolean(isZoomCleanMode);
}

export function shouldHidePortraitCommentary({
  orientation,
  isZoomCleanMode,
  isFullscreen = false,
}) {
  void orientation;
  void isZoomCleanMode;
  void isFullscreen;
  // Gemini Live（画面共有）運用ではコメンタリーバーを維持し、場面識別のコンテキストを保つ。
  return false;
}