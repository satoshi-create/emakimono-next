// useEmakiQuizController — クイズ UI・セッション・ジャンプ排他ディスパッチ
// 責務: Zoom/Polaroid は useEmakiZoomBridge / useEmakiPolaroidBridge。
// 本フックはセッション・FAB・回答ジャンプ（パノラマ x vs シーン/チャプター）のみ。

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearQuizSession,
  createQuizSession,
  loadQuizSession,
  saveQuizSession,
} from "@/libs/api/quizSessionStore";
import {
  isQuizFabHidden,
  setQuizFabHidden,
} from "@/libs/api/quizFabPrefs";
import {
  resolvePanoramaCoordToSlice,
  resolveSpotDeepLink,
} from "@/hooks/emaki/useEmakiSpotNavigation";
import {
  computeScrollLeftForPanoramaCenter,
  resolveLinkIdByChapter,
} from "@/utils/resolveQuizJump";
import { runAfterPaint } from "@/utils/runAfterPaint";
import {
  normalizeEditSlug,
  resolveEffectiveQuizQuestionTarget,
  subscribePendingUpdates,
} from "@/components/emaki/viewer/spotPins/spotPinsEditStore";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_QUIZ_COORD = false;
const DEBUG_QUIZ_JUMP_VERIFY = false;

function logJumpVerify(tag, payload) {
  if (!DEBUG_QUIZ_JUMP_VERIFY) return;
  const time = performance.now().toFixed(1);
  console.log(
    `%c[${time}ms][${tag}]`,
    "color: #ef4444; font-weight: bold;",
    JSON.stringify(payload)
  );
}

function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  const flatArgs = args.map((a) =>
    typeof a === "object" && a !== null ? JSON.stringify(a) : a
  );
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...flatArgs);
}

function sampleScrollContainerMetrics() {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(".scrollbar");
  if (!el) return null;
  const zoomAttr = el
    .closest("[data-viewer-mode]")
    ?.querySelector("[data-zoom-scale]");
  return {
    clientWidth: el.clientWidth,
    scrollWidth: el.scrollWidth,
    scrollLeft: el.scrollLeft,
    zoom: zoomAttr ? Number(zoomAttr.getAttribute("data-zoom-scale")) : null,
  };
}

function sampleZoomLayerState() {
  if (typeof document === "undefined") return null;
  const strip = document.querySelector('[data-zoom-strip="true"]');
  if (!strip) {
    return { isZoomed: false, scale: null, panX: null, panY: null };
  }
  const transform = strip.style?.transform ?? "";
  const m = transform.match(
    /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/
  );
  return {
    isZoomed: true,
    scale: m ? Number(m[3]) : null,
    panX: m ? Number(m[1]) : null,
    panY: m ? Number(m[2]) : null,
    stripTransform: transform,
  };
}

function getScrollbarElement() {
  if (typeof document === "undefined") return null;
  return document.querySelector(".scrollbar");
}

/** ズーム中なら Reset ボタンで通常ビューアへ戻す */
function ensureViewerNotZoomed(onDone) {
  const zoom = sampleZoomLayerState();
  if (!zoom?.isZoomed) {
    onDone?.();
    return;
  }
  const btn = document.querySelector('[aria-label="Reset zoom"]');
  if (btn && typeof btn.click === "function") btn.click();
  window.setTimeout(() => onDone?.(), 180);
}

// -----------------------------------------------------------------------------
// 3. 座標・スクロールジャンプ制御 — 純粋ヘルパー（副作用なし）
// -----------------------------------------------------------------------------

/**
 * LTR / RTL 共通: パノラマ target.x (0–100) → .scrollbar scrollLeft (px)。
 * @returns {number|null} スクロール不要時は null
 */
function computePanoramaCenterScrollLeftPx(
  targetX,
  readingDirection,
  scrollWidth,
  clientWidth,
) {
  if (scrollWidth <= clientWidth) return null;
  return computeScrollLeftForPanoramaCenter(
    targetX,
    readingDirection,
    scrollWidth,
    clientWidth,
  );
}

/** 編集ストア反映後の effective target */
function resolveQuestionJumpTarget(editSlug, currentQuestion) {
  const effective =
    editSlug && currentQuestion?.id
      ? resolveEffectiveQuizQuestionTarget(
          editSlug,
          currentQuestion.id,
          currentQuestion.target,
        )
      : currentQuestion?.target;
  return effective === null ? undefined : effective ?? currentQuestion?.target;
}

