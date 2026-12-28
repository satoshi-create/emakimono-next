/**
 * 縦分割（portrait + 解説）時の --split-emaki-px 同期と RTL 先頭整列。
 * 抽出元: EmakiConteiner.js の ResizeObserver effect。
 */
import { useEffect } from "react";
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
  useEffect(() => {
    if (!portraitSplitActive) return;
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

      const articleEl = articleRef?.current;
      let preservedScrollRatio = null;
      if (articleEl) {
        const maxScroll = articleEl.scrollWidth - articleEl.clientWidth;
        if (maxScroll > 0) {
          preservedScrollRatio = isLtrScroll
            ? Math.max(0, articleEl.scrollLeft) / maxScroll
            : Math.abs(articleEl.scrollLeft) / maxScroll;
        }
      }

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

      if (isSplitDragging) return;

      const shouldSkipRtlAlign = skipRtlAlign;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (articleEl && preservedScrollRatio != null) {
            const maxScroll = articleEl.scrollWidth - articleEl.clientWidth;
            if (maxScroll > 0) {
              articleEl.scrollLeft = isLtrScroll
                ? preservedScrollRatio * maxScroll
                : preservedScrollRatio * maxScroll;
            }
          }
          if (!shouldSkipRtlAlign) {
            scheduleRtlAlign();
          }
        });
      });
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
    isSplitDragging,
  ]);
}