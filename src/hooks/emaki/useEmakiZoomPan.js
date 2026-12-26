/**
 * useEmakiZoomPan — ズーム＆パン状態管理（兄弟オーバーレイ方式）。
 *
 * 既存の useEmakiScroll / useEmakiPalmDrag / useScrollPositionRestore には触れず、
 * ZoomLayer 内で完結して scale / panX / panY を管理する。RTL の横スクロール座標系や
 * 背後の <article> のイベントには一切干渉しない。
 *
 * ジェスチャ（2本指ピンチ / Ctrl・⌘+ホイール / ズーム中のホイール）は
 * entry-container（containerRef）へ常時登録し、通常スクロールからズーム状態へ
 * モードレスに移行する。スマホ縦（portrait + max-width:767px）以外では等倍
 * （1.0）まで縮小すると通常スクロールへ自動復帰する。スマホ縦のみ × 等の手動解除。
 *
 * pan はコンテンツ実寸（.strip）と可視領域（.stage）から算出した可動域へ
 * 常にクランプする。縮小時の最小倍率は「画像の縦幅がコンテナ縦幅に収まる fit」
 * を下限とし、上下に背景（黒帯）が露出しないようにする。
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  clampPanPx,
  computePanBoundsPx,
  computePanForScaleAtClientPoint,
} from "@/libs/viewer/emakiCameraEngine";
import useZoomAutoplay from "@/hooks/emaki/useZoomAutoplay";
import useZoomTouchGestures from "@/hooks/emaki/useZoomTouchGestures";
import useZoomRasterRefresh from "@/hooks/emaki/useZoomRasterRefresh";
import useZoomWheelZoom from "@/hooks/emaki/useZoomWheelZoom";
import useZoomPointerHandlers from "@/hooks/emaki/useZoomPointerHandlers";

const DEFAULT_SCALE = 2;
// ズーム上限。屏風は 800%、細密画（洛中洛外図等）は 1200〜1600% まで拡張可能。
const MAX_SCALE = 6;
const HARD_MAX_SCALE = 16; // maxScale prop の安全上限（細密画向けに 1600% まで許容）
const ZOOM_STEP = 0.2;
const FALLBACK_MIN_SCALE = 1; // 等倍（これ以下は通常スクロールへ復帰）
// ピンチイン / ホイール縮小が等倍まで戻ったときの復帰判定閾値
const MIN_SCALE_EPSILON = 0.001;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

export default function useEmakiZoomPan({
  onOpen,
  onDoubleTap,
  containerRef,
  requestZoomRef,
  maxScale: maxScaleProp,
  isPaused = false,
  /** AppContext の向き。"portrait" | "landscape" | "" */
  orientation = "",
  /** 絵巻の読み方向。LTR は自動パンで panX を減少、RTL は増加させる */
  isLtr = false,
  /** 全画面連動時は等倍までピンチ/ホイール縮小してもズーム状態を維持する */
  linkedFullscreen = false,
  /** × / Escape 等の明示的ズーム解除時に全画面連動解除へ通知 */
  onExplicitZoomDismiss,
  /** Ctrl/⌘+ホイールでズーム突入する直前（同一ユーザーアクティベーション内で全画面へ） */
  onWheelZoomEnter,
} = {}) {
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const isLtrRef = useRef(isLtr);
  isLtrRef.current = isLtr;
  // 作品特性に応じたズーム上限（未指定 = 600%、屏風 = 800%）。不正値は既定へ戻す。
  const maxScale = isFiniteNumber(maxScaleProp)
    ? clamp(maxScaleProp, FALLBACK_MIN_SCALE, HARD_MAX_SCALE)
    : MAX_SCALE;

  // スマホ縦・TB縦は手動解除（× / Escape / トグル）。PC・横はピンチ/ホイールで自動復帰。
  // 縦画面（<=1023: スマホ＋TB）は fit×0.5 まで縮小可。
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);
  const [isTabletViewport, setIsTabletViewport] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mqPhone = window.matchMedia("(max-width: 767px)");
    const mqTablet = window.matchMedia(
      "(min-width: 768px) and (max-width: 1023px)"
    );
    const sync = () => {
      setIsNarrowViewport(Boolean(mqPhone.matches));
      setIsTabletViewport(Boolean(mqTablet.matches));
    };
    sync();
    mqPhone.addEventListener?.("change", sync);
    mqTablet.addEventListener?.("change", sync);
    return () => {
      mqPhone.removeEventListener?.("change", sync);
      mqTablet.removeEventListener?.("change", sync);
    };
  }, []);
  const isDesktopLandscape =
    orientation === "landscape" && !isNarrowViewport && !isTabletViewport;
  const manualExitOnly =
    Boolean(linkedFullscreen) ||
    (orientation === "portrait" && (isNarrowViewport || isTabletViewport)) ||
    orientation === "landscape";
  const manualExitOnlyRef = useRef(manualExitOnly);
  manualExitOnlyRef.current = manualExitOnly;

  const [isZoomed, setIsZoomed] = useState(false);
  const [focusRevision, setFocusRevision] = useState(0);
  const [scale, setScale] = useState(DEFAULT_SCALE);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  const zoomRef = useRef(null); // .layer（wheel ネイティブ登録・イベント委譲先）
  const stageRef = useRef(null); // .stage（可視ビューポート実寸）
  const stripRef = useRef(null); // .strip（画像帯 = コンテンツ実寸）
  const dragRef = useRef(null);
  const isZoomedRef = useRef(false);
  const scaleRef = useRef(DEFAULT_SCALE);
  const panRef = useRef({ x: 0, y: 0 });
  // 拡大開始時に基準とするカーソル座標（viewport 座標）と初期倍率。null なら中央基準
  const focusPointRef = useRef({
    x: null,
    y: null,
    scale: DEFAULT_SCALE,
    centerAtFocus: false,
    alignMode: "none",
  });
  // 直近のカーソル位置（+/- ボタン・ホイールでのズーム基準）
  const cursorRef = useRef({ x: null, y: null });
  // ダブルクリック判定（拡大中にダブルクリックで横スクロールへ戻す）
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });
  // タッチ（SP）: 1本指パン / 2本指ピンチの進行状態
  const touchRef = useRef({
    mode: null, // null | "pan" | "pinch"
    lastX: 0,
    lastY: 0,
    startDist: 0,
    startScale: DEFAULT_SCALE,
    prevCenterX: 0,
    prevCenterY: 0,
    peakScale: DEFAULT_SCALE, // このジェスチャで到達した最大倍率（ピンチイン復帰判定）
    exited: false, // 等倍へ復帰済み（指を離すまで再進入しない）
  });

  // ダブルタップ（全画面切替）は毎レンダー再生成されるため ref 経由で最新版を参照する
  const onDoubleTapRef = useRef(onDoubleTap);
  onDoubleTapRef.current = onDoubleTap;

  // ステージ寸法の計測元を entry-container（containerRef）へ統一する。
  // ZoomLayer の .stage は entry-container と同寸法のため、マウント有無に依存しない
  // containerRef を正本とし、ブリッジ側の計測と食い違わないようにする。
  const resolveStageEl = useCallback(
    () => containerRef?.current || stageRef.current,
    [containerRef]
  );

  // フィット倍率（縦幅・横幅カバー）。一覧性のため最小倍率はこれの 50% まで許可する。
  // （改修Bで収集枚数を動的化しても、巻頭・巻末や極端な狭幅では不足しうるため）。
  const getFitScale = useCallback(() => {
    const stage = resolveStageEl();
    const strip = stripRef.current;
    if (!stage || !strip) return FALLBACK_MIN_SCALE;
    const stageH = stage.clientHeight || 0;
    const stageW = stage.clientWidth || 0;
    const contentH = strip.offsetHeight || 0;
    const contentW = strip.offsetWidth || 0;
    if (!stageH || !contentH) return FALLBACK_MIN_SCALE;
    const heightFit = stageH / contentH;
    const widthFit = contentW > 0 ? stageW / contentW : FALLBACK_MIN_SCALE;
    return clamp(
      Math.max(FALLBACK_MIN_SCALE, heightFit, widthFit),
      FALLBACK_MIN_SCALE,
      maxScale
    );
  }, [maxScale, resolveStageEl]);

  // スマホ縦・TB縦: fit の約 50% まで縮小可（自動解除なし）。それ以外: 等倍が下限。
  const getMinScale = useCallback(() => {
    return Math.max(0.1, getFitScale() * 0.5);
  }, [getFitScale]);

  // scale 倍時の可動域（transform-origin: center center 前提）。
  // 未マウント / 未実測（幅 0）は「可動域 0」ではなく null（未知）を返し、
  // 呼び出し側で pan を温存できるようにする。
  const getPanBounds = useCallback((nextScale) => {
    const stage = resolveStageEl();
    const strip = stripRef.current;
    if (!stage || !strip) return null;
    const stageW = stage.clientWidth || 0;
    const stageH = stage.clientHeight || 0;
    const contentW = strip.offsetWidth || 0;
    const contentH = strip.offsetHeight || 0;
    if (!(stageW > 0) || !(contentW > 0)) return null;
    return computePanBoundsPx(
      contentW,
      contentH,
      stageW,
      stageH,
      nextScale
    );
  }, [resolveStageEl]);

  const clampPan = useCallback(
    (nextX, nextY, nextScale) => {
      const x = isFiniteNumber(nextX) ? nextX : 0;
      const y = isFiniteNumber(nextY) ? nextY : 0;
      const stage = resolveStageEl();
      const strip = stripRef.current;
      if (!stage || !strip) return [x, y];
      const stageW = stage.clientWidth || 0;
      const stageH = stage.clientHeight || 0;
      const contentW = strip.offsetWidth || 0;
      const contentH = strip.offsetHeight || 0;
      const { panX, panY } = clampPanPx(
        x,
        y,
        contentW,
        contentH,
        stageW,
        stageH,
        nextScale
      );
      return [panX, panY];
    },
    [resolveStageEl]
  );

  // --- ズーム中 自動パン再生 -----------------------------------------------
  // SNSショート風の「流し見」用の自動パン再生は useZoomAutoplay へ分離。
  const {
    isAutoPlaying: isZoomPlaying,
    toggleAutoPlay: toggleZoomPlay,
    stopAutoPlay: stopZoomPlay,
  } = useZoomAutoplay({
    isZoomedRef,
    isLtrRef,
    scaleRef,
    panRef,
    clampPan,
    setPanX,
    setPanY,
  });

  // --- Android Chrome ラスタ固着対策 / 遷移 DOM 同期 ---
  const {
    isAnimatingTransition,
    endProgrammaticTransition,
    beginProgrammaticTransition,
    clearRasterSession,
    requestRasterRefresh,
    beginRasterSession,
    endRasterSession,
  } = useZoomRasterRefresh({ stripRef, isZoomed });

  // scale と pan を同時に確定へ反映する（NaN / 極端値・可動域を常に補正）
  const commitScale = useCallback(
    (nextScale, nextX, nextY) => {
      const raw = isFiniteNumber(nextScale) ? nextScale : DEFAULT_SCALE;
      const safeScale = clamp(raw, getMinScale(), maxScale);
      const [x, y] = clampPan(nextX, nextY, safeScale);
      scaleRef.current = safeScale;
      panRef.current = { x, y };
      setScale(safeScale);
      setPanX(x);
      setPanY(y);
      // 確定直後に再ラスタライズを促す（Android Chrome の等倍テクスチャ固着対策）
      requestRasterRefresh();
      return safeScale;
    },
    [clampPan, getMinScale, maxScale, requestRasterRefresh]
  );

  const applyScale = useCallback(
    (nextScale) => {
      const prevX = panRef.current.x;
      const result = commitScale(nextScale, panRef.current.x, panRef.current.y);
      const nextX = panRef.current.x;
      if (Math.abs(nextX - prevX) > 30) {
      }
      return result;
    },
    [commitScale, getPanBounds]
  );

  // スライス窓の入替後（DOM 幅更新後）に、可動域へクランプしつつ pan を直接確定する。
  // useEmakiZoomBridge が窓スライド時の相殺補正をこの関数で適用する。
  const applyPan = useCallback(
    (nextX, nextY) => {
      const prevX = panRef.current.x;
      const [x, y] = clampPan(nextX, nextY, scaleRef.current);
      if (Math.abs(x - prevX) > 30) {
      }
      panRef.current = { x, y };
      setPanX(x);
      setPanY(y);
      return [x, y];
    },
    [clampPan, getPanBounds]
  );

  // カーソル位置（clientX / clientY）を固定したまま拡大縮小する。
  // transform-origin を動かす代わりに pan を逆算し、カーソル直下のコンテンツ座標を保つ。
  const applyScaleAtPoint = useCallback(
    (nextScale, focusX, focusY) => {
      const raw = isFiniteNumber(nextScale) ? nextScale : DEFAULT_SCALE;
      const targetScale = clamp(raw, getMinScale(), maxScale);
      // 基準点は entry-container（containerRef）を正本とする。
      const stage = resolveStageEl();
      if (!stage) {
        return commitScale(targetScale, panRef.current.x, panRef.current.y);
      }
      const rect = stage.getBoundingClientRect();
      const originX = rect.left + rect.width / 2;
      const originY = rect.top + rect.height / 2;
      const fx = isFiniteNumber(focusX) ? focusX : originX;
      const fy = isFiniteNumber(focusY) ? focusY : originY;
      const prevScale =
        isFiniteNumber(scaleRef.current) && scaleRef.current > 0
          ? scaleRef.current
          : 1;
      const prevX = panRef.current.x;
      const { panX: nextX, panY: nextY } = computePanForScaleAtClientPoint({
        prevPanX: panRef.current.x,
        prevPanY: panRef.current.y,
        prevScale,
        nextScale: targetScale,
        focusClientX: fx,
        focusClientY: fy,
        originClientX: originX,
        originClientY: originY,
      });
      const result = commitScale(targetScale, nextX, nextY);
      const committedX = panRef.current.x;
      if (Math.abs(committedX - prevX) > 30) {
      }
      return result;
    },
    [commitScale, resolveStageEl, getMinScale, maxScale, getPanBounds]
  );

  const resetZoom = useCallback(() => {
    stopZoomPlay();
    isZoomedRef.current = false;
    setIsZoomed(false);
    scaleRef.current = DEFAULT_SCALE;
    panRef.current = { x: 0, y: 0 };
    focusPointRef.current = {
      x: null,
      y: null,
      scale: DEFAULT_SCALE,
      centerAtFocus: false,
      alignMode: "none",
    };
    lastTapRef.current = { time: 0, x: 0, y: 0 };
    setScale(DEFAULT_SCALE);
    setPanX(0);
    setPanY(0);
    dragRef.current = null;
    touchRef.current.mode = null;
    touchRef.current.startDist = 0;
    // 等倍復帰: 指を離すまでピンチで再進入しない
    touchRef.current.exited = true;
    // ラスタセッションを終了し、未実行の再ラスタライズ予約を破棄する
    clearRasterSession();
    endProgrammaticTransition();
  }, [clearRasterSession, endProgrammaticTransition, stopZoomPlay]);

  // focusX / focusY（clientX / clientY）を渡すと、その点を基準に拡大を開始する。
  // initialPanX: article の表示中心とオーバーレイ strip 中心が指す内容の差分（P1）。
  //   コンテンツ座標系の値で受け取り、スクリーン px へは開始倍率を乗じて変換する
  //   （translate は scale の外側で適用されるため、倍率を掛けないと突入直後に位置が飛ぶ）。
  // 実測前の初期フレームは補正済みパンで描画し、レイアウト確定後の
  // useLayoutEffect でカーソル基準の倍率・パンへ（ペイント前に）補正する。
  const openZoom = useCallback(
    (focusX, focusY, initialPanX, initialScale, initialPanY, alignMode) => {
      if (isZoomedRef.current) return;
      // 先に pan/scale を確定してから isZoomed を立てる。
      // （レイヤーは isZoomed=true で初描画されるため、未初期化値の描画＝ちらつきを防ぐ）
      // initialScale: ボタン/ダブルクリックは既定倍率、ピンチ/ホイールは等倍から開始する
      const startScale = isFiniteNumber(initialScale)
        ? clamp(initialScale, FALLBACK_MIN_SCALE, maxScale)
        : DEFAULT_SCALE;
      const centerAtFocus =
        isFiniteNumber(focusX) && isFiniteNumber(focusY);
      const entryAlignMode =
        alignMode === "scroll" || alignMode === "client" || alignMode === "none"
          ? alignMode
          : centerAtFocus
            ? "client"
            : "scroll";
      focusPointRef.current = {
        x: isFiniteNumber(focusX) ? focusX : null,
        y: isFiniteNumber(focusY) ? focusY : null,
        scale: startScale,
        centerAtFocus,
        alignMode: entryAlignMode,
      };
      const initialPan =
        (isFiniteNumber(initialPanX) ? initialPanX : 0) * startScale;
      const initialPanScreenY =
        (isFiniteNumber(initialPanY) ? initialPanY : 0) * startScale;
      scaleRef.current = startScale;
      panRef.current = { x: initialPan, y: initialPanScreenY };
      setScale(startScale);
      setPanX(initialPan);
      setPanY(initialPanScreenY);
      // 実測後（useLayoutEffect・ペイント前）にカーソル基準の最終倍率・パンへ補正する
      isZoomedRef.current = true;
      setIsZoomed(true);
      setFocusRevision((r) => r + 1);
      beginProgrammaticTransition();
      if (typeof onOpen === "function") onOpen();
    },
    [beginProgrammaticTransition, onOpen, maxScale]
  );

  const zoomIn = useCallback(() => {
    endProgrammaticTransition();
    return applyScaleAtPoint(
      scaleRef.current + ZOOM_STEP,
      cursorRef.current.x,
      cursorRef.current.y
    );
  }, [applyScaleAtPoint, endProgrammaticTransition]);
  const zoomOut = useCallback(() => {
    endProgrammaticTransition();
    const applied = applyScaleAtPoint(
      scaleRef.current - ZOOM_STEP,
      cursorRef.current.x,
      cursorRef.current.y
    );

    return applied;
  }, [applyScaleAtPoint, endProgrammaticTransition, getMinScale, resetZoom]);

  // 右下ズームボタン: 等倍（FALLBACK_MIN_SCALE）⇔ 既定倍率（DEFAULT_SCALE）をトグルする。
  // focusX / focusY 未指定なら表示中央基準で拡大する。
  const toggleZoom = useCallback(
    (focusX, focusY) => {
      if (isZoomedRef.current) {
        resetZoom();
        return;
      }
      if (typeof requestZoomRef?.current === "function") {
        requestZoomRef.current(focusX, focusY, DEFAULT_SCALE);
      }
    },
    [requestZoomRef, resetZoom]
  );

  // ズーム進入直後（ref 実測後・ペイント前）にカーソル基準の初期倍率・パンを確定する。
  // applyScale* を deps に入れない: portrait の vh 変更で getFitScale が揺れると
  // 初期 focusScale へ巻き戻り、見た目上ズーム UI が消えたように見えるため。
  useLayoutEffect(() => {
    if (!isZoomed) return undefined;
    const { x, y, scale: focusScale, centerAtFocus } =
      focusPointRef.current;
    const focusAtCursor =
      centerAtFocus &&
      Number.isFinite(x) &&
      Number.isFinite(y);
    endProgrammaticTransition();
    const layoutBranch = focusAtCursor ? "applyScaleAtPoint" : "applyScale";
    if (focusAtCursor) {
      applyScaleAtPoint(focusScale, x, y);
    } else {
      applyScale(focusScale);
    }
    // レイアウト確定直後の実測で可動域が変わっていた場合に 1 回だけ再クランプする
    const rafId = requestAnimationFrame(() => {
      if (!isZoomedRef.current) return;
      endProgrammaticTransition();
      if (focusAtCursor) {
        applyScaleAtPoint(scaleRef.current, x, y);
      } else {
        applyScale(scaleRef.current);
      }
      const strip = stripRef.current;
      const stage = resolveStageEl();
    });
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focusRevision / isZoomed のみで再実行
  }, [isZoomed, focusRevision]);

  // リサイズ / 向き変更 / コメンタリーバー高さ変化で可動域が変わるため再補正
  // （現在倍率を維持してクランプのみ）。window.resize に加え ResizeObserver で追従。
  useEffect(() => {
    if (!isZoomed) return undefined;
    const onResize = () => {
      requestAnimationFrame(() => {
        if (isZoomedRef.current) applyScaleAtPoint(scaleRef.current, cursorRef.current.x, cursorRef.current.y);
      });
    };
    window.addEventListener("resize", onResize);
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      const stageEl = resolveStageEl();
      if (stageEl) ro.observe(stageEl);
      if (stripRef.current) ro.observe(stripRef.current);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [isZoomed, applyScale, resolveStageEl]);

  // Escape キーでズーム解除（背後の UI へ伝播させない）
  useEffect(() => {
    if (!isZoomed) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      resetZoom();
      if (typeof onExplicitZoomDismiss === "function") onExplicitZoomDismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomed, resetZoom, onExplicitZoomDismiss]);

  // ホイール（Ctrl/⌘+ホイール / ズーム中のホイール）は useZoomWheelZoom へ分離。
  useZoomWheelZoom({
    containerRef,
    isPausedRef,
    zoomRef,
    isZoomedRef,
    scaleRef,
    requestZoomRef,
    cursorRef,
    focusPointRef,
    manualExitOnlyRef,
    stopZoomPlay,
    endProgrammaticTransition,
    beginRasterSession,
    endRasterSession,
    getMinScale,
    applyScaleAtPoint,
    resetZoom,
    onWheelZoomEnter,
  });

  // 1本指パン / 2本指ピンチのタッチジェスチャは useZoomTouchGestures へ分離。
  useZoomTouchGestures({
    containerRef,
    touchRef,
    isZoomedRef,
    scaleRef,
    panRef,
    requestZoomRef,
    cursorRef,
    lastTapRef,
    focusPointRef,
    onDoubleTapRef,
    manualExitOnlyRef,
    stopZoomPlay,
    endProgrammaticTransition,
    beginRasterSession,
    endRasterSession,
    getMinScale,
    maxScale,
    clampPan,
    applyScaleAtPoint,
    resetZoom,
    setPanX,
    setPanY,
  });

  const pointerHandlers = useZoomPointerHandlers({
    dragRef,
    cursorRef,
    lastTapRef,
    stopZoomPlay,
    endProgrammaticTransition,
    resetZoom,
    beginRasterSession,
    endRasterSession,
    clampPan,
    scaleRef,
    panRef,
    setPanX,
    setPanY,
  });

  return {
    isZoomed,
    isAnimatingTransition,
    isZoomPlaying,
    scale,
    panX,
    panY,
    zoomRef,
    stageRef,
    stripRef,
    openZoom,
    resetZoom,
    zoomIn,
    zoomOut,
    toggleZoom,
    applyPan,
    toggleZoomPlay,
    stopZoomPlay,
    handlers: pointerHandlers,
  };
}
