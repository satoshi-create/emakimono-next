/**
 * SceneCommentaryBar — 小画面収納・スポット選択同期・ズーム時バー外タップ。
 */
import { useCallback, useEffect, useRef } from "react";
import { isCompactViewport } from "@/components/emaki/commentary/useCommentaryBarShell";

export function useSceneCommentaryBarSync({
  shell,
  selectedSpot,
  onSelectSpot,
  isZoomed,
  barWrapRef,
}) {
  const closeBarIfCompact = useCallback(() => {
    if (isCompactViewport()) shell.setClosed(true);
  }, [shell.setClosed]);

  const onSelectSpotFromCommentary = useCallback(
    (spot) => {
      onSelectSpot?.(spot);
      closeBarIfCompact();
    },
    [onSelectSpot, closeBarIfCompact]
  );

  const selectedSpotId =
    selectedSpot?.id != null ? String(selectedSpot.id) : null;
  const prevSelectedSpotIdRef = useRef(undefined);

  useEffect(() => {
    if (prevSelectedSpotIdRef.current === undefined) {
      prevSelectedSpotIdRef.current = selectedSpotId;
      return;
    }
    if (prevSelectedSpotIdRef.current === selectedSpotId) return;
    prevSelectedSpotIdRef.current = selectedSpotId;
    if (selectedSpotId) closeBarIfCompact();
  }, [selectedSpotId, closeBarIfCompact]);

  useEffect(() => {
    const onBadgeSelect = () => closeBarIfCompact();
    window.addEventListener("emaki:spot-badge-select", onBadgeSelect);
    return () =>
      window.removeEventListener("emaki:spot-badge-select", onBadgeSelect);
  }, [closeBarIfCompact]);

  const zoomOutsideTapRef = useRef(null);

  useEffect(() => {
    if (shell.closed || !isZoomed) return undefined;

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      zoomOutsideTapRef.current = {
        x: e.clientX,
        y: e.clientY,
        inside: Boolean(barWrapRef.current?.contains(e.target)),
      };
    };

    const onPointerUp = (e) => {
      if (e.button !== 0) return;
      const start = zoomOutsideTapRef.current;
      zoomOutsideTapRef.current = null;
      if (!start) return;
      if (!isCompactViewport()) return;
      if (start.inside || barWrapRef.current?.contains(e.target)) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 8) return;
      shell.setClosed(true);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
    };
  }, [shell.closed, isZoomed, shell.setClosed, barWrapRef]);

  return { closeBarIfCompact, onSelectSpotFromCommentary };
}