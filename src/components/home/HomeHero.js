import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { getHomeHeroConfig, resolveHeroPrimaryCta } from "@/data/homeHeroConfig";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";
import { emakiDisplayTitle, formatEraLabel, formatTypeLabel, getLocalizedField } from "@/utils/emakiDisplayTitle";

function resolveSceneImageUrl(rawSrc, isMobile = false) {
  if (!rawSrc) return "";
  if (rawSrc.startsWith("/")) {
    return rawSrc;
  }
  return buildCloudflareImageUrl(rawSrc, [], {
    purpose: "display",
    requestWidth: isMobile ? 800 : 1600,
  });
}

// ヒーローでループさせるシーン上限（巻頭から最大6枚）
const MAX_HERO_SCENES = 6;
// 遅延読み込みまでのプレースホルダー（1x1透明SVG・ネットワークリクエストなし）
const HERO_IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/%3E";

// スクロール速度（px / 秒）
const SCROLL_SPEED_PX_PER_SEC = 42;

/** HomeHero 再マウントでも進行距離を維持（workSlug:dir → px） */
const heroScrollProgressMap = new Map();

export default function HomeHero({ emakis = [], heroScenesBySlug = {}, heroStatsBySlug = {} }) {
  const router = useRouter();
  const { locale = "ja", events: routerEvents } = router;
  const { t } = useTranslation("common");
  const config = useMemo(() => getHomeHeroConfig(locale), [locale]);

  const featuredWorks = useMemo(() => {
    const map = new Map(emakis.map((e) => [e.titleen, e]));
    const list = (config.slugs || []).map((slug) => map.get(slug)).filter(Boolean);
    return list.length > 0 ? list : emakis.slice(0, 3);
  }, [emakis, config]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [loadDeferredImages, setLoadDeferredImages] = useState(false);
  const trackRef = useRef(null);
  const distanceRef = useRef(0);
  const scrollIdentityRef = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [locale]);

  // 初期表示（2〜3枚）だけ即読み込み、残りはアイドル/load後に遅延付与
  useEffect(() => {
    let cancelled = false;
    let idleId = 0;
    let timeoutId = 0;
    const enable = () => {
      if (cancelled) return;
      setLoadDeferredImages(true);
    };
    const schedule = () => {
      if (cancelled || typeof window === "undefined") return;
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(enable, { timeout: 1800 });
      } else {
        timeoutId = window.setTimeout(enable, 900);
      }
    };
    if (typeof window !== "undefined") {
      if (typeof document !== "undefined" && document.readyState === "complete") {
        schedule();
      } else {
        window.addEventListener("load", schedule, { once: true });
        if (typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(enable, { timeout: 1800 });
        } else {
          timeoutId = window.setTimeout(enable, 900);
        }
      }
    }
    return () => {
      cancelled = true;
      if (typeof window !== "undefined") {
        window.removeEventListener("load", schedule);
        if (idleId && typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(idleId);
        }
      }
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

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
    // 巻頭（元配列の先頭）から最大6枚。モバイルは先頭4枚に制限
    const capped = rawList.slice(0, isMobile ? 4 : MAX_HERO_SCENES);
    const baseUrls = capped.map((src) => resolveSceneImageUrl(src, isMobile)).filter(Boolean);
    // RTL は右端が巻頭。DOM は左→右なので反転して配置する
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
    if (!el || !strip || stripUrls.length === 0) return undefined;

    let rafId = 0;
    let cancelled = false;
    let paused = typeof document !== "undefined" && document.hidden;
    let lastTime = performance.now();
    let loopWidth = 0;
    let viewportWidth = 0;

    // RTL: 初期表示で巻頭（右端）が見えるよう、ビューポート幅ぶん位相を進める
    const computeTranslateX = (distance) => {
      if (isLtr) return -distance;
      if (loopWidth <= 0) return 0;
      const phase = viewportWidth % loopWidth;
      return -loopWidth + ((distance + phase) % loopWidth);
    };

    const applyTransform = () => {
      el.style.transform = `translate3d(${computeTranslateX(distanceRef.current)}px, 0, 0)`;
    };

    const measure = () => {
      viewportWidth = el.parentElement?.clientWidth || el.clientWidth || 0;
      const w = strip.getBoundingClientRect().width;
      if (w <= 0) return;
      if (loopWidth > 0 && w !== loopWidth) {
        distanceRef.current %= w;
        heroScrollProgressMap.set(identity, distanceRef.current);
      }
      loopWidth = w;
    };

    const stopRaf = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now) => {
      if (cancelled || paused) {
        rafId = 0;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (loopWidth > 0) {
        distanceRef.current = (distanceRef.current + SCROLL_SPEED_PX_PER_SEC * dt) % loopWidth;
        heroScrollProgressMap.set(identity, distanceRef.current);
        // RTL: 左(-loopWidth)→右(0) / LTR: 右(0)→左(-loopWidth)
        applyTransform();
      }
      rafId = requestAnimationFrame(tick);
    };

    const startRaf = () => {
      if (cancelled || paused || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (paused) {
        stopRaf();
      } else {
        startRaf();
      }
    };

    // ページ遷移開始時に即停止し、遷移処理・メインスレッドの競合を防ぐ
    const onRouteChangeStart = () => {
      paused = true;
      stopRaf();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    routerEvents.on("routeChangeStart", onRouteChangeStart);

    const waitForImg = (img) =>
      typeof img.decode === "function"
        ? img.decode().catch(() => {})
        : img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
            });

    // モバイルは先頭優先画像のみ待ってアニメ開始（全シーン×複製の完了待ちをしない）
    const priorityImgs = Array.from(
      el.querySelectorAll('img[data-hero-priority="high"]')
    );
    const waitImgs =
      priorityImgs.length > 0
        ? priorityImgs
        : Array.from(el.querySelectorAll("img")).slice(0, 2);

    Promise.all(waitImgs.map(waitForImg)).then(() => {
      if (cancelled) return;
      measure();
      applyTransform();
      startRaf();
    });

    const ro = new ResizeObserver(() => {
      measure();
      applyTransform();
    });
    ro.observe(strip);

    return () => {
      cancelled = true;
      paused = true;
      heroScrollProgressMap.set(identity, distanceRef.current);
      stopRaf();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      routerEvents.off("routeChangeStart", onRouteChangeStart);
    };
  }, [stripUrls, activeWork?.titleen, isLtr, routerEvents]);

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
    <section className="relative w-full min-h-[clamp(410px,56vh,470px)] max-[768px]:min-h-[260px] flex flex-col justify-between overflow-hidden bg-[#181614] text-white">
      {stripUrls.length > 0 && (
        <div
          className="absolute inset-0 overflow-hidden flex items-center opacity-[0.94] pointer-events-none"
          aria-hidden="true"
        >
          <div
            ref={trackRef}
            className="flex h-full w-max will-change-transform"
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="flex h-full shrink-0 w-max">
                {stripUrls.map((url, imgIdx) => {
                  const priorityCount = isMobile ? 2 : 3;
                  // LTR は先頭、RTL は巻頭（右端＝末尾）の画像を優先読み込み
                  const isPriority =
                    dupIdx === 0 &&
                    (isLtr
                      ? imgIdx < priorityCount
                      : imgIdx >= stripUrls.length - priorityCount);
                  const shouldLoadSrc = isPriority || loadDeferredImages;
                  return (
                    <img
                      key={`${dupIdx}-${imgIdx}`}
                      src={shouldLoadSrc ? url : HERO_IMAGE_PLACEHOLDER}
                      alt=""
                      className="h-full w-auto max-w-none object-cover block shrink-0"
                      loading={isPriority ? "eager" : "lazy"}
                      decoding={isPriority ? "sync" : "async"}
                      {...(isPriority
                        ? { fetchpriority: "high", "data-hero-priority": "high" }
                        : { fetchpriority: "low" })}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="absolute inset-0 z-[1] [background:linear-gradient(90deg,rgba(16,14,12,0.82)_0%,rgba(16,14,12,0.56)_44%,rgba(16,14,12,0.22)_72%,rgba(16,14,12,0.12)_100%)] max-[768px]:[background:linear-gradient(180deg,rgba(16,14,12,0.84)_0%,rgba(16,14,12,0.6)_58%,rgba(16,14,12,0.25)_100%)]" />

      {activeStats && (activeStats.rank || activeStats.views != null) && (
        <div
          className="absolute top-[1.15rem] right-6 z-[3] inline-flex items-center gap-[0.55rem] px-[0.85rem] py-[0.36rem] rounded-[var(--radius-badge,4px)] [background:rgba(18,16,14,0.62)] backdrop-blur-[8px] border border-[rgba(255,255,255,0.22)] text-white text-[0.78rem] font-bold shadow-[0_4px_14px_rgba(0,0,0,0.28)] pointer-events-none max-[768px]:top-[0.65rem] max-[768px]:right-3 max-[768px]:px-[0.55rem] max-[768px]:py-[0.24rem] max-[768px]:text-[0.68rem] max-[768px]:gap-[0.4rem] max-[640px]:top-[0.75rem] max-[640px]:right-[0.85rem] max-[640px]:px-[0.65rem] max-[640px]:py-[0.28rem] max-[640px]:text-[0.72rem]"
          aria-label="Popularity stats"
        >
          {activeStats.rank ? (
            <span className="text-[#ffd166] inline-flex items-center gap-[0.25rem]">🏆 #{activeStats.rank}</span>
          ) : null}
          {activeStats.rank && activeStats.views != null ? (
            <span className="w-px h-3 bg-[rgba(255,255,255,0.28)]" />
          ) : null}
          {activeStats.views != null ? (
            <span className="text-[rgba(255,255,255,0.92)] [font-variant-numeric:tabular-nums]">
              👁 {Number(activeStats.views).toLocaleString()}
            </span>
          ) : null}
        </div>
      )}

      <div className="relative z-[2] w-full max-w-[1280px] mx-auto px-8 pt-9 pb-[1.15rem] flex-1 flex items-center max-[768px]:px-4 max-[768px]:pt-[2.35rem] max-[768px]:pb-[0.55rem] max-[768px]:items-start">
        <div className="max-w-[820px] max-[768px]:max-w-full max-[768px]:w-full">
          <h1 className="[font-family:var(--ff-serif,inherit)] text-[clamp(1.65rem,3vw,2.4rem)] max-[768px]:text-[1.28rem] whitespace-nowrap max-[768px]:whitespace-normal max-[640px]:whitespace-normal max-[768px]:line-clamp-2 max-[768px]:overflow-hidden font-extrabold leading-[1.28] max-[768px]:leading-[1.3] tracking-[0.02em] mb-4 max-[768px]:mb-[0.55rem] text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.55)]">
            {config.title || t("home.hero.title")}
          </h1>
          <p className="[font-family:var(--ff-sans,inherit)] text-[0.98rem] leading-[1.82] text-[rgba(255,255,255,0.92)] mb-4 whitespace-pre-line [text-shadow:0_1px_8px_rgba(0,0,0,0.45)] max-[768px]:hidden">
            {config.desc || t("home.hero.desc")}
          </p>

          {activeWork && (
            <div className="flex flex-wrap items-center gap-2 mb-4 max-[768px]:flex-nowrap max-[768px]:gap-[0.35rem] max-[768px]:mb-[0.7rem] max-[768px]:min-w-0">
              {workType ? (
                <span className="text-[0.74rem] font-semibold px-[0.65rem] py-[0.2rem] rounded-[var(--radius-badge,4px)] [background:rgba(255,255,255,0.18)] border border-[rgba(255,255,255,0.25)] text-white backdrop-blur-[4px] max-[768px]:hidden">
                  {workType}
                </span>
              ) : null}
              {workEra ? (
                <span className="text-[0.74rem] font-semibold px-[0.65rem] py-[0.2rem] rounded-[var(--radius-badge,4px)] [background:rgba(255,255,255,0.18)] border border-[rgba(255,255,255,0.25)] text-white backdrop-blur-[4px] max-[768px]:hidden">
                  {workEra}
                </span>
              ) : null}
              <span className="[font-family:var(--ff-serif,inherit)] text-base font-bold text-[#ffe8d6] [text-shadow:0_1px_6px_rgba(0,0,0,0.5)] max-[768px]:text-[0.9rem] max-[768px]:overflow-hidden max-[768px]:text-ellipsis max-[768px]:whitespace-nowrap max-[768px]:min-w-0 max-[768px]:flex-1">
                {workTitle}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-[0.8rem] max-[768px]:grid max-[768px]:grid-cols-2 max-[768px]:gap-2">
            {activeWork && (
              <Link href={`/${activeWork.titleen}`}>
                <a className="inline-flex items-center justify-center px-[1.6rem] py-[0.82rem] rounded-[var(--radius-control,6px)] bg-[color:var(--clr-accent,#c84b31)] text-white font-bold text-[0.94rem] no-underline shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-[transform,filter] duration-150 ease-[ease] hover:-translate-y-px hover:brightness-[1.08] max-[768px]:w-full max-[768px]:box-border max-[768px]:min-w-0 max-[768px]:px-[0.55rem] max-[768px]:py-[0.62rem] max-[768px]:text-[0.82rem] max-[768px]:whitespace-nowrap max-[768px]:overflow-hidden max-[768px]:text-ellipsis">
                  {resolveHeroPrimaryCta(config, activeWork)} →
                </a>
              </Link>
            )}
            <Link href="/emaki-hub">
              <a className="inline-flex items-center justify-center px-[1.35rem] py-[0.82rem] rounded-[var(--radius-control,6px)] [background:rgba(255,255,255,0.14)] text-white border border-[rgba(255,255,255,0.36)] backdrop-blur-[6px] font-semibold text-[0.92rem] no-underline transition-[background] duration-150 ease-[ease] hover:bg-[rgba(255,255,255,0.24)] max-[768px]:w-full max-[768px]:box-border max-[768px]:min-w-0 max-[768px]:px-[0.55rem] max-[768px]:py-[0.62rem] max-[768px]:text-[0.82rem] max-[768px]:whitespace-nowrap max-[768px]:overflow-hidden max-[768px]:text-ellipsis">
                {config.ctaSecondary}
              </a>
            </Link>
          </div>
        </div>
      </div>

      <div className="relative z-[2] w-full max-w-[1280px] mx-auto px-6 pb-[0.9rem] flex flex-col items-center gap-[0.55rem] max-[768px]:px-4 max-[768px]:pb-[0.45rem] max-[768px]:gap-[0.3rem]">
        {featuredWorks.length > 1 && (
          <div
            className="inline-flex items-center gap-2 px-[0.65rem] py-[0.35rem] rounded-[var(--radius-control,6px)] [background:rgba(18,16,14,0.45)] backdrop-blur-[6px] border border-[rgba(255,255,255,0.16)] max-[768px]:px-2 max-[768px]:py-[0.28rem] max-[768px]:gap-[0.4rem]"
            role="tablist"
          >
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
                  className={`h-2 p-0 rounded-[2px] border-none cursor-pointer transition-[width,background-color] duration-200 ease-[ease] ${
                    isActive
                      ? "w-6 bg-white"
                      : "w-2 bg-[rgba(255,255,255,0.45)] hover:bg-[rgba(255,255,255,0.8)]"
                  }`}
                />
              );
            })}
          </div>
        )}
        <div
          className="inline-flex items-center gap-[0.35rem] text-[0.7rem] font-semibold tracking-[0.1em] text-[rgba(255,255,255,0.85)] [text-shadow:0_1px_6px_rgba(0,0,0,0.6)] pointer-events-none max-[768px]:hidden"
          aria-hidden="true"
        >
          <span>SCROLL</span>
          <span className="inline-block animate-[heroScrollArrowBounce_1.8s_ease-in-out_infinite]">↓</span>
        </div>
      </div>
    </section>
  );
}
