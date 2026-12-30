/**
 * App shell: AppContext provider, global viewer state, GA, modals.
 *
 * Key exports: AppContext, default MyApp (withTranslation).
 * State: navIndex, fullscreen, sidebar, search/help modals, ranking fetch.
 * Related: EmakiConteiner.js (consumer), measurementUtils.js (events).
 * Edit targeted blocks only — do not split this file without a plan.
 */

import {
  resetScrollPositionStore,
  beginScrollRestore,
  scrollPositionStore,
} from "@/hooks/emaki/scrollPositionStore";
import * as gtag from "@/libs/api/gtag";
import { initEngagementTracking } from "@/libs/api/measurementUtils";
import { isWithdrawnScroll } from "@/libs/constants/withdrawnScrolls";
import useEmakiFullscreen from "@/hooks/useEmakiFullscreen";
import { useDevToolsVisible } from "@/hooks/dev/useDevToolsVisible";
import { querySceneSection } from "@/utils/emakiSceneDom";
import { ChakraProvider, extendTheme } from "@chakra-ui/react";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import Head from "next/head";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import Script from "next/script";
import { AppContext } from "@/context/AppContext";
import { useCallback, useEffect, useRef, useState } from "react";
import "../styles/globals.css";
import { appWithTranslation } from "next-i18next";

config.autoAddCss = false;

const ModalSearch = dynamic(
  () => import("@/components/search/ModalSearch"),
  { ssr: false }
);

// Chakra theme はモジュールスコープ（毎レンダー extendTheme しない）
const theme = extendTheme({
  styles: {
    global: {
      "*, *::before, *::after": {
        boxSizing: "border-box",
        margin: 0,
        padding: 0,
        fontFamily: "inherit",
      },
      body: {
        margin: 0,
      },
      img: {
        maxWidth: "none",
        height: "auto",
      },
    },
  },
});

export { AppContext };

