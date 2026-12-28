import { useState, useRef, useCallback, useEffect } from "react";

const STORAGE_KEY = "emaki_viewer_split_ratio";
const PRESETS = [0.55, 0.35, 0.72]; // 標準 / 解説広め / 絵巻広め
const MIN_RATIO = 0.25;
const MAX_RATIO = 0.75;
const DRAG_THRESHOLD_PX = 4;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function useResizableSplit(defaultRatio = 0.55, options = {}) {
  const minRatio = options.minRatio ?? MIN_RATIO;
  const maxRatio = options.maxRatio ?? MAX_RATIO;
  const [emakiRatio, setEmakiRatio] = useState(defaultRatio);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    startY: 0,
    startRatio: defaultRatio,
    moved: false,
    latestRatio: defaultRatio,
    pointerId: null,
    captureTarget: null,
  });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed)) {
          const clamped = clamp(parsed, minRatio, maxRatio);
          setEmakiRatio(clamped);
          dragStateRef.current.latestRatio = clamped;
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const saveRatio = useCallback((ratio) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(ratio));
    } catch {
      // ignore
    }
  }, []);

  const cyclePreset = useCallback(() => {
    setEmakiRatio((current) => {
      let closestIdx = 0;
      let minDiff = Infinity;
      PRESETS.forEach((p, idx) => {
        const diff = Math.abs(p - current);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
      });
      const nextRatio = PRESETS[(closestIdx + 1) % PRESETS.length];
      dragStateRef.current.latestRatio = nextRatio;
      saveRatio(nextRatio);
      return nextRatio;
    });
  }, [saveRatio]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e) => {
      if (!dragStateRef.current.active) return;
      const container = containerRef.current;
      if (!container) return;

      const clientY =
        e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
      const deltaY = clientY - dragStateRef.current.startY;
      if (Math.abs(deltaY) > DRAG_THRESHOLD_PX) {
        dragStateRef.current.moved = true;
      }
      if (!dragStateRef.current.moved) return;

      const height = container.getBoundingClientRect().height;
      if (height <= 0) return;

      const nextRatio = clamp(
        dragStateRef.current.startRatio + deltaY / height,
        minRatio,
        maxRatio
      );
      dragStateRef.current.latestRatio = nextRatio;
      setEmakiRatio(nextRatio);
    };

    const handleUp = (e) => {
      if (!dragStateRef.current.active) return;
      const { captureTarget, pointerId } = dragStateRef.current;
      if (
        captureTarget?.releasePointerCapture &&
        pointerId != null &&
        captureTarget.hasPointerCapture?.(pointerId)
      ) {
        try {
          captureTarget.releasePointerCapture(pointerId);
        } catch {
          // ignore
        }
      }
      dragStateRef.current.active = false;
      dragStateRef.current.captureTarget = null;
      dragStateRef.current.pointerId = null;
      setIsDragging(false);

      if (!dragStateRef.current.moved) {
        cyclePreset();
      } else {
        saveRatio(dragStateRef.current.latestRatio);
      }
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isDragging, cyclePreset, saveRatio, minRatio, maxRatio]);

  const stopTouchPropagation = useCallback((e) => {
    e.stopPropagation();
  }, []);

  const handlePointerDown = useCallback(
    (e) => {
      // マウス右クリックのみ除外（DevTools エミュレーションの button: -1 や touch を通す）
      if (e.button === 2) return;
      e.preventDefault();
      e.stopPropagation();

      const clientY =
        e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
      const captureTarget = e.currentTarget;
      if (captureTarget?.setPointerCapture && e.pointerId != null) {
        try {
          captureTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      dragStateRef.current = {
        active: true,
        startY: clientY,
        startRatio: emakiRatio,
        moved: false,
        latestRatio: emakiRatio,
        pointerId: e.pointerId ?? null,
        captureTarget,
      };
      setIsDragging(true);
    },
    [emakiRatio]
  );

  return {
    containerRef,
    emakiRatio,
    commentaryRatio: 1 - emakiRatio,
    isDragging,
    handleProps: {
      onPointerDown: handlePointerDown,
      onMouseDown: handlePointerDown,
      onTouchStart: stopTouchPropagation,
      onTouchMove: stopTouchPropagation,
    },
  };
}
