/**
 * ボトムコメントバー: ビューア最下部に常駐するシーン解説バー（オーケストレーター）。
 */
import * as gtag from "@/libs/api/gtag";
import { AppContext } from "@/context/AppContext";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import FolkloreDetailSheet from "@/components/emaki/folklore/FolkloreDetailSheet";
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import PortraitCommentaryBar from "@/components/emaki/viewer/PortraitCommentaryBar";
import { shouldHidePortraitCommentary } from "@/libs/viewer/portraitLiveDialogue";
import CommentarySectionIndex from "@/components/emaki/commentary/CommentarySectionIndex";
import { resolveActivePanel } from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import {
  buildViewerThemeStyle,
  resolveViewerLayoutMode,
} from "@/theme/colorMode";
import { emakiDisplayTitle, getLocalizedSpotName } from "@/utils/emakiDisplayTitle";
import {
  useCommentaryBarShell,
  useCommentaryBarMetrics,
  isCompactViewport,
} from "@/components/emaki/commentary/useCommentaryBarShell";
import { useByobuSpotCommentary } from "@/components/emaki/commentary/useByobuSpotCommentary";
import { useEmakiSceneCommentary } from "@/components/emaki/commentary/useEmakiSceneCommentary";
import { SceneCommentaryBarBodyView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarBodyView";
import { SceneCommentaryBarFooterView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarFooterView";
import { SceneCommentaryBarHeaderView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarHeaderView";
import { SceneCommentaryInlineActions } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryInlineActions";
import { faBookOpen, faList, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/router";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "next-i18next";

function resolveCommentaryPlainTextForAsk({ byobu, emaki, spotDisplay }) {
  if (byobu.isByobuSpotMode) {
    return String(spotDisplay?.spotBody || "").trim();
  }
  if (emaki.contentTab === "structure") {
    return "";
  }
  const texts = emaki.chapterTexts || {};
  const mode = emaki.activeMode;
  if (mode === "gendaibun") return String(texts.gendaibun || "").trim();
  if (mode === "kobun") return String(texts.kobun || "").trim();
  return String(texts.desc || "").trim();
}

const SceneCommentaryBar = ({
  data,
  navIndex,
  isFullscreen = false,
  commentaryFloating = false,
  entryContainerRef,
  quizFab = null,
  isPlayMode = false,
  onIdlePauseChange,
  onIdleActivity,
  openPolaroidModal,
  selectedSpot = null,
  onClearSelectedSpot,
  allSpots = [],
  onSelectSpot,
  isZoomed = false,
  isMobileLandscape = false,
  portraitFooterMeta = null,
  onOpenMetadataModal = null,
}) => {
  const { handleToId, orientation } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;
  const { t } = useTranslation("common");
  const { title, titleen } = data;
  const isLtr = data?.readingDirection === "ltr";
  // 縦画面 UI。通常表示は従来どおり横画面レイアウトを維持する。
  const isPortraitLike = orientation === "portrait";
  // ショート動画風 UI を表示する条件（縦画面ズーム・スマホ横画面の全画面/ズーム）
  const isShortUI = isPortraitLike || (isMobileLandscape && isZoomed);

  const [isFolkloreOpen, setIsFolkloreOpen] = useState(false);
  const [isZoomCleanMode, setIsZoomCleanMode] = useState(false);
  const [zoomAskAiBusy, setZoomAskAiBusy] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onZoomCleanMode = (e) => {
      setIsZoomCleanMode(Boolean(e?.detail?.clean));
    };
    window.addEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
    return () =>
      window.removeEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onAskAiBusy = (e) => {
      setZoomAskAiBusy(Boolean(e?.detail?.busy));
    };
    window.addEventListener("emaki:zoom-ask-ai-busy", onAskAiBusy);
    return () =>
      window.removeEventListener("emaki:zoom-ask-ai-busy", onAskAiBusy);
  }, []);

  const shell = useCommentaryBarShell({
    isFullscreen,
    commentaryFloating,
    entryContainerRef,
    orientation,
    setIsFolkloreOpen,
    isFolkloreOpen,
    workKey: titleen,
    isLtr,
    // 縦画面でもズーム中・全画面時はバーを閉じられるようにする（通常表示のみ強制オープン）
    forceOpen: isPortraitLike && !isZoomed && !isFullscreen,
  });

  // スポット選択は常に解説バーを開く（開閉とタブは useEmakiSceneCommentary が一元管理）。
  // 小画面での自動収納はスポット選択直後のズーム開始時のみ抑止する。
  const onSelectSpotFromCommentary = useCallback(
    (spot) => {
      onSelectSpot?.(spot);
    },
    [onSelectSpot]
  );

  const selectedSpotId =
    selectedSpot?.id != null ? String(selectedSpot.id) : null;
  const spotOpenAtRef = useRef(0);
  useEffect(() => {
    if (!selectedSpotId) return;
    spotOpenAtRef.current = Date.now();
  }, [selectedSpotId]);

  useEffect(() => {
    const onBadgeSelect = () => {
      spotOpenAtRef.current = Date.now();
    };
    window.addEventListener("emaki:spot-badge-select", onBadgeSelect);
    return () =>
      window.removeEventListener("emaki:spot-badge-select", onBadgeSelect);
  }, []);

  // 縦画面ズーム右端の「解説」アイコンからシートを展開する
  // （目次モーダルが開いていた状態を必ずリセットして解説本体を表示する）
  useEffect(() => {
    const onCommentaryOpen = () => shell.openCommentary();
    window.addEventListener("emaki:commentary-open", onCommentaryOpen);
    return () =>
      window.removeEventListener("emaki:commentary-open", onCommentaryOpen);
  }, [shell.openCommentary]);

  // 独立目次トリガー（ZoomLayer ショートUI等）から目次モーダルだけを開く
  useEffect(() => {
    const onSectionIndexOpen = () => shell.openIndexModal();
    window.addEventListener("emaki:section-index-open", onSectionIndexOpen);
    return () =>
      window.removeEventListener("emaki:section-index-open", onSectionIndexOpen);
  }, [shell.openIndexModal]);

  // 解説シートの開閉状態をオーケストレーター（→縦画面ズームの下部キャプション）へ通知する。
  // 開いている間は段タイトルがパネル側ヘッダーに出るため、キャプション側の重複表示を避ける。
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    window.dispatchEvent(
      new CustomEvent("emaki:commentary-state", {
        detail: { open: !shell.closed },
      })
    );
    return undefined;
  }, [shell.closed]);

  const barWrapRef = shell.wrapRef;
  const zoomOutsideTapRef = useRef(null);

  useEffect(() => {
    const canDismissOutside =
      isZoomed || (isPortraitLike && isFullscreen);
    if (shell.closed || !canDismissOutside) return undefined;

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      zoomOutsideTapRef.current = {
        x: e.clientX,
        y: e.clientY,
        inside: Boolean(barWrapRef.current?.contains(e.target)),
      };
    };

    const onPointerUp = (e) => {
      if (e.button !== 0) return;
      const start = zoomOutsideTapRef.current;
      zoomOutsideTapRef.current = null;
      if (!start) return;
      if (!isCompactViewport()) return;
      if (start.inside || barWrapRef.current?.contains(e.target)) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 8) return;
      shell.setClosed(true);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
    };
  }, [
    shell.closed,
    isZoomed,
    isPortraitLike,
    isFullscreen,
    shell.setClosed,
    barWrapRef,
  ]);

  const wasZoomedRef = useRef(isZoomed);
  const wasOpenBeforeZoomRef = useRef(false);
  useEffect(() => {
    // ズーム開始直後は縦画面またはタッチ／小画面のみ右下ピルへ収納する
    // デスクトップ横画面はユーザーの開閉状態をそのまま維持する
    if (!wasZoomedRef.current && isZoomed) {
      const isTouchOrTablet =
        typeof window !== "undefined" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.innerWidth <= 1023);
      // スポットピン選択直後のズームでは解説バーを自動収納しない
      const isRecentSpotOpen = Date.now() - spotOpenAtRef.current < 2000;
      const shouldAutoClose = !isRecentSpotOpen && (isShortUI || isTouchOrTablet);
      wasOpenBeforeZoomRef.current = shouldAutoClose && !shell.closed;
      if (shouldAutoClose) shell.setClosed(true);
    }
    // ズーム解除時: 自動クローズされていた場合に加え、縦画面インライン表示へ戻る際も
    // バーがピル（closed）状態のまま取り残されて下部が空白にならないよう必ず復帰する
    if (wasZoomedRef.current && !isZoomed) {
      if (wasOpenBeforeZoomRef.current || isPortraitLike) {
        shell.setClosed(false);
        shell.setExpanded(true);
      }
      wasOpenBeforeZoomRef.current = false;
    }
    wasZoomedRef.current = isZoomed;
  }, [
    isZoomed,
    shell.closed,
    shell.setClosed,
    shell.setExpanded,
    isShortUI,
    isPortraitLike,
  ]);

  const byobu = useByobuSpotCommentary({
    data,
    allSpots,
    selectedSpot,
    navIndex,
    viewMode: shell.viewMode,
    locale,
    titleen,
    onSelectSpot: onSelectSpotFromCommentary,
    onClearSelectedSpot,
    setViewMode: shell.setViewMode,
    setExpanded: shell.setExpanded,
    setClosed: shell.setClosed,
    setIsFolkloreOpen,
  });

  const emaki = useEmakiSceneCommentary({
    data,
    navIndex,
    router,
    locale,
    titleen,
    title,
    handleToId,
    viewMode: shell.viewMode,
    setViewMode: shell.setViewMode,
    setExpanded: shell.setExpanded,
    setClosed: shell.setClosed,
    selectedSpot,
    isByobuSpotMode: byobu.isByobuSpotMode,
    onIdlePauseChange,
    isFolkloreOpen,
    setIsFolkloreOpen,
    isLtr,
  });


  useCommentaryBarMetrics({
    barRef: shell.barRef,
    wrapRef: shell.wrapRef,
    entryContainerRef,
    expanded: shell.expanded,
    closed: shell.closed,
    textMode: emaki.textMode,
    contentTab: emaki.contentTab,
    isFolkloreOpen,
    viewMode: shell.viewMode,
    cardPos: shell.cardPos,
    selectedSpot,
    barFloats: shell.cardFloats,
    orientation,
  });

  const hasMultipleSections = byobu.isByobuSpotMode
    ? allSpots.length > 1
    : emaki.hasMultipleSections;

  // スワイプ／カルーセルのコールバックより前に確定させる（依存配列でのTDZ回避）
  const currentSliceItem = Array.isArray(data?.emakis)
    ? data.emakis[navIndex]
    : null;
  const activeSliceNumber = (() => {
    const emakis = data?.emakis;
    if (!Array.isArray(emakis)) {
      return (
        emaki.current?.panel_id ??
        emaki.current?.id ??
        emaki.current?.index ??
        (typeof navIndex === "number" ? navIndex + 1 : 1)
      );
    }
    const imageOrdinal = emakis
      .slice(0, navIndex + 1)
      .filter((e) => e.cat === "image").length;
    if (currentSliceItem?.cat === "image") {
      const direct =
        currentSliceItem.panel_id ??
        currentSliceItem.id ??
        currentSliceItem.scene_id ??
        currentSliceItem.index;
      if (direct != null && Number.isFinite(Number(direct))) {
        return Number(direct);
      }
      return imageOrdinal > 0 ? imageOrdinal : 1;
    }
    if (currentSliceItem?.cat === "ekotoba") {
      const nextImage = emakis.slice(navIndex + 1).find((e) => e.cat === "image");
      if (nextImage) {
        const n =
          nextImage.panel_id ?? nextImage.id ?? nextImage.scene_id ?? nextImage.index;
        if (n != null && Number.isFinite(Number(n))) return Number(n);
      }
      return imageOrdinal > 0 ? imageOrdinal : 1;
    }
    return (
      emaki.current?.panel_id ??
      emaki.current?.id ??
      emaki.current?.index ??
      (imageOrdinal > 0 ? imageOrdinal : 1)
    );
  })();

  const sectionSwipeRef = useRef(null);
  const canPanelSwipe =
    isPortraitLike &&
    !byobu.isByobuSpotMode &&
    emaki.contentTab === "panel" &&
    Array.isArray(data?.panels) &&
    data.panels.length > 1;

  const canSpotSwipe =
    isPortraitLike &&
    byobu.isByobuSpotMode &&
    Array.isArray(allSpots) &&
    allSpots.length > 1;

  const canSectionSwipe =
    isPortraitLike &&
    !byobu.isByobuSpotMode &&
    (canPanelSwipe || hasMultipleSections);

  // スポット選択モードと通常段モードは遷移関数・添字空間が異なるため、
  // スワイプ可否を明示的に分離して混線を防ぐ。
  const canBarSwipe = canSpotSwipe || canSectionSwipe;

  const onSectionSwipeStart = useCallback(
    (e) => {
      if (!canBarSwipe || !e.touches?.[0]) return;
      const t = e.touches[0];
      sectionSwipeRef.current = {
        x: t.clientX,
        y: t.clientY,
        fired: false,
      };
    },
    [canBarSwipe]
  );

  const onSectionSwipeEnd = useCallback(
    (e) => {
      const start = sectionSwipeRef.current;
      sectionSwipeRef.current = null;
      if (!canBarSwipe || !start || start.fired) return;
      const t = e.changedTouches?.[0];
      if (!t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (!(Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)) return;
      start.fired = true;
      // RTL: 左→右で次の段/スポット / LTR: 右→左で次の段/スポット
      const goNext = isLtr ? dx < 0 : dx > 0;
      if (canSpotSwipe) {
        // handleNavigateSpot は allSpots の配列添字（linkId ではない）を受け取る
        const nextSpotIdx = byobu.spotActiveIndex + (goNext ? 1 : -1);
        if (nextSpotIdx >= 0 && nextSpotIdx < allSpots.length) {
          byobu.handleNavigateSpot(nextSpotIdx);
        }
        return;
      }
      if (canPanelSwipe) {
        const panels = data.panels;
        const hasExplicit =
          Number.isInteger(emaki.selectedPanelIndex) &&
          emaki.selectedPanelIndex >= 0 &&
          emaki.selectedPanelIndex < panels.length;
        const activePanel = hasExplicit
          ? panels[emaki.selectedPanelIndex]
          : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
        const cur = hasExplicit
          ? emaki.selectedPanelIndex
          : Math.max(0, panels.indexOf(activePanel));
        const nextIdx = goNext ? cur + 1 : cur - 1;
        if (nextIdx >= 0 && nextIdx < panels.length) {
          emaki.handleNavigatePanel?.(nextIdx);
        }
        return;
      }
      emaki.handleSectionStep(goNext ? 1 : -1);
    },
    [
      canBarSwipe,
      canSpotSwipe,
      canPanelSwipe,
      isLtr,
      data?.panels,
      allSpots.length,
      byobu.spotActiveIndex,
      byobu.handleNavigateSpot,
      emaki.selectedPanelIndex,
      emaki.handleNavigatePanel,
      emaki.handleSectionStep,
      activeSliceNumber,
    ]
  );

  const isPortraitInlineShell =
    isPortraitLike && !shell.cardFloats;

  if (!emaki.current && !byobu.isByobuSpotMode) return null;

  const panelsForNav =
    !byobu.isByobuSpotMode &&
    emaki.contentTab === "panel" &&
    Array.isArray(data?.panels) &&
    data.panels.length > 0
      ? data.panels
      : null;
  const sectionPageLabel = (() => {
    if (
      byobu.isByobuSpotMode &&
      byobu.activeByobuSpot &&
      Array.isArray(allSpots) &&
      allSpots.length > 0 &&
      Number.isInteger(byobu.spotActiveIndex) &&
      byobu.spotActiveIndex >= 0
    ) {
      return `${byobu.spotActiveIndex + 1} / ${allSpots.length}`;
    }
    if (panelsForNav) {
      if (
        Number.isInteger(emaki.selectedPanelIndex) &&
        emaki.selectedPanelIndex >= 0 &&
        emaki.selectedPanelIndex < panelsForNav.length
      ) {
        return `${emaki.selectedPanelIndex + 1} / ${panelsForNav.length}`;
      }
      const activePanel =
        resolveActivePanel(panelsForNav, activeSliceNumber) ?? panelsForNav[0];
      const idx = panelsForNav.indexOf(activePanel);
      if (idx >= 0) return `${idx + 1} / ${panelsForNav.length}`;
      return `1 / ${panelsForNav.length}`;
    }
    if (
      !byobu.isByobuSpotMode &&
      Array.isArray(emaki.indexRows) &&
      emaki.indexRows.length > 1 &&
      Number.isInteger(emaki.activeIndex) &&
      emaki.activeIndex >= 0
    ) {
      return `${emaki.activeIndex + 1} / ${emaki.indexRows.length}`;
    }
    return null;
  })();

  // ズーム時ショートUIコメンタリーバーの左右カルーセル（通常時の PortraitCommentaryBar と同一規則）
  const carouselNav = (() => {
    if (byobu.isByobuSpotMode) {
      if (
        !byobu.activeByobuSpot ||
        !Array.isArray(allSpots) ||
        allSpots.length <= 1
      ) {
        return null;
      }
      const prev = byobu.prevSpot;
      const next = byobu.nextSpot;
      const leftItem = isLtr ? prev : next;
      const rightItem = isLtr ? next : prev;
      const emptyPrev =
        locale === "ja" ? "前のスポットなし" : "No previous spot";
      const emptyNext =
        locale === "ja" ? "次のスポットなし" : "No next spot";
      return {
        ariaLabel:
          locale === "ja" ? "前後のスポットへ移動" : "Spot navigation",
        left: leftItem ? { idx: leftItem.index, title: leftItem.title } : null,
        right: rightItem
          ? { idx: rightItem.index, title: rightItem.title }
          : null,
        emptyLeft: isLtr ? emptyPrev : emptyNext,
        emptyRight: isLtr ? emptyNext : emptyPrev,
        onNavigate: (idx) => byobu.handleNavigateSpot(idx),
      };
    }

    const panels = data?.panels;
    const usePanelNav =
      emaki.contentTab === "panel" &&
      Array.isArray(panels) &&
      panels.length > 1;
    const useChapterNav =
      !usePanelNav &&
      hasMultipleSections &&
      Array.isArray(emaki.indexRows) &&
      emaki.indexRows.length > 1;
    if (!usePanelNav && !useChapterNav) return null;

    let leftItem = null;
    let rightItem = null;
    let onNavigate = null;
    let ariaLabel =
      locale === "ja" ? "前後の段へ移動" : "Section navigation";
    let emptyLeft = locale === "ja" ? "前の段なし" : "No previous section";
    let emptyRight =
      locale === "ja" ? "次の段なし" : "No next section";

    if (usePanelNav) {
      ariaLabel = locale === "ja" ? "前後の場面へ移動" : "Panel navigation";
      emptyLeft = locale === "ja" ? "前の場面なし" : "No previous panel";
      emptyRight = locale === "ja" ? "次の場面なし" : "No next panel";
      const hasExplicitPanel =
        Number.isInteger(emaki.selectedPanelIndex) &&
        emaki.selectedPanelIndex >= 0 &&
        emaki.selectedPanelIndex < panels.length;
      const activePanel = hasExplicitPanel
        ? panels[emaki.selectedPanelIndex]
        : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
      const cur = hasExplicitPanel
        ? emaki.selectedPanelIndex
        : Math.max(0, panels.indexOf(activePanel));
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < panels.length - 1 ? cur + 1 : null;
      const prevTitle =
        prevIdx !== null
          ? panels[prevIdx]?.title ||
            panels[prevIdx]?.titleen ||
            `Panel ${prevIdx + 1}`
          : null;
      const nextTitle =
        nextIdx !== null
          ? panels[nextIdx]?.title ||
            panels[nextIdx]?.titleen ||
            `Panel ${nextIdx + 1}`
          : null;
      leftItem = isLtr
        ? prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null
        : nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null;
      rightItem = isLtr
        ? nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null
        : prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null;
      onNavigate = (idx) => emaki.handleNavigatePanel?.(idx);
    } else {
      const total = emaki.indexRows.length;
      const cur = Number.isInteger(emaki.activeIndex) ? emaki.activeIndex : 0;
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < total - 1 ? cur + 1 : null;
      const prevRow = prevIdx !== null ? emaki.indexRows[prevIdx] : null;
      const nextRow = nextIdx !== null ? emaki.indexRows[nextIdx] : null;
      leftItem = isLtr
        ? prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null
        : nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null;
      rightItem = isLtr
        ? nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null
        : prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null;
      onNavigate = (idx) => emaki.handleNavigate(idx);
    }

    return {
      ariaLabel,
      left: leftItem,
      right: rightItem,
      emptyLeft,
      emptyRight,
      onNavigate,
    };
  })();

  const baseShareTitle =
    locale === "en"
      ? emakiDisplayTitle(data, locale)
      : `${title ?? ""}`.trim();

  const folkloreChrome = (
    <FolkloreDetailSheet
      item={emaki.folkloreItem}
      open={Boolean(emaki.folkloreItem)}
      onClose={() => emaki.setFolkloreItem(null)}
      onActivity={onIdleActivity}
    />
  );

  const closeIndexModal = shell.closeIndexModal;

  // デスクトップ／横画面用: コメンタリーバー外の独立モーダル目次
  const sectionIndexModal =
    shell.indexModalOpen ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("viewer.sectionList")}
        data-commentary-bar="true"
        onClick={closeIndexModal}
        className="fixed inset-0 z-[1200] flex items-end justify-center bg-slate-900/50 sm:items-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[82vh] w-full max-w-[720px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.22)] sm:mx-4 sm:rounded-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/10 px-4 py-3">
            <strong className="text-[0.95rem] leading-tight text-slate-900">
              {t("viewer.sectionList")}
            </strong>
            <button
              type="button"
              onClick={closeIndexModal}
              aria-label={t("viewer.closeDetails")}
              title={t("viewer.closeDetails")}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-slate-100 text-slate-600"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pb-5 pt-2">
            <CommentarySectionIndex
              variant="modal"
              indexRows={emaki.indexRows}
              activeIndex={emaki.activeIndex}
              onNavigate={(idx) => {
                emaki.handleNavigate(idx);
                closeIndexModal();
              }}
              onSectionStep={emaki.handleSectionStep}
              isLtr={isLtr}
              t={t}
              enableSceneLikes
              titleen={titleen}
              title={title}
              spotIndexRows={byobu.spotIndexRows}
              spotActiveIndex={byobu.spotActiveIndex}
              onNavigateSpot={(spotIdx) => {
                byobu.handleNavigateSpot(spotIdx);
                closeIndexModal();
              }}
              structure={data?.originalStructure}
              emakis={data?.emakis}
            />
          </div>
        </div>
      </div>
    ) : null;

  // スマホ縦ライブ対話モード: コメンタリーバー全体を非表示（目次モーダルは残す）
  if (
    shouldHidePortraitCommentary({
      orientation,
      isZoomCleanMode,
      isFullscreen,
    })
  ) {
    return sectionIndexModal ?? null;
  }

  // 縦画面ズーム中は右端の「解説」アイコンから開くため、再オープンピルは描画しない
  // （独立目次モーダルだけは単独で開けるよう描画する）
  if (shell.closed && isZoomed && isShortUI) return sectionIndexModal;

  if (shell.closed) {
    const compactDefault = locale === "en" ? "Commentary" : "解説";
    let showLabel = t("viewer.showCommentaryCompact", {
      defaultValue: compactDefault,
    });
    let nameForPill = null;
    if (byobu.isByobuSpotMode && byobu.activeByobuSpot) {
      nameForPill = getLocalizedSpotName(byobu.activeByobuSpot, locale);
    } else if (selectedSpot) {
      nameForPill =
        getLocalizedSpotName(selectedSpot, locale) ||
        selectedSpot.title ||
        selectedSpot.name ||
        null;
    } else if (emaki.current) {
      nameForPill =
        typeof emaki.emakiChapterTitle === "function"
          ? emaki.emakiChapterTitle()
          : emaki.current?.chapter || null;
    }
    const plainNameForPill = (function toPlainText(node) {
      if (node == null || typeof node === "boolean") return "";
      if (typeof node === "string" || typeof node === "number") return String(node);
      if (Array.isArray(node)) return node.map(toPlainText).join("");
      if (typeof node === "object" && node.props && node.props.children !== undefined) {
        return toPlainText(node.props.children);
      }
      return "";
    })(nameForPill).trim();

    if (plainNameForPill) {
      showLabel = t("viewer.showCommentaryNamed", {
        name: plainNameForPill,
        defaultValue:
          locale === "ja"
            ? `${plainNameForPill} の解説`
            : `Commentary: ${plainNameForPill}`,
      });
    }
    return (
      <>
        <div
          ref={shell.barRef}
          className={`${styles.reopenBar} ${isLtr ? styles.ltr : ""}`}
          data-commentary-bar="true"
          data-orientation={orientation}
          data-fullscreen={shell.cardFloats ? "true" : "false"}
          style={
            isZoomed && isShortUI
              ? { maxWidth: "calc(100% - 4.5rem)" }
              : undefined
          }
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {quizFab}
          <button
            type="button"
            className={styles.reopenBtn}
            onClick={() => shell.openCommentary()}
            aria-label={showLabel}
          >
            <FontAwesomeIcon icon={faBookOpen} />
            <span className={styles.reopenBtnLabel}>{showLabel}</span>
          </button>
          {hasMultipleSections ? (
            <button
              type="button"
              className={styles.reopenBtn}
              onClick={() => shell.openIndexModal()}
              aria-label={t("viewer.sectionList")}
              title={t("viewer.sectionList")}
            >
              <FontAwesomeIcon icon={faList} />
            </button>
          ) : null}
          {folkloreChrome}
        </div>
        {sectionIndexModal}
      </>
    );
  }

  const chapterTitle = byobu.isByobuSpotMode
    ? byobu.byobuChapterTitle(allSpots.length)
    : emaki.emakiChapterTitle();

  const spotDisplay = byobu.isByobuSpotMode
    ? byobu.spotDisplay
    : emaki.emakiSpotDisplay;

  const showModeTabs =
    !byobu.isByobuSpotMode && emaki.availableModes.length >= 1;

  const viewerThemeStyle = buildViewerThemeStyle(data);
  const viewerLayout = resolveViewerLayoutMode({
    data,
    commentaryFloating,
    isFullscreen: shell.cardFloats,
  });
  const readMoreLabel = locale === "en" ? "More ▾" : "もっと見る";

  const isPortraitInline = isPortraitInlineShell;
  const toggleExpanded = () => {
    if (isPortraitInline) return;
    const next = !shell.expanded;
    if (next) {
      gtag.event("scene_modal_open", {
        emaki_title: title,
        emaki_id: titleen,
        scene_index: byobu.isByobuSpotMode
          ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
          : emaki.current.linkId,
        scene_chapter: byobu.isByobuSpotMode
          ? byobu.activeByobuSpot?.name
          : emaki.current.chapter,
        text_mode: byobu.isByobuSpotMode ? "spot" : emaki.activeMode,
      });
    }
    shell.setExpanded(next);
  };

  const showFolkloreList =
    isFolkloreOpen && !isPlayMode && emaki.folkloreCount > 0;
  const folkloreToggleDefaults = {
    ja: {
      count: `絵引（${emaki.folkloreCount}件）`,
      plain: "絵引（生活誌・民具）",
    },
    en: {
      count: `Folklore tags (${emaki.folkloreCount})`,
      plain: "Folklore tags (daily life & tools)",
    },
    "zh-Hans": {
      count: `绘引（${emaki.folkloreCount}）`,
      plain: "绘引（生活志・民具）",
    },
    fr: {
      count: `Index folklorique (${emaki.folkloreCount})`,
      plain: "Index folklorique (vie quotidienne)",
    },
    es: {
      count: `Índice folclórico (${emaki.folkloreCount})`,
      plain: "Índice folclórico (vida cotidiana)",
    },
    ko: {
      count: `그림 색인（${emaki.folkloreCount}건）`,
      plain: "그림 색인（생활지・민구）",
    },
  };
  const folkloreDefault =
    folkloreToggleDefaults[locale] || folkloreToggleDefaults.en;
  const folkloreToggleLabel =
    emaki.folkloreCount > 0
      ? t("viewer.folkloreToggleCount", {
          count: emaki.folkloreCount,
          defaultValue: folkloreDefault.count,
        })
      : t("viewer.folkloreToggle", {
          defaultValue: folkloreDefault.plain,
        });

  const handleCommentaryAskAi = async () => {
    if (isZoomed) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("emaki:zoom-ask-ai-request"));
      }
      return;
    }
    const body = resolveCommentaryPlainTextForAsk({
      byobu,
      emaki,
      spotDisplay,
    });
    const payload = [String(chapterTitle || "").trim(), body]
      .filter(Boolean)
      .join("\n\n");
    if (!payload) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
      }
    } catch {
      // clipboard 失敗時はフォールバックしない
    }
  };

  const showInlineSceneActions =
    shell.viewMode !== "index" && !showFolkloreList;

  if (isPortraitInline && !(isFullscreen || isZoomed)) {
    return (
      <>
        <PortraitCommentaryBar
          data={data}
          navIndex={navIndex}
          locale={locale}
          t={t}
          isLtr={isLtr}
          orientation={orientation}
          shell={shell}
          emaki={emaki}
          byobu={byobu}
          viewerThemeStyle={viewerThemeStyle}
          viewerLayout={viewerLayout}
          chapterTitle={chapterTitle}
          sectionPageLabel={sectionPageLabel}
          hasMultipleSections={hasMultipleSections}
          showFolkloreList={showFolkloreList}
          showModeTabs={showModeTabs}
          folkloreToggleLabel={folkloreToggleLabel}
          readMoreLabel={readMoreLabel}
          activeSliceNumber={activeSliceNumber}
          title={title}
          titleen={titleen}
          allSpots={allSpots}
          selectedSpot={selectedSpot}
          onClearSelectedSpot={onClearSelectedSpot}
          onSelectSpotFromCommentary={onSelectSpotFromCommentary}
          onIdleActivity={onIdleActivity}
          isPlayMode={isPlayMode}
          setIsFolkloreOpen={setIsFolkloreOpen}
          isFolkloreOpen={isFolkloreOpen}
          portraitFooterMeta={portraitFooterMeta}
          onOpenMetadataModal={onOpenMetadataModal}
          showSectionIndex={hasMultipleSections}
          onOpenSectionIndexModal={shell.openIndexModal}
          onSectionSwipeStart={onSectionSwipeStart}
          onSectionSwipeEnd={onSectionSwipeEnd}
          onSectionSwipeCancel={() => {
            sectionSwipeRef.current = null;
          }}
          folkloreChrome={folkloreChrome}
          openPolaroidModal={openPolaroidModal}
          baseShareTitle={baseShareTitle}
        />
        {sectionIndexModal}
      </>
    );
  }

  return (
    <>
      <div
        ref={shell.wrapRef}
        className={`${styles.wrap} ${shell.isCardDragging ? styles.dragging : ""} ${
          isLtr ? styles.ltr : ""
        }`}
      data-commentary-bar="true"
      data-viewer-mode={viewerLayout.viewerMode}
      data-layout-placement={viewerLayout.layoutPlacement}
      data-fullscreen={shell.cardFloats ? "true" : "false"}
      style={{
        ...viewerThemeStyle,
        /* ズーム中は右端の縦積みアクションバーと重ならない幅に収める */
        ...(isZoomed && isShortUI
          ? { maxWidth: "calc(100% - 4.5rem)" }
          : null),
        ...(shell.cardFloats && shell.cardPos
          ? {
              transform: `translate3d(${shell.cardPos.x}px, ${shell.cardPos.y}px, 0)`,
            }
          : null),
      }}
      onDoubleClick={shell.onCardDoubleClick}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={onSectionSwipeStart}
      onTouchEnd={onSectionSwipeEnd}
      onTouchCancel={() => {
        sectionSwipeRef.current = null;
      }}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div
        ref={shell.barRef}
        className={`${styles.bar} ${isLtr ? styles.ltr : ""}`}
        data-orientation={orientation}
        data-fullscreen={shell.cardFloats ? "true" : "false"}
        data-expanded={shell.expanded ? "true" : "false"}
        data-text-mode={emaki.activeMode}
        data-content-tab={emaki.contentTab}
      >
        <div
          className={styles.header}
          onPointerDown={shell.onCardPointerDown}
          onPointerMove={shell.onCardPointerMove}
          onPointerUp={shell.onCardPointerUp}
          onPointerCancel={shell.onCardPointerCancel}
          onClickCapture={shell.onCardClickCapture}
        >
          <SceneCommentaryBarHeaderView
            shell={shell}
            chapterTitle={chapterTitle}
            toggleExpanded={toggleExpanded}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            hideSceneActions
          />
          <SceneCommentaryBarBodyView
            shell={shell}
            byobu={byobu}
            emaki={emaki}
            allSpots={allSpots}
            t={t}
            isLtr={isLtr}
            showFolkloreList={showFolkloreList}
            showModeTabs={showModeTabs}
            folkloreToggleLabel={folkloreToggleLabel}
            onIdleActivity={onIdleActivity}
            selectedSpot={selectedSpot}
            spotDisplay={spotDisplay}
            locale={locale}
            onClearSelectedSpot={onClearSelectedSpot}
            setIsFolkloreOpen={setIsFolkloreOpen}
            data={data}
            toggleExpanded={toggleExpanded}
            onSelectSpotFromCommentary={onSelectSpotFromCommentary}
            titleen={titleen}
            title={title}
            readMoreLabel={readMoreLabel}
            activeSliceNumber={activeSliceNumber}
            sectionNav={carouselNav}
            navIndex={navIndex}
            onOpenSectionIndexModal={shell.openIndexModal}
          />
          {showInlineSceneActions ? (
            <SceneCommentaryInlineActions
              t={t}
              byobu={byobu}
              emaki={emaki}
              titleen={titleen}
              title={title}
              navIndex={navIndex}
              openPolaroidModal={openPolaroidModal}
              baseShareTitle={baseShareTitle}
              spotDisplay={spotDisplay}
              locale={locale}
              onAskAi={handleCommentaryAskAi}
              isAskingAi={isZoomed && zoomAskAiBusy}
            />
          ) : null}
          <SceneCommentaryBarFooterView
            shell={shell}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            baseShareTitle={baseShareTitle}
            spotDisplay={spotDisplay}
            locale={locale}
            navIndex={navIndex}
            openPolaroidModal={openPolaroidModal}
            sectionPageLabel={sectionPageLabel}
            showHubLinks={!isShortUI}
            showShare={false}
            hideSceneActions
            showSectionIndex={!isShortUI && hasMultipleSections}
            onOpenSectionIndexModal={shell.openIndexModal}
            showCloseButton={!isPortraitLike || isZoomed}
          />
          <div className={styles.utilityActions}>
            {quizFab}
            <div className={styles.utilityActionsEnd}>
              <FolkloreToggleButton
                count={emaki.folkloreCount}
                open={isFolkloreOpen}
                disabled={isPlayMode}
                label={folkloreToggleLabel}
                onToggle={() => {
                  onIdleActivity?.();
                  setIsFolkloreOpen((v) => {
                    const next = !v;
                    if (next) shell.setViewMode("commentary");
                    return next;
                  });
                }}
              />
            </div>
          </div>
        </div>
      </div>
      {folkloreChrome}
      </div>
      {sectionIndexModal}
    </>
  );
};

export default SceneCommentaryBar;