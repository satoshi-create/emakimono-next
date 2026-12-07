import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { getHomeHeroConfig, resolveHeroPrimaryCta } from "@/data/homeHeroConfig";
import { buildCloudinaryUrl } from "@/utils/cloudinaryUrl";
import { emakiDisplayTitle, formatEraLabel, formatTypeLabel, getLocalizedField } from "@/utils/emakiDisplayTitle";
import styles from "@/styles/HomeHero.module.css";

function resolveSceneImageUrl(rawSrc) {
  if (!rawSrc) return "";
  if (rawSrc.startsWith("http://") || rawSrc.startsWith("https://") || rawSrc.startsWith("/")) {
    return rawSrc;
  }
  return buildCloudinaryUrl(rawSrc, ["c_limit", "w_800", "f_auto", "q_auto:good"]);
}

// スクロール速度（px / 秒）
const SCROLL_SPEED_PX_PER_SEC = 42;

export default function HomeHero({ emakis = [], heroScenesBySlug = {}, heroStatsBySlug = {} }) {
  const { locale = "ja" } = useRouter();
  const { t } = useTranslation("common");
  const config = useMemo(() => getHomeHeroConfig(locale), [locale]);

  const featuredWorks = useMemo(() => {
    const map = new Map(emakis.map((e) => [e.titleen, e]));
    const list = (config.slugs || []).map((slug) => map.get(slug)).filter(Boolean);
    return list.length > 0 ? list : emakis.slice(0, 3);
  }, [emakis, config]);

  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [locale]);

  const activeWork = featuredWorks[activeIndex] || featuredWorks[0] || null;
  const activeStats = activeWork ? heroStatsBySlug[activeWork.titleen] : null;
  const sceneBundle = activeWork ? heroScenesBySlug[activeWork.titleen] : null;
  const isLtr = (sceneBundle?.readingDirection || activeWork?.readingDirection) === "ltr";

  const stripUrls = useMemo(() => {
    if (!activeWork) return [];
    const rawList =
      Array.isArray(sceneBundle?.scenes) && sceneBundle.scenes.length > 0
        ? sceneBundle.scenes
        : Array.isArray(activeWork.emakis)
          ? activeWork.emakis.filter((item) => item && item.src).map((s) => s.src)
          : [];
    const baseUrls = rawList.map((src) => resolveSceneImageUrl(src)).filter(Boolean);
    const ordered = baseUrls.length > 0
      ? (isLtr ? baseUrls : [...baseUrls].reverse())
      : (activeWork.thumb ? [activeWork.thumb] : []);
    if (ordered.length === 0) return [];

    const repeatCount = Math.max(1, Math.ceil(10 / ordered.length));
    const expanded = [];
    for (let i = 0; i < repeatCount; i += 1) {
      expanded.push(...ordered);
    }
    return expanded;
  }, [activeWork, sceneBundle, isLtr]);

  // requestAnimationFrame による実幅追従型シームレス無限ループ
  useEffect(() => {
    const el = trackRef.current;
    if (!el || stripUrls.length === 0) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let distance = 0; // 0 〜 halfWidth の累積移動距離(px)

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const halfWidth = el.scrollWidth / 2;
      if (halfWidth > 0) {
        distance = (distance + SCROLL_SPEED_PX_PER_SEC * dt) % halfWidth;
        // RTL: 左(-halfWidth)から右(0)へ流れる / LTR: 右(0)から左(-halfWidth)へ流れる
        const translateX = isLtr ? -distance : -halfWidth + distance;
        el.style.transform = `translate3d(${translateX}px, 0, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stripUrls, activeWork?.titleen, isLtr]);

  const workTitle = activeWork ? emakiDisplayTitle(activeWork, locale) : "";
  const workEra = activeWork
    ? formatEraLabel(activeWork.eraen, locale) ||
      getLocalizedField(activeWork, "era", locale) ||
      activeWork.eraen
    : "";
  const workType = activeWork
    ? formatTypeLabel(activeWork.typeen, locale) ||
      getLocalizedField(activeWork, "type", locale) ||
      activeWork.typeen
    : "";

  return (
    <section className={styles.heroSection}>
      {stripUrls.length > 0 && (
        <div className={styles.scrollTrackWrap} aria-hidden="true">
          <div
            ref={trackRef}
            key={`${activeWork?.titleen || "hero"}-${isLtr ? "ltr" : "rtl"}`}
            className={styles.scrollTrack}
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className={styles.sceneStrip}>
                {stripUrls.map((url, imgIdx) => (
                  <img
                    key={`${dupIdx}-${imgIdx}`}
                    src={url}
                    alt=""
                    className={styles.sceneImg}
                    loading="eager"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={styles.bgOverlay} />

      {activeStats && (activeStats.rank || activeStats.views != null) && (
        <div className={styles.statsCornerBadge} aria-label="Popularity stats">
          {activeStats.rank ? (
            <span className={styles.statsRank}>🏆 #{activeStats.rank}</span>
          ) : null}
          {activeStats.rank && activeStats.views != null ? (
            <span className={styles.statsDivider} />
          ) : null}
          {activeStats.views != null ? (
            <span className={styles.statsViews}>
              👁 {Number(activeStats.views).toLocaleString()}
            </span>
          ) : null}
        </div>
      )}

      <div className={styles.innerContainer}>
        <div className={styles.textCol}>
          <h1 className={styles.title}>{config.title || t("home.hero.title")}</h1>
          <p className={styles.desc}>{config.desc || t("home.hero.desc")}</p>

          {activeWork && (
            <div className={styles.activeWorkRow}>
              {workType ? <span className={styles.badge}>{workType}</span> : null}
              {workEra ? <span className={styles.badge}>{workEra}</span> : null}
              <span className={styles.workCaption}>{workTitle}</span>
            </div>
          )}

          <div className={styles.ctaRow}>
            {activeWork && (
              <Link href={`/${activeWork.titleen}`}>
                <a className={styles.primaryBtn}>{resolveHeroPrimaryCta(config, activeWork)} →</a>
              </Link>
            )}
            <Link href="/emaki-hub">
              <a className={styles.secondaryBtn}>{config.ctaSecondary}</a>
            </Link>
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        {featuredWorks.length > 1 && (
          <div className={styles.dotsGroup} role="tablist">
            {featuredWorks.map((item, idx) => {
              const itemTitle = emakiDisplayTitle(item, locale);
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.titleen}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={itemTitle}
                  title={itemTitle}
                  onClick={() => setActiveIndex(idx)}
                  className={`${styles.dotBtn} ${isActive ? styles.dotBtnActive : ""}`}
                />
              );
            })}
          </div>
        )}
        <div className={styles.scrollCue} aria-hidden="true">
          <span>SCROLL</span>
          <span className={styles.scrollArrow}>↓</span>
        </div>
      </div>
    </section>
  );
}