/**
 * パノラマ座標ジャンプ vs シーン/チャプタージャンプの排他分類。
 * @returns {{ kind: "panorama-x"|"scene-chapter", resolved: object|null }}
 */
function resolveQuizJumpDispatch({ target, emakis, readingDirection }) {
  const hasPanoramaTarget =
    target &&
    Number.isFinite(target.x) &&
    Number.isFinite(target.y);
  if (!hasPanoramaTarget || !emakis) {
    return { kind: "scene-chapter", resolved: null };
  }
  const resolved = resolvePanoramaCoordToSlice(
    emakis,
    target.x,
    target.y,
    readingDirection,
  );
  return {
    kind: resolved ? "panorama-x" : "scene-chapter",
    resolved,
  };
}

// -----------------------------------------------------------------------------
// 3. 座標・スクロールジャンプ制御 — 実行（DOM 副作用）
// -----------------------------------------------------------------------------

/**
 * パノラマ target.x の中心を .scrollbar ビューポート中央へスクロール（1 回のみ）。
 */
function scrollScrollbarToPanoramaCenterX(
  targetX,
  readingDirection,
  behavior = "smooth",
) {
  const el = getScrollbarElement();
  if (!el) return null;
  const { scrollWidth, clientWidth } = el;
  const targetScrollLeft = computePanoramaCenterScrollLeftPx(
    targetX,
    readingDirection,
    scrollWidth,
    clientWidth,
  );
  if (targetScrollLeft == null) return null;
  el.scrollTo({ left: targetScrollLeft, behavior });
  return { targetScrollLeft, scrollWidth, clientWidth };
}

function runPanoramaXScrollJump({
  targetX,
  readingDirection,
  questionId,
  behavior = "smooth",
}) {
  ensureViewerNotZoomed(() => {
    const scrollResult = scrollScrollbarToPanoramaCenterX(
      targetX,
      readingDirection,
      behavior,
    );
    logDebug("QUIZ_COORD_JUMP", {
      phase: "panoramaScrollCenter",
      questionId,
      targetX,
      readingDirection,
      scrollResult,
      scrollContainer: sampleScrollContainerMetrics(),
    });
    logJumpVerify("QUIZ_JUMP_VERIFY", {
      phase: "panoramaScrollCenter",
      questionId,
      targetX,
      readingDirection,
      scrollResult,
      scrollbar: sampleScrollContainerMetrics(),
      zoomState: sampleZoomLayerState(),
    });
  });
}

function runSceneChapterJump({ linkId, spotId, emakis, handleToId }) {
  handleToId(linkId);
  if (!spotId || !emakis) return;
  window.setTimeout(() => {
    ensureViewerNotZoomed(() => {
      const deep = resolveSpotDeepLink(emakis, spotId);
      logDebug("QUIZ_COORD_JUMP", {
        phase: "resolveSpotDeepLink",
        spotId,
        deep,
        scrollContainer: sampleScrollContainerMetrics(),
      });
      if (!deep) return;
      handleToId(deep.linkId, {
        realign: true,
        offsetPercent: deep.offsetPercent,
        behavior: "smooth",
      });
      logJumpVerify("QUIZ_JUMP_VERIFY", {
        phase: "spotRealignScroll",
        spotId,
        offsetPercent: deep.offsetPercent,
        linkId: deep.linkId,
        scrollbar: sampleScrollContainerMetrics(),
        zoomState: sampleZoomLayerState(),
      });
    });
  }, 300);
}