function MyApp({ Component, pageProps, router }) {

  // ページ遷移を認識させるコード
  // https://zenn.dev/rh820/articles/8af90011c573fe
  const gRouter = useRouter();

  useEffect(() => {
    const handleRouteChange = (url) => {
      gtag.pageView(url);
    };

    gRouter.events.on("routeChangeComplete", handleRouteChange);
    return () => {
      gRouter.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [gRouter.events]);

  // セッション鑑賞サマリー: beforeunload/visibilitychange リスナー登録
  useEffect(() => {
    initEngagementTracking();
  }, []);

  const [chapterToggle, setChapterToggle] = useState(false);
  const [oepnSidebar, setOepnSidebar] = useState(false);
  const [query, setQuery] = useState("");
  // 未使用レガシー state（コンテキスト互換のため空配列で維持）
  const [fliterdEmakis, setfliterdEmakis] = useState([]);

  const [stickyClass, setStickyClass] = useState("");
  const [isSidebarOpen, setisSidebarOpen] = useState(false);
  // 絵巻ハイパーリンク: スクロール検出による navIndex 更新時は scrollDialog を抑制
  const isScrollDetectedUpdateRef = useRef(false);
  const [toggleBtn, setToggleBtn] = useState(true);
  const [hash, setHash] = useState(0);
  const [navIndex, setnavIndex] = useState(0);
  const [orientation, setOrientation] = useState("");

  // フルスクリーン制御（入/切・Fキー・ブラウザ主導の状態同期・遷移時解除）
  const {
    toggleFullscreen,
    setToggleFullscreen,
    handleFullScreen,
    isFullscreenTransitioningRef,
    exitFullscreenForNavigation,
  } = useEmakiFullscreen(navIndex);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [showData, setShowdData] = useState([]);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [rankingData, setRankingData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [windowHeight, setWindowHeight] = useState(0);
  const { devToolsVisible } = useDevToolsVisible();

  async function fetchData() {
    setLoading(true);
    try {
      const res = await fetch(`/api/fetchData`);
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();

      // /ja/xxx と /xxx のPVを同一スラグとして合算
      const pvMap = {};
      data.forEach((item) => {
        // ロケールプレフィックス(/ja/)を除去し、先頭の/を除去してスラグを取得
        const pathName = item.pagePath
          .replace(/^\/(ja\/)?/, "")
          .replace(/\/$/, "");
        if (!pathName || isWithdrawnScroll(pathName)) return; // "/" や "/ja" は除外
        const pv = Number(item.uniquePageviews) || 0;
        pvMap[pathName] = (pvMap[pathName] || 0) + pv;
      });

      const encodeURL = Object.entries(pvMap)
        .map(([pathName, pageView]) => ({ pathName, pageView }))
        .sort((a, b) => b.pageView - a.pageView);

      // metadata JSON はランキング構築時だけ遅延ロード（_app 初回バンドルから外す）
      const { buildRankingData } = await import("@/utils/buildRankingData");
      const { default: emakisMetadata } = await import("@/data/scroll-metadata");
      setRankingData(buildRankingData(encodeURL, emakisMetadata.length));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const openSidebar = () => {
    setisSidebarOpen(true);
    document.querySelector("html").classList.add("open");
  };
  const closeSidebar = () => {
    setisSidebarOpen(false);
    document.querySelector("html").classList.remove("open");
  };

  const openSearchModalOpen = () => {
    setIsSearchModalOpen(true);
    const clientWidth = document.body.clientWidth;
    document.querySelector("html").classList.add("open");
    const noScrollBarWidth = document.body.clientWidth;
    const diff = noScrollBarWidth - clientWidth;
    if (diff > 0) {
      document.body.style["padding-right"] = diff + "px";
    }
  };

  const closeSearchModal = () => {
    document.querySelector("html").classList.remove("open");
    setIsSearchModalOpen(false);
  };

  const openHelpModal = () => {
    setIsHelpModalOpen(true);
  };

  const closeHelpModal = () => {
    setIsHelpModalOpen(false);
  };

  useEffect(() => {
    const pathFromRouteUrl = (routeUrl) => {
      if (!routeUrl) return "";
      return String(routeUrl).split("?")[0].split("#")[0];
    };

    const resetViewerStateOnNavigate = (url, { shallow } = {}) => {
      setIsHelpModalOpen(false);

      const isSamePageShallow =
        shallow === true ||
        (typeof window !== "undefined" &&
          pathFromRouteUrl(url) === window.location.pathname);

      if (isSamePageShallow) {
        return;
      }

      // 別絵巻遷移前に navIndex / 横スクロール保存状態をリセット
      // （フルスクリーン復元 effect より先にクリアして競合を防ぐ）
      setnavIndex(0);
      resetScrollPositionStore();

      // フルスクリーン解除（useEmakiFullscreen が担当）
      exitFullscreenForNavigation(url, { shallow });
    };

    gRouter.events.on("routeChangeStart", resetViewerStateOnNavigate);
    return () => {
      gRouter.events.off("routeChangeStart", resetViewerStateOnNavigate);
    };
  }, [gRouter.events, setnavIndex, exitFullscreenForNavigation]);

  const handleChapterToggle = () => {
    setChapterToggle(!chapterToggle);
  };

  // スクロール実行を統合した handleToId
  // realign: 共有 hash 入場のみ。ResizeObserver の apply("auto") は smooth を潰すため段クリック等では使わない
  const handleToIdRef = useRef(null);
  const handleToId = useCallback((id, { realign = false, offsetPercent = 0, behavior, edgeAlign = false, isLtr = false } = {}) => {
    // 目次・ハブ・絵引ジャンプ: 連番拘束を一時解除し着地先を正本にする
    scrollPositionStore.isProgrammaticScroll = true;
    setnavIndex(id);
    window.setTimeout(() => {
      scrollPositionStore.isProgrammaticScroll = false;
    }, 1000);

    // 絵引シート等の同時 mount は smooth をキャンセルしやすい → 明示 auto を優先
    const initialBehavior = behavior === "auto" ? "auto" : "smooth";

    if (isFullscreenTransitioningRef.current) {
      // 全画面遷移中は握り潰さず、遷移完了を待って保留ジャンプする
      // （即 return すると着地しないまま navIndex だけ進み、解説バーと段がズレる）
      let tries = 0;
      const runDeferred = () => {
        if (isFullscreenTransitioningRef.current) {
          if (tries < 6) {
            tries += 1;
            window.setTimeout(runDeferred, 200);
          }
          return;
        }
        handleToIdRef.current(id, { realign, offsetPercent, behavior, edgeAlign, isLtr });
      };
      window.setTimeout(runDeferred, 500);
      return;
    }

    let ro = null;
    const pinWindowTop = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    const apply = (scrollBehavior = "auto") => {
      if (isFullscreenTransitioningRef.current) return false;
      const targetSection = querySceneSection(id);
      if (!targetSection) return false;
      const scrollContainer = targetSection.closest("article");
      if (!scrollContainer) return false;
      const maxScroll =
        scrollContainer.scrollWidth - scrollContainer.clientWidth;
      if (maxScroll <= 0) return false;

      const nodeRect = targetSection.getBoundingClientRect();
      let targetScrollLeft;
      if (edgeAlign) {
        // 段ジャンプ: RTL は右端同士、LTR は左端同士をビューポート端へ揃える
        const containerRect = scrollContainer.getBoundingClientRect();
        const delta = isLtr
          ? nodeRect.left - containerRect.left
          : nodeRect.right - containerRect.right;
        targetScrollLeft = scrollContainer.scrollLeft + delta;
      } else {
        // offsetPercent: 0=右端, 50=中央, 100=左端（ピッカー / CSV と同じ）
        // RTL 負値 scrollLeft: 画面座標は ΔscrollLeft と逆向きに動く
        // → .ebikiSpot（window 中央）へ吸着: sl + (pointVX - centerVX)
        const t = Math.min(1, Math.max(0, (Number(offsetPercent) || 0) / 100));
        const pointVX = nodeRect.right - nodeRect.width * t;
        const centerVX = window.innerWidth / 2;
        targetScrollLeft =
          scrollContainer.scrollLeft + (pointVX - centerVX);
      }
      scrollContainer.scrollTo({
        left: targetScrollLeft,
        behavior: scrollBehavior,
      });
      return true;
    };

    const watchLayout = () => {
      const targetSection = querySceneSection(id);
      const scrollContainer = targetSection?.closest("article");
      if (!scrollContainer) return;
      if (ro) ro.disconnect();
      const startedAt = Date.now();
      ro = new ResizeObserver(() => {
        if (Date.now() - startedAt > 2500) {
          ro.disconnect();
          ro = null;
          return;
        }
        apply("auto");
        pinWindowTop();
      });
      ro.observe(scrollContainer);
      window.setTimeout(() => {
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        apply("auto");
        pinWindowTop();
      }, 2500);
    };

    const tryUntilReady = (attempt) => {
      const ok = apply(attempt === 0 ? initialBehavior : "auto");
      if (ok) {
        pinWindowTop();
        if (realign) watchLayout();
        return;
      }
      if (attempt < 60) {
        requestAnimationFrame(() => tryUntilReady(attempt + 1));
      }
    };

    requestAnimationFrame(() => tryUntilReady(0));
  }, [setnavIndex]);

  // 全画面遷移中の保留ジャンプ実行用（handleToId の自己参照）
  handleToIdRef.current = handleToId;

  // scrollDialog: スクロール実行は handleToId に統合したため無効化
  // ref callback としての機能は維持（他コンポーネントでの参照互換性のため）
  const scrollDialog = useCallback((node) => {
    // 何もしない（スクロール実行は handleToId が担当）
  }, []);

  useEffect(() => {
    const mediaQueryList = window.matchMedia("(orientation: portrait)");
    let hasAppliedOrientation = false;

    function handleOrientationChange(evt) {
      window.scrollTo({ top: 0, behavior: "instant" });
      // 初回以外: 再マウント前に ratio を凍結（scrollLeft=0 での上書き防止）
      if (hasAppliedOrientation) {
        beginScrollRestore();
      }
      hasAppliedOrientation = true;
      setOrientation(evt.matches ? "portrait" : "landscape");
    }

    handleOrientationChange(mediaQueryList);

    // 入場 hash は EmakiConteiner マウント後に処理（article 未作成での失敗を避ける）

    mediaQueryList.addEventListener("change", handleOrientationChange);
    return () => {
      mediaQueryList.removeEventListener("change", handleOrientationChange);
    };
  }, []);

  // hash 同期は EmakiConteiner の liveSceneIndex 側（再生中も追従）

  useEffect(() => {
    const stickNavbar = () => {
      let windowHeight = window.scrollY;
      windowHeight > 80 ? setStickyClass("header-fixed") : setStickyClass("");
    };
    window.addEventListener("scroll", stickNavbar);
  }, [setStickyClass]);

  // ウィンドウの高さを取得
  useEffect(() => {
    const updateHeight = () => {
      setWindowHeight(window.innerHeight);
    };

    updateHeight(); // 初期高さを設定
    window.addEventListener("resize", updateHeight); // ウィンドウリサイズ時に高さを更新

    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  return (
    <>
      {/* viewport meta: モバイルブラウザ対応 + ノッチ端末の safe-area 有効化 */}
      {/* _app.js で next/head を使用することで Next.js のデフォルト viewport を確実に上書き */}
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, viewport-fit=cover"
        />
      </Head>
      <AppContext.Provider
        value={{
        oepnSidebar,
        setOepnSidebar,
        query,
        setQuery,
        fliterdEmakis,
        setfliterdEmakis,
        stickyClass,
        setStickyClass,
        isSidebarOpen,
        openSidebar,
        closeSidebar,
        handleFullScreen,
        toggleFullscreen,
        setToggleFullscreen,
        toggleBtn,
        setToggleBtn,
        hash,
        setHash,
        navIndex,
        setnavIndex,
        scrollDialog,
        isScrollDetectedUpdateRef,
        orientation,
        setOrientation,
        handleToId,
        handleChapterToggle,
        chapterToggle,
        searchKeyword,
        setSearchKeyword,
        showData,
        setShowdData,
        isSearchModalOpen,
        openSearchModalOpen,
        closeSearchModal,
        loading,
        rankingData,
        windowHeight,
        isHelpModalOpen,
        openHelpModal,
        closeHelpModal,
        devToolsVisible,
      }}
    >
      {/* google analytics */}
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=G-4115JJFY0B${gtag.GA_MEASURAMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag('js', new Date());

            // Vercel プレビュー / localhost では自動 page_view を送信しない
            if (/(^|\\.)emakimono\\.com$/.test(window.location.hostname)) {
              gtag('config', '${gtag.GA_MEASURAMENT_ID}');
            }
          `}
      </Script>
      <ChakraProvider theme={theme}>
        <div className="site-shell">
          <Component {...pageProps} />
        </div>
        {isSearchModalOpen && <ModalSearch />}
      </ChakraProvider>
    </AppContext.Provider>
    </>
  );
}

export default appWithTranslation(MyApp);
