import { AppContext } from "@/context/AppContext";
import {
  trackImageFallback,
  trackImageLoaded,
  trackImageLoadRecovered,
  trackImageLoadSlow,
} from "@/libs/api/measurementUtils";
import {
  getManualLookahead,
  isEagerLoad,
} from "@/libs/viewer/imageEagerPolicy";
import {
  IMAGE_LOAD_DEBUG,
  logImageLoadEnd,
  logImageLoadQueue,
  logImageLoadStart,
} from "@/libs/viewer/imageLoadDebug";
import {
  getAdaptiveTimeout,
  recordLoadTime,
} from "@/libs/viewer/imageLoadTimeout";
import {
  isHydratedImageKey,
  registerHydratedImageKey,
} from "@/libs/viewer/imageHydration";
import {
  buildCloudflareImageUrl,
  DISPLAY_WIDTH_DESKTOP,
  DISPLAY_WIDTH_MOBILE_RETINA,
  isCdnImageConfig,
  R2_UPLOAD_BASE,
} from "@/utils/cloudflareImageUrl";
import styles from "@/components/emaki/viewer/lazyImageStyles";
import Image from "next/image";
import { useContext, useEffect, useMemo, useRef, useState } from "react";

// =============================================================================
// デバッグスイッチ
// 検証完了後は false にすることで、すべてのコンソール出力を一括で停止できます。
// （本コンポーネント固有ログ用。集約ログは imageLoadDebug.js の IMAGE_LOAD_DEBUG）
// =============================================================================
const DEBUG_IMAGE_LOAD = false;

