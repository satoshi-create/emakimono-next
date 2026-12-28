/**
 * 縦分割（portrait + 解説）時の --split-emaki-px 同期と RTL 先頭整列。
 * 抽出元: EmakiConteiner.js の ResizeObserver effect。
 */
import { useEffect, useRef } from "react";
import { scrollPositionStore } from "@/hooks/emaki/scrollPositionStore";

const SPLIT_RESIZE_HANDLE_PX = 20;
export const PORTRAIT_SPLIT_COMMENTARY_MIN_PX = 260;
const PORTRAIT_SPLIT_EMAKI_MAX_RATIO = 0.65;

export function usePortraitSplitSync({
  portraitSplitActive,
  splitContainerRef,
  articleRef,
  emakiRatio,
  readingDirection,
  isSplitDragging = false,
}) {
  const isSplitDraggingRef = useRef(isSplitDragging);
  isSplitDraggingRef.current = isSplitDragging;
  const hasAlignedRef = useRef(false);
  const anchorCenterRatioRef = useRef(null);
  const prevDraggingRef = useRef(false);

  useEffect(() => {
    const wasDragging = prevDraggingRef.current;
    prevDraggingRef.current = isSplitDragging;

    if (isSplitDragging && !wasDragging) {
      const articleEl = articleRef?.current;
      if (articleEl && articleEl.scrollWidth > 0) {
        const maxScroll = articleEl.scrollWidth - articleEl.clientWidth;
        if (articleEl.scrollLeft >= maxScroll - 4) {
          anchorCenterRatioRef.current = "END";
        } else {
          anchorCenterRatioRef.current =
            (articleEl.scrollLeft + articleEl.clientWidth / 2) /
            articleEl.scrollWidth;
        }
      }
    }
    if (!isSplitDragging && wasDragging) {
      anchorCenterRatioRef.current = null;
    }
  }, [isSplitDragging, articleRef]);

  useEffect(() => {
    if (!portraitSplitActive) {
      hasAlignedRef.current = false;
      return;
    }
    const el = splitContainerRef.current;
    if (!el) return;
    const isLtrScroll = readingDirection === "ltr";
    const isRtl = !isLtrScroll;
    let rtlAlignTimers = [];

    const alignPortraitSplitRtlStart = () => {
      if (!isRtl || scrollPositionStore.scrollRatio > 0) return;
      const article = articleRef?.current;
      if (!article) return;
      const maxScrollLeft = article.scrollWidth - article.clientWidth;
      if (maxScrollLeft <= 0) return;
      if (Math.abs(article.scrollLeft - maxScrollLeft) <= 8) return;
      if (article.scrollLeft > 8 && article.scrollLeft < maxScrollLeft - 8) return;
      article.scrollLeft = maxScrollLeft;
    };

    const scheduleRtlAlign = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(alignPortraitSplitRtlStart);
      });
      rtlAlignTimers.push(setTimeout(alignPortraitSplitRtlStart, 150));
      rtlAlignTimers.push(setTimeout(alignPortraitSplitRtlStart, 500));
    };

    const syncSplitEmakiPx = ({ skipRtlAlign = false } = {}) => {
      const containerH = el.getBoundingClientRect().height;
      if (containerH <= 0) return;

      const flexStackH = containerH - SPLIT_RESIZE_HANDLE_PX;
      const r = Math.min(emakiRatio, PORTRAIT_SPLIT_EMAKI_MAX_RATIO);
      const commentaryFromRatio = flexStackH * (1 - r);
      let emakiH = flexStackH * r;
      if (commentaryFromRatio < PORTRAIT_SPLIT_COMMENTARY_MIN_PX) {
        emakiH = flexStackH - PORTRAIT_SPLIT_COMMENTARY_MIN_PX;
      }
      const emakiMin = Math.max(100, containerH * 0.25);
      emakiH = Math.max(emakiMin, emakiH);

      const emakiPx = Math.floor(Math.max(100, emakiH));
      const nextVal = `${emakiPx}px`;
      if (el.style.getPropertyValue("--split-emaki-px") !== nextVal) {
        el.style.setProperty("--split-emaki-px", nextVal);
      }

      if (
        isSplitDraggingRef.current &&
        anchorCenterRatioRef.current != null
      ) {
        const anchor = anchorCenterRatioRef.current;
        const articleEl = articleRef?.current;
        if (articleEl) {
          requestAnimationFrame(() => {
            if (
              !isSplitDraggingRef.current ||
              anchorCenterRatioRef.current !== anchor
            ) {
              return;
            }
            const maxScroll = articleEl.scrollWidth - articleEl.clientWidth;
            if (anchor === "END") {
              articleEl.scrollLeft = Math.max(0, maxScroll);
            } else {
              articleEl.scrollLeft = Math.min(
                maxScroll,
                Math.max(
                  0,
                  anchor * articleEl.scrollWidth - articleEl.clientWidth / 2,
                ),
              );
            }
          });
        }
        return;
      }

      if (!skipRtlAlign && !hasAlignedRef.current) {
        hasAlignedRef.current = true;
        scheduleRtlAlign();
      }
    };

    const ro = new ResizeObserver(() => {
      syncSplitEmakiPx({ skipRtlAlign: true });
    });
    ro.observe(el);
    syncSplitEmakiPx();
    return () => {
      ro.disconnect();
      rtlAlignTimers.forEach(clearTimeout);
      rtlAlignTimers = [];
      el.style.removeProperty("--split-emaki-px");
    };
  }, [
    portraitSplitActive,
    emakiRatio,
    splitContainerRef,
    articleRef,
    readingDirection,
  ]);
}