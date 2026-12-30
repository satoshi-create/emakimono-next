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
  if (isFullscreen) return false;
  return isPortraitLiveDialogueActive({ orientation, isZoomCleanMode });
}