function logDebug(tag, ...args) {
  if (!DEBUG_IMAGE_LOAD) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const PAPER_COLOR_BLUR_DATA_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect fill='%23f5f0e6' width='1' height='1'/%3E%3C/svg%3E";

const LazyImage = ({
  src,
  alt,
  width,
  height,
  config,
  uniqueIndex,
  navIndex,
  sceneIndex,
  isPlayMode,
  emakiId,
  isByobu,
}) => {
  const { toggleFullscreen } = useContext(AppContext);
  const prefetchIndex = sceneIndex ?? navIndex;

  // ---------------------------------------------------------------------------
  // [フロー 1] マウント・ハイドレーション済み判定
  // emakiId がある場合は emakiId:uniqueIndex。欠落時は src でキー化する。
  // ---------------------------------------------------------------------------
  const hydrateKey =
    emakiId != null && uniqueIndex != null
      ? `${emakiId}:${uniqueIndex}`
      : src?.src || null;
  const alreadyHydrated = isHydratedImageKey(hydrateKey);

  // ---------------------------------------------------------------------------
  // 1. 状態管理（State）
  // ---------------------------------------------------------------------------
  const [isSkeletonVisible, setSkeletonVisible] = useState(!alreadyHydrated);
  const [isImageLoaded, setImageLoaded] = useState(alreadyHydrated);
  const [retryCount, setRetryCount] = useState(0);
  const [isPortrait, setIsPortrait] = useState(null);
  const [devicePixelRatio, setDevicePixelRatio] = useState(1);

  // ---------------------------------------------------------------------------
  // 2. 参照管理（Refs）- 再レンダリングをトリガーしない値の保持
  // ---------------------------------------------------------------------------
  const containerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const isPageUnloadingRef = useRef(false);
  /** 画面内（読み込み対象）かどうか。画面外スクロール後の (cancelled) を無視する */
  const shouldHydrateRef = useRef(true);
  const isImageLoadedRef = useRef(alreadyHydrated);
  const loadStartTimeRef = useRef(null);
  const hasTrackedRef = useRef(false);
  const hasTrackedLoadedRef = useRef(false);
  const emittedFallbackReasonRef = useRef(null);
  const loadStartLoggedRef = useRef(false);

  const imageUrl = src?.src ?? null;
  const manualLookahead = getManualLookahead(emakiId);

  useEffect(() => {
    isImageLoadedRef.current = isImageLoaded;
  }, [isImageLoaded]);

  useEffect(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setRetryCount(0);
    hasTrackedLoadedRef.current = false;
    emittedFallbackReasonRef.current = null;
  }, [imageUrl, uniqueIndex]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const markUnloading = () => {
      isPageUnloadingRef.current = true;
    };
    window.addEventListener("beforeunload", markUnloading);
    window.addEventListener("pagehide", markUnloading);
    return () => {
      window.removeEventListener("beforeunload", markUnloading);
      window.removeEventListener("pagehide", markUnloading);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(orientation: portrait)");
    const syncOrientation = () => setIsPortrait(Boolean(mq.matches));
    const syncDpr = () =>
      setDevicePixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    syncOrientation();
    syncDpr();
    if (mq.addEventListener) {
      mq.addEventListener("change", syncOrientation);
    } else {
      mq.addListener(syncOrientation);
    }
    window.addEventListener("resize", syncDpr);
    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener("change", syncOrientation);
      } else {
        mq.removeListener(syncOrientation);
      }
      window.removeEventListener("resize", syncDpr);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // [計算関数] 計測起点の一本化（二重呼び出しは loadStartLoggedRef で防止）
  // ---------------------------------------------------------------------------
  const resetLoadStartTime = () => {
    loadStartTimeRef.current = Date.now();
  };

  const markLoadStart = () => {
    if (loadStartLoggedRef.current) return;
    loadStartLoggedRef.current = true;
    resetLoadStartTime();
    if (emakiId) {
      logImageLoadStart(emakiId, uniqueIndex, imageUrl, hydrateKey);
    }
    logDebug("LazyImage:LoadStart", {
      uniqueIndex,
      emakiId: emakiId ?? null,
      hydrateKey,
    });
  };

  const evaluateIsEager = () =>
    isEagerLoad(
      uniqueIndex,
      prefetchIndex,
      isPlayMode,
      toggleFullscreen,
      manualLookahead
    );

  // ---------------------------------------------------------------------------
  // [フロー 2] 先読み（isEagerLoad）成立時の計測開始トリガー
  // eager / priority 時は実ネットワーク開始に合わせて計測起点を置き、IO 待ちを loadTime に含めない。
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!isSkeletonVisible) return;
    if (!evaluateIsEager()) return;
    markLoadStart();
  }, [
    uniqueIndex,
    prefetchIndex,
    isPlayMode,
    toggleFullscreen,
    manualLookahead,
    isSkeletonVisible,
  ]);

  useEffect(() => {
    if (!IMAGE_LOAD_DEBUG || !emakiId) return;
    if (evaluateIsEager() && isSkeletonVisible) {
      logImageLoadQueue();
    }
  }, [
    emakiId,
    uniqueIndex,
    prefetchIndex,
    isPlayMode,
    toggleFullscreen,
    manualLookahead,
    isSkeletonVisible,
  ]);

  // ---------------------------------------------------------------------------
  // [フロー 3] IntersectionObserver 進入とフォールバックタイマー制御
  // IO 進入時に未完了なら markLoadStart（eager 未計測の lazy 経路）。完了済みはスキップ。
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!isSkeletonVisible) return;
    const el = containerRef.current;
    if (!el) return;

    const timeoutType =
      uniqueIndex === 0
        ? "priority"
        : toggleFullscreen
        ? "fullscreen"
        : "universal";
    const fallbackReason = `${timeoutType}_timeout`;

    let fallbackTimer = null;

    const clearFallbackTimer = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const startFallbackTimer = () => {
      if (isImageLoadedRef.current || hasTrackedRef.current) return;
      clearFallbackTimer();
      markLoadStart();
      const timeout = getAdaptiveTimeout(timeoutType, emakiId);
      fallbackTimer = setTimeout(() => {
        fallbackTimer = null;
        if (!hasTrackedRef.current && emakiId) {
          trackImageFallback(emakiId, uniqueIndex, fallbackReason);
          emittedFallbackReasonRef.current = fallbackReason;
          hasTrackedRef.current = true;
        }
        if (emakiId) {
          const start = loadStartTimeRef.current ?? Date.now();
          const loadTimeMs = Math.max(0, Date.now() - start);
          logImageLoadEnd({
            emakiId,
            imageIndex: uniqueIndex,
            url: imageUrl,
            loadTimeMs,
            status: "fallback",
            fallbackReason,
            queueKey: hydrateKey,
            releaseInFlight: false,
          });
        }
      }, timeout);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          shouldHydrateRef.current = true;
          startFallbackTimer();
        } else {
          // 画面外: ブラウザが (cancelled) しても load_error にしない
          shouldHydrateRef.current = false;
          clearFallbackTimer();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      clearFallbackTimer();
    };
  }, [isSkeletonVisible, uniqueIndex, toggleFullscreen, emakiId]);

  // ---------------------------------------------------------------------------
  // [計算関数] Cloudflare 表示幅と sizes
  // 縦画面・非フルスクリーンでも 800 固定せず、CSS 表示幅 × DPR で 1200/1600 を許可
  // ---------------------------------------------------------------------------
  const useCdnLoader = isCdnImageConfig(config);
  const forceMobileBucket = !toggleFullscreen && isPortrait;
  const cdnRequestWidth = (() => {
    if (typeof window === "undefined" || !width || !height) {
      return forceMobileBucket ? DISPLAY_WIDTH_MOBILE_RETINA : DISPLAY_WIDTH_DESKTOP;
    }
    // 縦画面の画像高 ≈ 45vh（buildSceneShellStyle / --vh-45 と整合）。
    // 横画面・デスクトップも 1600 固定にせず、アスペクト比・表示高・DPR(≤2) から必要幅を算出する。
    const heightRatio = forceMobileBucket ? 0.45 : toggleFullscreen ? 1 : 0.75;
    const cssHeight = window.innerHeight * heightRatio;
    const cssWidth = (width / height) * cssHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // 原寸（srcWidth）を上限にして過剰なアップスケール要求を防ぐ
    return Math.min(width, Math.ceil(cssWidth * dpr));
  })();

  // 1回目は CF Transform（display）、リトライ時はオリジナル R2 URL（full）へフォールバック
  const cdnImageSrc = useMemo(() => {
    if (isPortrait == null) return null;
    if (!useCdnLoader || !src?.src) return null;
    if (retryCount === 0) {
      return buildCloudflareImageUrl(src.src, [], {
        purpose: "display",
        requestWidth: cdnRequestWidth,
        forceMobileBucket,
        delivery: src?.delivery,
        r2Key: src?.r2Key,
      });
    }
    let url = buildCloudflareImageUrl(src.src, [], {
      purpose: "full",
      delivery: src?.delivery,
      r2Key: src?.r2Key,
    });
    // R2 以外（ローカル配信・外部 URL 等）は従来どおり ?retry= を付与
    const isR2Original =
      typeof url === "string" &&
      url.startsWith(R2_UPLOAD_BASE) &&
      !url.includes("/cdn-cgi/image/");
    if (!isR2Original) {
      url += url.includes("?") ? `&retry=${retryCount}` : `?retry=${retryCount}`;
    }
    return url;
  }, [
    isPortrait,
    useCdnLoader,
    src?.src,
    src?.delivery,
    src?.r2Key,
    cdnRequestWidth,
    forceMobileBucket,
    retryCount,
  ]);

  const ratioStr = (width / height).toFixed(4);
  const portraitSizes = isByobu
    ? `max(calc(${ratioStr} * 45vh), 320px)`
    : `calc(${ratioStr} * 45vh)`;
  const landscapeSizes = isByobu
    ? `max(calc(${ratioStr} * 75vh), 480px)`
    : `calc(${ratioStr} * 75vh)`;
  // 縦画面でも実表示幅（ratio × vh）を sizes に渡し、800px 頭打ちでボケないようにする
  const imageSizes = toggleFullscreen
    ? isByobu
      ? `calc(${ratioStr} * 100vh)`
      : `(orientation: portrait) ${portraitSizes}, ${landscapeSizes}`
    : `(orientation: portrait) ${portraitSizes}, ${landscapeSizes}`;

  const isEager = evaluateIsEager();

  const imageSrc =
    !useCdnLoader && retryCount > 0 && src?.src
      ? `${src.src}${src.src.includes("?") ? "&" : "?"}retry=${retryCount}`
      : src?.src;
  const isPriorityImage = uniqueIndex === 0;

  return (
    <div
      className={styles.wrapper}
      style={{
        width: "100%",
        height: "100%",
        maxWidth: "100%",
        minWidth: 0,
      }}
      ref={containerRef}
    >
      {isSkeletonVisible && !isImageLoaded && (
        <div
          className={styles.skeleton}
          style={{
            aspectRatio: `${width} / ${height}`,
          }}
        />
      )}
      {isPortrait != null && (
      <Image
        key={`${hydrateKey ?? imageUrl}:${retryCount}`}
        src={useCdnLoader ? cdnImageSrc : imageSrc}
        width={width}
        height={height}
        alt={alt}
        priority={isPriorityImage}
        fetchpriority={
          isPriorityImage ? "high" : isEager ? "auto" : "low"
        }
        loading={isEager ? "eager" : "lazy"}
        lazyBoundary={isPlayMode ? "2400px" : "1600px"}
        layout="responsive"
        sizes={imageSizes}
        quality={toggleFullscreen ? 92 : 85}
        unoptimized={useCdnLoader}
        placeholder={alreadyHydrated ? "empty" : "blur"}
        blurDataURL={alreadyHydrated ? undefined : PAPER_COLOR_BLUR_DATA_URL}
        onLoadStart={() => {
          resetLoadStartTime();
          logDebug("ImageLoad:NativeStart", { uniqueIndex });
        }}
        onLoadingComplete={() => {
          // -------------------------------------------------------------------
          // [フロー 4] 画像ロード完了（onLoadingComplete）— 計測・GA4（emakiId ありのみ）
          // -------------------------------------------------------------------
          const start = loadStartTimeRef.current ?? Date.now();
          const loadTimeMs = Math.max(0, Date.now() - start);
          if (hydrateKey) registerHydratedImageKey(hydrateKey);
          if (emakiId) recordLoadTime(loadTimeMs);
          const pendingRecovery = emittedFallbackReasonRef.current;
          if (pendingRecovery && emakiId) {
            trackImageLoadRecovered(emakiId, pendingRecovery);
            emittedFallbackReasonRef.current = null;
          }
          if (!hasTrackedLoadedRef.current && emakiId && !pendingRecovery) {
            trackImageLoaded(emakiId, uniqueIndex, loadTimeMs, "normal");
            const thresholdType = toggleFullscreen ? "fullscreen" : "universal";
            const threshold = getAdaptiveTimeout(thresholdType, emakiId);
            trackImageLoadSlow(
              emakiId,
              uniqueIndex,
              loadTimeMs,
              threshold,
              toggleFullscreen,
              isEager ? "eager" : "lazy"
            );
            hasTrackedLoadedRef.current = true;
          }
          if (emakiId) {
            const thresholdType =
              uniqueIndex === 0
                ? "priority"
                : toggleFullscreen
                ? "fullscreen"
                : "universal";
            const threshold = getAdaptiveTimeout(thresholdType, emakiId);
            const debugStatus =
              loadTimeMs >= threshold * 0.7 ? "slow" : "success";
            logImageLoadEnd({
              emakiId,
              imageIndex: uniqueIndex,
              url: imageUrl,
              loadTimeMs,
              status: debugStatus,
              queueKey: hydrateKey,
            });
          }
          setImageLoaded(true);
          setSkeletonVisible(false);
        }}
        onError={(e) => {
          // -------------------------------------------------------------------
          // [フロー 4] onError — 1回目 CF Transform → 失敗時はオリジナル R2 へフォールバック。
          // キャンセル（アンマウント / ページ遷移 / 画面外）以外で失敗した場合のみ load_error を計測。
          // -------------------------------------------------------------------
          if (!isMountedRef.current || isPageUnloadingRef.current) return;
          if (
            typeof document !== "undefined" &&
            document.visibilityState === "hidden"
          ) {
            return;
          }
          if (!shouldHydrateRef.current) return;
          const targetSrc =
            e?.currentTarget?.currentSrc || e?.currentTarget?.src || "";
          if (
            !targetSrc ||
            targetSrc.startsWith("data:") ||
            targetSrc === PAPER_COLOR_BLUR_DATA_URL
          ) {
            return;
          }
          if (retryCount < 1) {
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
            emittedFallbackReasonRef.current = "load_error";
            resetLoadStartTime();
            retryTimerRef.current = setTimeout(() => {
              retryTimerRef.current = null;
              if (!isMountedRef.current || isPageUnloadingRef.current) return;
              if (!shouldHydrateRef.current) return;
              setRetryCount((prev) => prev + 1);
            }, 500);
            return;
          }
          if (!hasTrackedRef.current && emakiId) {
            trackImageFallback(emakiId, uniqueIndex, "load_error");
            hasTrackedRef.current = true;
          }
          if (emakiId) {
            const start = loadStartTimeRef.current ?? Date.now();
            const loadTimeMs = Math.max(0, Date.now() - start);
            logImageLoadEnd({
              emakiId,
              imageIndex: uniqueIndex,
              url: imageUrl,
              loadTimeMs,
              status: "fallback",
              fallbackReason: "load_error",
              queueKey: hydrateKey,
            });
          }
        }}
        className={styles.imageReady}
      />
      )}
    </div>
  );
};

export default LazyImage;
