import HomeGalleryLink from "@/components/home/HomeGalleryLink";
import Title from "@/components/ui/Title";
import { RAKUCHU_RAKUGAI_CLUSTER_TITLEEN } from "@/libs/constants/discoveryLinks";
import { HOME_LATEST_SCROLLS } from "@/libs/constants/links";
import styles from "@/styles/HomeLatestScrolls.module.css";
import ExtractingListData from "@/utils/ExtractingListData";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "next-i18next";

const LATEST_COUNT = 8;
const AUTO_SCROLL_MS = 3500;

const PUBLISHED_AT_FALLBACK = Object.fromEntries(
  HOME_LATEST_SCROLLS.map((entry) => [entry.titleen, entry.publishedAt])
);

const resolvePublishedAt = (item) =>
  item.publishedAt || PUBLISHED_AT_FALLBACK[item.titleen] || null;

const compareNewest = (a, b) => {
  const pa = a.publishedAt;
  const pb = b.publishedAt;
  if (pa && pb) {
    const byDate = pb.localeCompare(pa);
    if (byDate !== 0) return byDate;
    return b._idx - a._idx;
  }
  if (pa && !pb) return -1;
  if (!pa && pb) return 1;
  return b._idx - a._idx;
};

const isByobuWork = (item) =>
  item.typeen === "byobu" ||
  RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.includes(item.titleen) ||
  item.type === "byobu";

export const buildLatestScrollItems = (allEmakis, limit = LATEST_COUNT) => {
  const indexed = allEmakis.map((item, _idx) => ({
    ...item,
    _idx,
    publishedAt: resolvePublishedAt(item),
  }));
  return indexed.sort(compareNewest).slice(0, limit).map((item, index) => ({
    ...item,
    order: index + 1,
    publishedAt: item.publishedAt || PUBLISHED_AT_FALLBACK[item.titleen],
  }));
};

export const getLatestScrollTitleens = (allEmakis, limit = LATEST_COUNT) =>
  buildLatestScrollItems(allEmakis, limit).map((item) => item.titleen);

const formatPublishedAt = (publishedAt, locale, t) => {
  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return publishedAt;
  if (locale === "en") {
    return date.toLocaleDateString("en", { year: "numeric", month: "long" });
  }
  return t("home.latest.published", {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  });
};

const scrollTitleForLocale = (item, locale) => emakiDisplayTitle(item, locale);

const HomeLatestScrolls = () => {
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const isEn = locale === "en";
  const removeNestedArrayObj = ExtractingListData();
  const scrollerRef = useRef(null);
  const trackRef = useRef(null);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const latestItems = useMemo(
    () => buildLatestScrollItems(removeNestedArrayObj, LATEST_COUNT),
    [removeNestedArrayObj]
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const getScrollStep = useCallback(() => {
    const track = trackRef.current;
    if (!track?.firstElementChild) return 0;
    const card = track.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 12;
    return card.getBoundingClientRect().width + gap;
  }, []);

  const scrollCarousel = useCallback(
    (direction = 1) => {
      const el = scrollerRef.current;
      if (!el) return;
      const step = getScrollStep();
      if (!step) return;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const behavior = reducedMotion ? "auto" : "smooth";
      if (direction > 0 && el.scrollLeft >= maxScroll - 2) {
        el.scrollTo({ left: 0, behavior });
        return;
      }
      if (direction < 0 && el.scrollLeft <= 2) {
        el.scrollTo({ left: maxScroll, behavior });
        return;
      }
      el.scrollBy({ left: direction * step, behavior });
    },
    [getScrollStep, reducedMotion]
  );

  useEffect(() => {
    if (autoplayPaused || reducedMotion || latestItems.length <= 1) return undefined;
    const id = window.setInterval(() => scrollCarousel(1), AUTO_SCROLL_MS);
    return () => window.clearInterval(id);
  }, [autoplayPaused, reducedMotion, latestItems.length, scrollCarousel]);

  const pauseAutoplay = () => setAutoplayPaused(true);
  const resumeAutoplay = () => setAutoplayPaused(false);

  const handleManualNav = (direction) => {
    pauseAutoplay();
    scrollCarousel(direction);
  };

  if (latestItems.length === 0) return null;

  return (
    <section className={`section-grid section-padding ${styles.section}`}>
      <Title sectiontitle={t("home.latestSectionTitle")} />
      <div
        className={styles.carouselWrap}
        onMouseEnter={pauseAutoplay}
        onMouseLeave={resumeAutoplay}
        onFocusCapture={pauseAutoplay}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) resumeAutoplay();
        }}
      >
        <button
          type="button"
          className={styles.navBtn}
          aria-label={isEn ? "Previous work" : "前の作品"}
          onClick={() => handleManualNav(-1)}
        >
          ‹
        </button>
        <div
          ref={scrollerRef}
          className={styles.scroller}
          onTouchStart={pauseAutoplay}
          onTouchEnd={resumeAutoplay}
        >
          <div ref={trackRef} className={styles.track}>
          {latestItems.map((item) => {
            const isByobu =
              RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.includes(item.titleen) ||
              item.type === "byobu";
            return (
              <Link href={`/${item.titleen}`} key={item.titleen} prefetch={false}>
                <a className={styles.card}>
                  <div className={styles.thumbWrap}>
                    <Image
                      src={item.thumb}
                      alt={item.title}
                      layout="fill"
                      objectFit="cover"
                      sizes="(max-width: 767px) 83vw, 32vw"
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkmF/vAwADMQFs4YXxygAAAABJRU5ErkJggg=="
                    />
                  </div>
                  <div className={styles.body}>
                    <div className={styles.metaRow}>
                      <span className={styles.orderBadge}>
                        {t("home.latestOrderBadge", { order: item.order })}
                      </span>
                      {item.order === 1 && (
                        <span className={styles.newBadge}>
                          {t("home.latestNewBadge")}
                        </span>
                      )}
                      {item.publishedAt && (
                        <span className={styles.date}>
                          {formatPublishedAt(item.publishedAt, locale, t)}
                        </span>
                      )}
                    </div>
                    <h3 className={styles.title}>
                      {scrollTitleForLocale(item, locale)}
                      {locale === "ja" && item.edition ? ` ${item.edition}` : ""}
                    </h3>
                    <div className={styles.typeRow}>
                      <span className={styles.era}>
                        {locale === "zh-Hans"
                          ? item.era_zh || `${item.era}时代`
                          : locale === "fr"
                            ? item.era_fr ||
                              t("home.latest.eraPeriod", {
                                era: item.eraen || item.era,
                              })
                            : t("home.latest.eraPeriod", {
                                era:
                                  locale === "ja"
                                    ? item.era
                                    : item.eraen || item.era,
                              })}
                      </span>
                      <span
                        className={
                          isByobu ? styles.typeBadgeByobu : styles.typeBadgeEmaki
                        }
                      >
                        {isByobu
                          ? t("home.latest.typeByobu")
                          : t("home.latest.typeEmaki")}
                      </span>
                    </div>
                  </div>
                </a>
              </Link>
            );
          })}
          </div>
        </div>
        <button
          type="button"
          className={styles.navBtn}
          aria-label={isEn ? "Next work" : "次の作品"}
          onClick={() => handleManualNav(1)}
        >
          ›
        </button>
      </div>
      <HomeGalleryLink />
    </section>
  );
};

export default HomeLatestScrolls;