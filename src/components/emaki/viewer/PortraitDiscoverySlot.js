/**
 * 縦画面インライン解説バー内の「次に観るおすすめ」スロット。
 * 余白高さに応じて 0〜2 件を表示（ResizeObserver）。
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import ExtractingListData from "@/utils/ExtractingListData";
import {
  expandDiscoveryTitleens,
  resolveViewerDiscoveryPlan,
} from "@/utils/resolveViewerDiscovery";
import styles from "@/components/emaki/commentary/portraitCommentaryBarStyles";

export default function PortraitDiscoverySlot({
  data,
  locale,
  enabled = false,
  remeasureKey = "",
}) {
  const slotRef = useRef(null);
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setVisibleCount(0);
      return undefined;
    }
    const el = slotRef.current;
    if (!el) return undefined;
    const measure = () => {
      const h = el.clientHeight;
      if (h < 135) setVisibleCount(0);
      else if (h < 225) setVisibleCount(1);
      else setVisibleCount(2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled, remeasureKey]);

  const items = useMemo(() => {
    if (!enabled || visibleCount <= 0) return [];
    const all = ExtractingListData();
    const plan = resolveViewerDiscoveryPlan(data, all);
    const ids = expandDiscoveryTitleens(
      plan.titleens,
      data?.titleen,
      2,
      Boolean(plan.noExpand)
    );
    const byTitleen = new Map(all.map((item) => [item.titleen, item]));
    return ids
      .map((id) => byTitleen.get(id))
      .filter(Boolean)
      .slice(0, visibleCount);
  }, [enabled, visibleCount, data]);

  if (!enabled) return null;

  return (
    <div
      ref={slotRef}
      className={styles.inlineDiscoverySlot}
      aria-hidden={visibleCount === 0 || items.length === 0}
    >
      {items.length === 0 ? null : (
        <div className={styles.inlineDiscoveryInner}>
          <p className={styles.inlineDiscoveryLabel}>
            {locale === "ja" ? "次に観るおすすめ" : "Recommended next"}
          </p>
          <ul className={styles.inlineDiscoveryList}>
            {items.map((item) => (
              <li key={item.titleen}>
                <Link href={`/${item.titleen}`} prefetch={false}>
                  <a className={styles.inlineDiscoveryCard}>
                    {item.thumb ? (
                      <img
                        className={styles.inlineDiscoveryThumb}
                        src={item.thumb}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className={styles.inlineDiscoveryThumbPh}
                        aria-hidden="true"
                      />
                    )}
                    <span className={styles.inlineDiscoveryTitle}>
                      {emakiDisplayTitle(item, locale)}
                      {locale === "ja" && item.edition
                        ? ` ${item.edition}`
                        : ""}
                    </span>
                  </a>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