export default function useEmakiQuizController({
  data,
  scroll,
  query,
  stopPlayMode,
  handleToId,
  push,
  zoomToSlicePercentRef,
}) {
  // ---------------------------------------------------------------------------
  // 1. 状態管理
  // ---------------------------------------------------------------------------
  const [quizModule, setQuizModule] = useState(null);
  const [quizSession, setQuizSession] = useState(null);
  const [quizUi, setQuizUi] = useState("closed");
  const [quizFabHidden, setQuizFabHiddenState] = useState(false);
  const quizHydratedRef = useRef(false);
  const pendingJumpAppliedRef = useRef(false);
  const quizOpenedFromQueryRef = useRef(false);
  void zoomToSlicePercentRef;

  // ---------------------------------------------------------------------------
  // 2. クイズデータ・進捗同期
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    import("@/data/quiz").then((mod) => {
      if (!cancelled) setQuizModule(mod);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const entryQuiz = quizModule
    ? quizModule.getQuizForTitleen(data.titleen)
    : null;

  const sessionQuiz =
    quizModule && quizSession
      ? quizModule.getQuizById(quizSession.quizId)
      : null;
  const bundleQuiz = entryQuiz || sessionQuiz;
  const [devQuizQuestions, setDevQuizQuestions] = useState(null);
  const editSlug = normalizeEditSlug(data?.titleen ?? "");

  const syncDevQuizFromApi = useCallback(async () => {
    if (process.env.NODE_ENV !== "development" || !editSlug) return;
    try {
      const res = await fetch(
        `/api/dev/update-quiz-target?slug=${encodeURIComponent(editSlug)}`,
      );
      if (!res.ok) return;
      const body = await res.json();
      if (Array.isArray(body?.questions)) {
        setDevQuizQuestions(body.questions);
        body.questions.forEach((q) => {
          if (!q?.target) return;
          logDebug("QUIZ_COORD_SAVE", {
            questionId: q.id,
            normalizedOrSavedTarget: q.target,
            source: "useEmakiQuizController.devApiSync",
            slug: editSlug,
          });
        });
      }
    } catch {
      /* dev-only */
    }
  }, [editSlug]);

  useEffect(() => {
    syncDevQuizFromApi();
  }, [syncDevQuizFromApi]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !editSlug) return undefined;
    return subscribePendingUpdates(() => {
      syncDevQuizFromApi();
    });
  }, [editSlug, syncDevQuizFromApi]);

  const activeQuiz = useMemo(() => {
    if (process.env.NODE_ENV !== "development" || !bundleQuiz || !devQuizQuestions) {
      return bundleQuiz;
    }
    const byId = new Map(devQuizQuestions.map((q) => [q.id, q]));
    const mergedQuestions = (bundleQuiz.questions || []).map((q) => {
      const disk = byId.get(q.id);
      return disk ? { ...q, ...disk } : q;
    });
    for (const q of devQuizQuestions) {
      if (!(bundleQuiz.questions || []).some((row) => row.id === q.id)) {
        mergedQuestions.push(q);
      }
    }
    return { ...bundleQuiz, questions: mergedQuestions };
  }, [bundleQuiz, devQuizQuestions]);
  const isSessionForCurrentScroll =
    quizSession &&
    (!quizSession.hostTitleen || quizSession.hostTitleen === data?.titleen);
  const forceQuizFabForResume = Boolean(
    isSessionForCurrentScroll && !quizSession?.done
  );
  const canShowQuizChrome = Boolean(
    scroll &&
      activeQuiz &&
      (entryQuiz ||
        (isSessionForCurrentScroll && !quizSession?.done) ||
        quizUi === "minimized") &&
      (!quizFabHidden || forceQuizFabForResume)
  );
  const fabMode =
    isSessionForCurrentScroll && !quizSession?.done ? "resume" : "start";

  useEffect(() => {
    if (!quizModule || quizHydratedRef.current) return;
    return runAfterPaint(() => {
      if (quizHydratedRef.current) return;
      quizHydratedRef.current = true;
      setQuizFabHiddenState(isQuizFabHidden());
      const stored = loadQuizSession({ hostTitleen: data?.titleen });
      if (!stored) {
        setQuizSession(null);
        return;
      }
      if (!quizModule.getQuizById(stored.quizId)) return;
      setQuizSession(stored);

      const isExplicitQuizQuery =
        query.quiz === "1" || query.quiz === "true";
      if (!isExplicitQuizQuery && !stored.done) {
        setQuizUi("minimized");
      }
    });
  }, [quizModule, data?.titleen, query.quiz]);

  // ---------------------------------------------------------------------------
  // 3. 座標・スクロールジャンプ制御（pendingJump = チャプター経路のみ）
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!scroll || !quizSession?.pendingJump || pendingJumpAppliedRef.current) {
      return;
    }
    const pj = quizSession.pendingJump;
    if (pj.titleen !== data.titleen) return;
    pendingJumpAppliedRef.current = true;
    const linkId =
      typeof pj.linkId === "number"
        ? pj.linkId
        : resolveLinkIdByChapter(data.emakis, pj.chapter);
    const cleared = { ...quizSession, pendingJump: null };
    saveQuizSession(cleared);
    setQuizSession(cleared);
    setQuizUi("minimized");
    if (typeof linkId === "number") {
      stopPlayMode();
      requestAnimationFrame(() => handleToId(linkId));
    }
  }, [
    scroll,
    data.titleen,
    data.emakis,
    quizSession,
    stopPlayMode,
    handleToId,
  ]);

  const handleQuizJumpLocal = useCallback(
    (linkId, spotId, currentQuestion) => {
      stopPlayMode();
      setQuizUi("minimized");
      logDebug("QUIZ_COORD_JUMP", {
        phase: "button",
        linkId,
        spotId,
        questionId: currentQuestion?.id,
        scrollContainer: sampleScrollContainerMetrics(),
      });
      const target = resolveQuestionJumpTarget(editSlug, currentQuestion);
      const readingDirection =
        data?.readingDirection === "ltr" ? "ltr" : "rtl";
      const { kind: dispatchKind, resolved: panoramaResolved } =
        resolveQuizJumpDispatch({
          target,
          emakis: data?.emakis,
          readingDirection,
        });

      logJumpVerify("QUIZ_JUMP_VERIFY", {
        phase: "quizAnswerButton",
        dispatchKind,
        questionId: currentQuestion?.id,
        linkId,
        spotId,
        target: target
          ? {
              x: target.x,
              y: target.y,
              w: target.w ?? target.rect?.w,
              h: target.h ?? target.rect?.h,
              scale: target.scale,
            }
          : null,
        scrollbar: sampleScrollContainerMetrics(),
        zoomState: sampleZoomLayerState(),
      });

      if (dispatchKind === "panorama-x") {
        logDebug("QUIZ_COORD_JUMP", {
          phase: "input",
          questionId: currentQuestion?.id,
          targetRaw: {
            x: target.x,
            y: target.y,
            w: target.w ?? target.rect?.w,
            h: target.h ?? target.rect?.h,
            scale: target.scale,
          },
          readingDirection,
          scrollContainer: sampleScrollContainerMetrics(),
        });
        logDebug("QUIZ_COORD_JUMP", {
          phase: "resolvePanoramaCoordToSlice",
          questionId: currentQuestion?.id,
          resolved: panoramaResolved,
        });
        runPanoramaXScrollJump({
          targetX: target.x,
          readingDirection,
          questionId: currentQuestion?.id,
        });
        return;
      }

      runSceneChapterJump({
        linkId,
        spotId,
        emakis: data?.emakis,
        handleToId,
      });
    },
    [stopPlayMode, handleToId, data?.emakis, data?.readingDirection, editSlug],
  );

  const handleQuizJumpScroll = useCallback(
    (titleen) => {
      stopPlayMode();
      setQuizUi("minimized");
      pendingJumpAppliedRef.current = false;
      push(`/${titleen}`);
    },
    [stopPlayMode, push],
  );

  // ---------------------------------------------------------------------------
  // 4. 回答・モーダル操作ハンドラ
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const onShowFab = () => {
      setQuizFabHidden(false);
      setQuizFabHiddenState(false);
    };
    window.addEventListener("emaki-quiz-show-fab", onShowFab);
    return () => window.removeEventListener("emaki-quiz-show-fab", onShowFab);
  }, []);

  const openQuizUi = useCallback(() => {
    if (!quizModule) return;
    if (!activeQuiz) return;
    // 進行中・完了済みいずれも既存セッションを維持（リセットは QuizResult の onRetry のみ）
    if (
      quizSession &&
      quizSession.quizId === activeQuiz.id &&
      (!quizSession.hostTitleen || quizSession.hostTitleen === data?.titleen)
    ) {
      setQuizUi("open");
      return;
    }
    if (!entryQuiz) return;
    const nextSession = createQuizSession(entryQuiz, data?.titleen);
    saveQuizSession(nextSession);
    setQuizSession(nextSession);
    setQuizUi("open");
  }, [quizModule, quizSession, entryQuiz, activeQuiz, data?.titleen]);

  const closeQuizUi = useCallback(() => {
    setQuizUi("minimized");
  }, []);

  const abandonQuizUi = useCallback(() => {
    clearQuizSession();
    setQuizSession(null);
    setQuizUi("closed");
    pendingJumpAppliedRef.current = false;
  }, []);

  const handleQuizSessionChange = useCallback((next) => {
    saveQuizSession(next);
    setQuizSession(next);
  }, []);

  // ?quiz= クエリによる自動オープン
  useEffect(() => {
    if (!scroll || !activeQuiz || quizOpenedFromQueryRef.current) return;
    if (query.quiz === "true" || query.quiz === "1") {
      quizOpenedFromQueryRef.current = true;
      openQuizUi();
    }
  }, [scroll, activeQuiz, query.quiz, openQuizUi]);

  return {
    activeQuiz,
    quizSession,
    quizUi,
    canShowQuizChrome,
    fabMode,
    openQuizUi,
    closeQuizUi,
    abandonQuizUi,
    handleQuizSessionChange,
    handleQuizJumpLocal,
    handleQuizJumpScroll,
  };
}