import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useMemo, useState } from "react";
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
  useEffect(() => {
    setActiveIndex(0);
  }, [locale]);

  const activeWork = featuredWorks[activeIndex] || featuredWorks[0] || null;
  const activeStats = activeWork ? heroStatsBySlug[activeWork.titleen] : null;
  const sceneBundle = activeWork ? heroScenesBySlug[activeWork.titleen] : null;
  const isLtr = (sceneBundle?.readingDirection || activeWork?.readingDirection) === "ltr";

  const sceneUrls = useMemo(() => {
    if (!activeWork) return [];
    const rawList =
      Array.isArray(sceneBundle?.scenes) && sceneBundle.scenes.length > 0
        ? sceneBundle.scenes
        : Array.isArray(activeWork.emakis)
          ? activeWork.emakis.filter((item) => item && item.src).slice(0, 6).map((s) => s.src)
          : [];
    const urls = rawList.map((src) => resolveSceneImageUrl(src)).filter(Boolean);
    if (urls.length > 0) {
      return isLtr ? urls : [...urls].reverse();
    }
    return activeWork.thumb ? [activeWork.thumb] : [];
  }, [activeWork, sceneBundle, isLtr]);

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
      {sceneUrls.length > 0 && (
        <div className={styles.scrollTrackWrap} aria-hidden="true">
          <div
            key={`${activeWork?.titleen || "hero"}-${isLtr ? "ltr" : "rtl"}`}
            className={isLtr ? styles.scrollTrackLtr : styles.scrollTrackRtl}
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className={styles.sceneStrip}>
                {sceneUrls.map((url, imgIdx) => (
                  <img
                    key={`${dupIdx}-${imgIdx}`}
                    src={url}
                    alt=""
                    className={styles.sceneImg}
                    loading={dupIdx === 0 && imgIdx < 4 ? "eager" : "lazy"}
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
