import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { getHomeHeroConfig, resolveHeroPrimaryCta } from "@/data/homeHeroConfig";
import { buildCloudinaryUrl } from "@/utils/cloudinaryUrl";
import { emakiDisplayTitle, formatEraLabel, formatTypeLabel, getLocalizedField } from "@/utils/emakiDisplayTitle";
import styles from "@/styles/HomeHero.module.css";

/** 完全な Cloudinary upload URL の w_* を差し替え（無い場合は変換群を挿入） */
function optimizeCloudinaryUploadUrl(url, width) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  if (/\bw_\d+\b/.test(url)) {
    return url.replace(/\bw_\d+\b/g, `w_${width}`);
  }
  return url.replace("/upload/", `/upload/c_limit,w_${width},f_auto,q_auto:good/`);
}

function resolveSceneImageUrl(rawSrc, isMobile = false) {
  if (!rawSrc) return "";
  const width = isMobile ? 400 : 800;
  const transforms = ["c_limit", `w_${width}`, "f_auto", "q_auto:good"];

  if (rawSrc.startsWith("http://") || rawSrc.startsWith("https://")) {
    return optimizeCloudinaryUploadUrl(rawSrc, width);
  }
  if (rawSrc.startsWith("/")) {
    return rawSrc;
  }
  return buildCloudinaryUrl(rawSrc, transforms);
}

// スクロール速度（px / 秒）
const SCROLL_SPEED_PX_PER_SEC = 42;

/** HomeHero 再マウントでも進行距離を維持（workSlug:dir → px） */
const heroScrollProgressMap = new Map();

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
  const [isMobile, setIsMobile] = useState(false);
  const trackRef = useRef(null);
  const distanceRef = useRef(0);
  const scrollIdentityRef = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [locale]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mql = window.matchMedia("(max-width: 768px)");
    const sync = () => setIsMobile(mql.matches);
    sync();
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", sync);
      return () => mql.removeEventListener("change", sync);
    }
    mql.addListener(sync);
    return () => mql.removeListener(sync);
  }, []);

  const activeWork = featuredWorks[activeIndex] || featuredWorks[0] || null;
  const activeStats = activeWork ? heroStatsBySlug[activeWork.titleen] : null;
  const sceneBundle = activeWork ? heroScenesBySlug[activeWork.titleen] : null;
  const isLtr = (sceneBundle?.readingDirection || activeWork?.readingDirection) === "ltr";

  const stripUrlsRaw = useMemo(() => {
    if (!activeWork) return [];
    const rawList =
      Array.isArray(sceneBundle?.scenes) && sceneBundle.scenes.length > 0
        ? sceneBundle.scenes
        : Array.isArray(activeWork.emakis)
          ? activeWork.emakis.filter((item) => item && item.src).map((s) => s.src)
          : [];
    const capped = isMobile ? rawList.slice(0, 6) : rawList;
    const baseUrls = capped.map((src) => resolveSceneImageUrl(src, isMobile)).filter(Boolean);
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
  }, [activeWork, sceneBundle, isLtr, isMobile]);

  // 親再レンダーで配列参照が変わっても、URL中身が同一なら effect を再実行しない
  const stripKey = stripUrlsRaw.join("|");
  const stripUrls = useMemo(() => stripUrlsRaw, [stripKey]);

  // 1セット実幅を固定計測し、境界でピクセル一致するシームレス無限ループ
  useEffect(() => {
    const identity = `${activeWork?.titleen || ""}:${isLtr ? "ltr" : "rtl"}`;
    // 再マウント時も Map から復元（useRef だけでは消える）
    if (scrollIdentityRef.current !== identity) {
      scrollIdentityRef.current = identity;
      distanceRef.current = heroScrollProgressMap.get(identity) ?? 0;
    } else {
      distanceRef.current = heroScrollProgressMap.get(identity) ?? distanceRef.current;
    }

    const el = trackRef.current;
    const strip = el?.firstElementChild;
    if (!el || !strip || stripUrls.length === 0) return;

    let rafId = 0;
    let cancelled = false;
    let lastTime = performance.now();
    let loopWidth = 0;

    const measure = () => {
      const w = strip.getBoundingClientRect().width;
      if (w <= 0) return;
      if (loopWidth > 0 && w !== loopWidth) {
        distanceRef.current %= w;
        heroScrollProgressMap.set(identity, distanceRef.current);
      }
      loopWidth = w;
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (loopWidth > 0) {
        distanceRef.current = (distanceRef.current + SCROLL_SPEED_PX_PER_SEC * dt) % loopWidth;
        heroScrollProgressMap.set(identity, distanceRef.current);
        // RTL: 左(-loopWidth)→右(0) / LTR: 右(0)→左(-loopWidth)
        const translateX = isLtr ? -distanceRef.current : -loopWidth + distanceRef.current;
        el.style.transform = `translate3d(${translateX}px, 0, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const imgs = Array.from(el.querySelectorAll("img"));
    Promise.all(
      imgs.map((img) =>
        typeof img.decode === "function"
          ? img.decode().catch(() => {})
          : img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
              })
      )
    ).then(() => {
      if (cancelled) return;
      measure();
      // RTL 初期位置を1セット分左へ（LTR は 0）— Map / distanceRef から復元
      if (!isLtr && loopWidth > 0) {
        el.style.transform = `translate3d(${-loopWidth + distanceRef.current}px, 0, 0)`;
      } else if (isLtr && distanceRef.current > 0) {
        el.style.transform = `translate3d(${-distanceRef.current}px, 0, 0)`;
      }
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    });

    const ro = new ResizeObserver(() => measure());
    ro.observe(strip);

    return () => {
      cancelled = true;
      heroScrollProgressMap.set(identity, distanceRef.current);
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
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
            className={styles.scrollTrack}
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className={styles.sceneStrip}>
                {stripUrls.map((url, imgIdx) => {
                  const isPriority = dupIdx === 0 && imgIdx < 3;
                  return (
                  <img
                    key={`${dupIdx}-${imgIdx}`}
                    src={url}
                    alt=""
                    className={styles.sceneImg}
                    loading="eager"
                    {...(isPriority
                      ? { fetchPriority: "high" }
                      : { decoding: "async" })}
                  />
                  );
                })}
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
