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
  panDeltaToCenterClientFocus,
} from "@/libs/viewer/emakiCameraEngine";

const DEFAULT_SCALE = 2;
// ズーム上限。屏風は 800%、細密画（洛中洛外図等）は 1200〜1600% まで拡張可能。
const MAX_SCALE = 6;
const HARD_MAX_SCALE = 16; // maxScale prop の安全上限（細密画向けに 1600% まで許容）
const ZOOM_STEP = 0.2;
const WHEEL_ZOOM_RATE = 0.002;
const FALLBACK_MIN_SCALE = 1; // 等倍（これ以下は通常スクロールへ復帰）
// ピンチイン / ホイール縮小が等倍まで戻ったときの復帰判定閾値
const MIN_SCALE_EPSILON = 0.001;
// ジェスチャ中に一度でもこの値以上まで拡大した場合のみ「ピンチイン復帰」を有効にする
// （等倍で始まるピンチアウト開始直後に誤って即復帰しないためのガード）
const PINCH_PEAK_EPSILON = 0.05;
const PROGRAMMATIC_TRANSITION_MS = 550;
// ズーム中 自動パン再生の基準速度（等倍時 px/秒）。倍率で除算して体感速度を一定に保つ
const ZOOM_AUTOPLAY_BASE_SPEED = 42;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);
// コメンタリーバー内ジェスチャはパン／ズームの対象外（React stopPropagation は
// ルート委譲のため entry-container のネイティブリスナーを止められない）
const isCommentaryBarTarget = (target) =>
  Boolean(target?.closest?.("[data-commentary-bar]"));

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
  const manualExitOnly =
    (orientation === "portrait" && (isNarrowViewport || isTabletViewport)) ||
    (orientation === "landscape" && isNarrowViewport);
  const manualExitOnlyRef = useRef(manualExitOnly);
  manualExitOnlyRef.current = manualExitOnly;

  const [isZoomed, setIsZoomed] = useState(false);
  const [focusRevision, setFocusRevision] = useState(0);
  const [scale, setScale] = useState(DEFAULT_SCALE);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isAnimatingTransition, setIsAnimatingTransition] = useState(false);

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
    if (manualExitOnly) return Math.max(0.1, getFitScale() * 0.5);
    return FALLBACK_MIN_SCALE;
  }, [getFitScale, manualExitOnly]);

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
  // SNSショート風の「流し見」用に、可動域の終端まで横方向へ滑らかにパンする。
  // 速度は現在倍率で除算し、拡大しても体感速度が一定になるよう補正する。
  const [isZoomPlaying, setIsZoomPlaying] = useState(false);
  const isZoomPlayingRef = useRef(false);
  const zoomPlayRafRef = useRef(0);
  const zoomPlayLastTsRef = useRef(0);

  const stopZoomPlay = useCallback(() => {
    isZoomPlayingRef.current = false;
    setIsZoomPlaying(false);
    zoomPlayLastTsRef.current = 0;
    if (zoomPlayRafRef.current) {
      cancelAnimationFrame(zoomPlayRafRef.current);
      zoomPlayRafRef.current = 0;
    }
  }, []);

  const startZoomPlay = useCallback(() => {
    if (isZoomPlayingRef.current || !isZoomedRef.current) return;
    isZoomPlayingRef.current = true;
    setIsZoomPlaying(true);
    zoomPlayLastTsRef.current = 0;

    const loop = (ts) => {
      if (!isZoomPlayingRef.current) return;
      const last = zoomPlayLastTsRef.current || ts;
      zoomPlayLastTsRef.current = ts;
      // タブ復帰などで dt が跳ねても 1 フレーム相当に丸める
      const dt = Math.min(Math.max(ts - last, 0), 64) / 1000;
      const currentScale =
        isFiniteNumber(scaleRef.current) && scaleRef.current > 0
          ? scaleRef.current
          : 1;
      // LTR: 左方向（panX 減少） / RTL: 右方向（panX 増加）
      const dir = isLtrRef.current ? -1 : 1;
      const targetX =
        panRef.current.x +
        dir * (ZOOM_AUTOPLAY_BASE_SPEED / currentScale) * dt;
      const [x, y] = clampPan(targetX, panRef.current.y, scaleRef.current);
      panRef.current = { x, y };
      setPanX(x);
      setPanY(y);
      // 可動域の終端に到達（要求値と実値がズレた）ら自動停止
      if (Math.abs(x - targetX) > 0.5) {
        stopZoomPlay();
        return;
      }
      zoomPlayRafRef.current = requestAnimationFrame(loop);
    };

    zoomPlayRafRef.current = requestAnimationFrame(loop);
  }, [clampPan, stopZoomPlay]);

  const toggleZoomPlay = useCallback(() => {
    if (isZoomPlayingRef.current) {
      stopZoomPlay();
      return;
    }
    startZoomPlay();
  }, [startZoomPlay, stopZoomPlay]);

  // --- Android Chrome ラスタ固着対策 -------------------------------------------
  // 拡大時にコンポジタが等倍テクスチャを保持したまま GPU で引き伸ばす現象
  // （ラスタ固着）への対策。操作セッション中だけ will-change: transform を strip へ
  // 付与して合成レイヤーを作り直させ、確定時にサブピクセルの transform 変化を与えて
  // 現在倍率での再ラスタライズを強制する。
  // 常時付与は iOS WebKit の固着・GPU メモリ圧迫を招くため行わない。
  const rasterActiveRef = useRef(false); // ピンチ / ドラッグ / ホイール継続中
  const rasterStagingRafRef = useRef(0);
  const rasterRestoreRafRef = useRef(0);
  const rasterPendingRef = useRef(null); // { base, nudged } 一時的なサブピクセル変化
  const wheelSettleTimerRef = useRef(0);
  const transitionTimerRef = useRef(0);

  const syncStripTransitionDom = useCallback((enabled) => {
    const strip = stripRef.current;
    if (!strip) return;
    if (enabled) {
      strip.setAttribute("data-animate-transition", "true");
    } else {
      strip.removeAttribute("data-animate-transition");
    }
  }, []);

  const endProgrammaticTransition = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = 0;
    }
    setIsAnimatingTransition(false);
    syncStripTransitionDom(false);
  }, [syncStripTransitionDom]);

  const beginProgrammaticTransition = useCallback(() => {
    setIsAnimatingTransition(true);
    syncStripTransitionDom(true);
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => {
      transitionTimerRef.current = 0;
      setIsAnimatingTransition(false);
      syncStripTransitionDom(false);
    }, PROGRAMMATIC_TRANSITION_MS);
  }, [syncStripTransitionDom]);

  // 未実行のサブピクセル変化を即座に戻す（復元予約も破棄）
  const flushRasterNudge = useCallback(() => {
    const pending = rasterPendingRef.current;
    const el = stripRef.current;
    if (pending && el && el.style.transform === pending.nudged) {
      el.style.transform = pending.base;
    }
    rasterPendingRef.current = null;
    cancelAnimationFrame(rasterStagingRafRef.current);
    rasterStagingRafRef.current = 0;
    cancelAnimationFrame(rasterRestoreRafRef.current);
  }, []);

  // transform へ微小なスケール変化（+0.01%）を与える（肉眼では不可視・レイアウト影響なし）。
  // 平行移動だけではコンポジタのテクスチャ解像度が再計算されないため、
  // ラスタスケールの再計算を誘発する scale の変化を用いる。
  // React の再レンダーで transform が更新済みの場合は触らない。
  const applyRasterNudge = useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const base = strip.style.transform;
    if (!base) return;
    const nudged = `${base} scale(1.0001)`;
    strip.style.transform = nudged;
    rasterPendingRef.current = { base, nudged };
    rasterRestoreRafRef.current = requestAnimationFrame(() => {
      const target = stripRef.current;
      const pending = rasterPendingRef.current;
      rasterPendingRef.current = null;
      if (!target || !pending) return;
      if (target.style.transform === pending.nudged) {
        target.style.transform = pending.base;
      }
      // ジェスチャ継続中でなければ合成レイヤーを解放する
      if (!rasterActiveRef.current) target.style.willChange = "";
    });
  }, []);

  // 二重 rAF: React の再レンダー（transform 反映）後にサブピクセル変化を与え、
  // コンポジタにキャッシュ破棄 → 現在倍率での再ラスタライズを行わせる。
  const scheduleRasterRefresh = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    el.style.willChange = "transform";
    flushRasterNudge();
    rasterStagingRafRef.current = requestAnimationFrame(() => {
      rasterStagingRafRef.current = requestAnimationFrame(() => {
        rasterStagingRafRef.current = 0;
        applyRasterNudge();
      });
    });
  }, [applyRasterNudge, flushRasterNudge]);

  // ジェスチャ中の連続 commit では nudge 実行中をスキップして間引く
  const requestRasterRefresh = useCallback(() => {
    if (rasterStagingRafRef.current || rasterPendingRef.current) return;
    scheduleRasterRefresh();
  }, [scheduleRasterRefresh]);

  // ジェスチャ開始: セッション中は will-change を維持して再ラスタライズを促す
  const beginRasterSession = useCallback(() => {
    rasterActiveRef.current = true;
    const el = stripRef.current;
    if (el) el.style.willChange = "transform";
  }, []);

  // ジェスチャ終了: 最終倍率で再ラスタライズしてから will-change を外す
  const endRasterSession = useCallback(() => {
    rasterActiveRef.current = false;
    scheduleRasterRefresh();
  }, [scheduleRasterRefresh]);

  // アンマウント時: 予約中の再ラスタライズとホイール停止タイマーを破棄
  useEffect(
    () => () => {
      cancelAnimationFrame(rasterStagingRafRef.current);
      cancelAnimationFrame(rasterRestoreRafRef.current);
      cancelAnimationFrame(zoomPlayRafRef.current);
      if (wheelSettleTimerRef.current) clearTimeout(wheelSettleTimerRef.current);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    },
    []
  );

  useLayoutEffect(() => {
    syncStripTransitionDom(isAnimatingTransition);
  }, [isAnimatingTransition, isZoomed, syncStripTransitionDom]);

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
    (nextScale) => commitScale(nextScale, panRef.current.x, panRef.current.y),
    [commitScale]
  );

  // スライス窓の入替後（DOM 幅更新後）に、可動域へクランプしつつ pan を直接確定する。
  // useEmakiZoomBridge が窓スライド時の相殺補正をこの関数で適用する。
  const applyPan = useCallback(
    (nextX, nextY) => {
      const [x, y] = clampPan(nextX, nextY, scaleRef.current);
      panRef.current = { x, y };
      setPanX(x);
      setPanY(y);
      return [x, y];
    },
    [clampPan]
  );

  // カーソル位置（clientX / clientY）を固定したまま拡大縮小する。
  // transform-origin を動かす代わりに pan を逆算し、カーソル直下のコンテンツ座標を保つ。
  const applyScaleAtPoint = useCallback(
    (nextScale, focusX, focusY) => {
      const raw = isFiniteNumber(nextScale) ? nextScale : DEFAULT_SCALE;
      const targetScale = clamp(raw, getMinScale(), maxScale);
      // 基準点は entry-container（containerRef）を正本とする。
      const stage = resolveStageEl();
      if (!stage || !isFiniteNumber(focusX) || !isFiniteNumber(focusY)) {
        return commitScale(targetScale, panRef.current.x, panRef.current.y);
      }
      const rect = stage.getBoundingClientRect();
      const stripRect = stripRef.current?.getBoundingClientRect();
      const originX = stripRect
        ? stripRect.left + stripRect.width / 2 - panRef.current.x
        : rect.left + rect.width / 2;
      const originY = stripRect
        ? stripRect.top + stripRect.height / 2 - panRef.current.y
        : rect.top + rect.height / 2;
      const prevScale =
        isFiniteNumber(scaleRef.current) && scaleRef.current > 0
          ? scaleRef.current
          : 1;
      const { panX: nextX, panY: nextY } = computePanForScaleAtClientPoint({
        prevPanX: panRef.current.x,
        prevPanY: panRef.current.y,
        prevScale,
        nextScale: targetScale,
        focusClientX: focusX,
        focusClientY: focusY,
        originClientX: originX,
        originClientY: originY,
      });
      return commitScale(targetScale, nextX, nextY);
    },
    [commitScale, resolveStageEl, getMinScale, maxScale]
  );

  // 指定 viewport 座標がステージ中央に来るよう pan を確定する（スポット着地向け）
  const applyScaleCenteringFocus = useCallback(
    (nextScale, focusX, focusY) => {
      const raw = isFiniteNumber(nextScale) ? nextScale : DEFAULT_SCALE;
      const targetScale = clamp(raw, getMinScale(), maxScale);
      const stage = resolveStageEl();
      if (!stage || !isFiniteNumber(focusX) || !isFiniteNumber(focusY)) {
        return commitScale(targetScale, panRef.current.x, panRef.current.y);
      }
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const { panX: nextX, panY: nextY } = panDeltaToCenterClientFocus(
        panRef.current.x,
        panRef.current.y,
        focusX,
        focusY,
        cx,
        cy
      );
      return commitScale(targetScale, nextX, nextY);
    },
    [commitScale, resolveStageEl, getMinScale, maxScale]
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
    rasterActiveRef.current = false;
    flushRasterNudge();
    if (stripRef.current) stripRef.current.style.willChange = "";
    endProgrammaticTransition();
  }, [endProgrammaticTransition, flushRasterNudge, stopZoomPlay]);

  // focusX / focusY（clientX / clientY）を渡すと、その点を基準に拡大を開始する。
  // initialPanX: article の表示中心とオーバーレイ strip 中心が指す内容の差分（P1）。
  //   コンテンツ座標系の値で受け取り、スクリーン px へは開始倍率を乗じて変換する
  //   （translate は scale の外側で適用されるため、倍率を掛けないと突入直後に位置が飛ぶ）。
  // 実測前の初期フレームは補正済みパンで描画し、レイアウト確定後の
  // useLayoutEffect でカーソル基準の倍率・パンへ（ペイント前に）補正する。
  const openZoom = useCallback(
    (focusX, focusY, initialPanX, initialScale, initialPanY) => {
      // 先に pan/scale を確定してから isZoomed を立てる。
      // （レイヤーは isZoomed=true で初描画されるため、未初期化値の描画＝ちらつきを防ぐ）
      // initialScale: ボタン/ダブルクリックは既定倍率、ピンチ/ホイールは等倍から開始する
      const startScale = isFiniteNumber(initialScale)
        ? clamp(initialScale, FALLBACK_MIN_SCALE, maxScale)
        : DEFAULT_SCALE;
      const centerAtFocus =
        isFiniteNumber(focusX) && isFiniteNumber(focusY);
      focusPointRef.current = {
        x: isFiniteNumber(focusX) ? focusX : null,
        y: isFiniteNumber(focusY) ? focusY : null,
        scale: startScale,
        centerAtFocus,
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
    if (
      !manualExitOnlyRef.current &&
      applied <= getMinScale() + MIN_SCALE_EPSILON
    ) {
      resetZoom();
      return FALLBACK_MIN_SCALE;
    }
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
    const { x, y, scale: focusScale, centerAtFocus } = focusPointRef.current;
    if (centerAtFocus) {
      applyScaleCenteringFocus(focusScale, x, y);
    } else {
      applyScaleAtPoint(focusScale, x, y);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focusRevision / isZoomed のみで再実行
  }, [isZoomed, focusRevision]);

  // リサイズ / 向き変更 / コメンタリーバー高さ変化で可動域が変わるため再補正
  // （現在倍率を維持してクランプのみ）。window.resize に加え ResizeObserver で追従。
  useEffect(() => {
    if (!isZoomed) return undefined;
    const onResize = () => applyScale(scaleRef.current);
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
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomed, resetZoom]);

  // ホイール / タッチ（SP・TB）: entry-container へ常時ネイティブ登録する。
  // ZoomLayer は isZoomed のときだけ描画されるため、レイヤー単体では
  // 「通常スクロール → ピンチ/ホイールでシームレスにズームへ」を拾えない。
  //  - 2本指ピンチアウト（タッチ）: 触れた瞬間に等倍でズーム状態へ入る（モードレス移行）
  //  - 2本指ピンチイン: 等倍まで縮小した時点で通常スクロール状態へ自動復帰
  //  - Ctrl/⌘ + ホイール（トラックパッドのピンチ）: カーソル位置基準で拡大
  //  - ズーム中のホイール: カーソル位置基準で拡大縮小
  //  通常のホイール回転は横スクロール（article のハンドラ）へ委ねる。
  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return undefined;

    const onWheel = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isPausedRef.current) return;
      if (isCommentaryBarTarget(event.target)) return;
      // ポラロイドモーダル等の外部ダイアログ内操作のみを除外（自前の ZoomLayer は除外しない）
      const dialogEl = event.target.closest?.('[role="dialog"], [aria-modal="true"]');
      if (dialogEl && !zoomRef.current?.contains(dialogEl) && !event.target.closest?.('[data-zoom-layer="true"]')) {
        return;
      }

      const zooming = isZoomedRef.current;
      const isModifierZoom = Boolean(event.ctrlKey || event.metaKey);

      // ピンチ相当（Ctrl/⌘+wheel）またはズーム中の操作は、deltaY の有無に関わらず先頭でブラウザズームを即時抑止
      if (zooming || isModifierZoom) {
        event.stopPropagation();
        event.preventDefault();
      } else {
        return;
      }

      if (!event.deltaY) return;
      // ユーザーの明示操作が入ったら自動パン再生は止める
      stopZoomPlay();
      // Firefox 等の deltaMode（1: line, 2: page）を px 相当へ正規化
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      const delta = event.deltaY * unit;
      cursorRef.current = { x: event.clientX, y: event.clientY };
      if (!zooming) {
        // 等倍以下へ縮小する向きではズーム状態へ入らない
        if (delta >= 0) return;
        if (typeof requestZoomRef?.current === "function") {
          requestZoomRef.current(
            event.clientX,
            event.clientY,
            FALLBACK_MIN_SCALE
          );
        }
      }
      endProgrammaticTransition();
      // ズーム操作セッション: ホイールが止まるまで will-change を維持する
      beginRasterSession();
      if (wheelSettleTimerRef.current) clearTimeout(wheelSettleTimerRef.current);
      wheelSettleTimerRef.current = setTimeout(() => {
        wheelSettleTimerRef.current = 0;
        endRasterSession();
      }, 160);
      const next = scaleRef.current - delta * WHEEL_ZOOM_RATE;
      focusPointRef.current = {
        x: event.clientX,
        y: event.clientY,
        scale: next,
      };
      const applied = applyScaleAtPoint(next, event.clientX, event.clientY);
      // 縮小で下限付近に達したら通常スクロールへ復帰（スマホ縦は手動のみ）
      if (
        !manualExitOnlyRef.current &&
        delta > 0 &&
        applied <= getMinScale() + MIN_SCALE_EPSILON
      ) {
        resetZoom();
      }
    };

    const onTouchStart = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) return;
      if (event.target.closest?.("button, a, [role='button']")) return;
      const touches = event.touches;
      const t = touchRef.current;
      // 指の操作開始で自動パン再生は止める
      stopZoomPlay();
      if (touches.length >= 2) {
        endProgrammaticTransition();
        const [a, b] = [touches[0], touches[1]];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const cx = (a.clientX + b.clientX) / 2;
        const cy = (a.clientY + b.clientY) / 2;
        t.exited = false;
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        // モードレス移行: 触れた瞬間に等倍でズーム状態へ入る
        if (
          !isZoomedRef.current &&
          typeof requestZoomRef?.current === "function"
        ) {
          requestZoomRef.current(cx, cy, FALLBACK_MIN_SCALE);
        }
        t.mode = "pinch";
        t.startDist = dist > 0 ? dist : 1;
        t.startScale = scaleRef.current;
        t.peakScale = scaleRef.current;
        t.prevCenterX = cx;
        t.prevCenterY = cy;
        cursorRef.current = { x: cx, y: cy };
        // ピンチ中は will-change を維持して再ラスタライズを促す
        beginRasterSession();
        event.preventDefault();
        return;
      }
      if (touches.length === 1) {
        const p = touches[0];
        cursorRef.current = { x: p.clientX, y: p.clientY };
        const now = Date.now();
        const prev = lastTapRef.current;
        const isDoubleTap =
          now - prev.time < 320 &&
          Math.abs(p.clientX - prev.x) < 24 &&
          Math.abs(p.clientY - prev.y) < 24;
        if (!isZoomedRef.current) {
          // 通常スクロール中: ダブルタップは全画面切替（ズームは発火させない）
          if (isDoubleTap) {
            lastTapRef.current = { time: 0, x: 0, y: 0 };
            // ブラウザ標準のダブルタップズーム（ページ拡大）を明示的に抑止
            event.preventDefault();
            if (typeof onDoubleTapRef.current === "function") {
              onDoubleTapRef.current();
            }
            return;
          }
          lastTapRef.current = { time: now, x: p.clientX, y: p.clientY };
          t.mode = null;
          return; // 1本指スワイプはネイティブの横スクロールへ委ねる
        }
        // 拡大表示中のダブルタップ: 等倍時と同様に全画面表示をトグル（等倍復帰はピンチインのみ）
        if (isDoubleTap) {
          lastTapRef.current = { time: 0, x: 0, y: 0 };
          t.mode = null;
          event.preventDefault();
          if (typeof onDoubleTapRef.current === "function") {
            onDoubleTapRef.current();
          }
          return;
        }
        lastTapRef.current = { time: now, x: p.clientX, y: p.clientY };
        t.mode = "pan";
        t.lastX = p.clientX;
        t.lastY = p.clientY;
        endProgrammaticTransition();
        // パンドラッグ中も will-change を維持して再ラスタライズを促す
        beginRasterSession();
        event.preventDefault();
      }
    };

    const onTouchMove = (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) {
        // バー内起点の残留モードを破棄（パン継続を防ぐ）
        if (touchRef.current.mode) touchRef.current.mode = null;
        return;
      }
      const touches = event.touches;
      const t = touchRef.current;
      if (touches.length >= 2) {
        const [a, b] = [touches[0], touches[1]];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const cx = (a.clientX + b.clientX) / 2;
        const cy = (a.clientY + b.clientY) / 2;
        // 等倍まで縮小して通常スクロールへ復帰済み: 指を離すまで再進入しない
        if (t.exited) {
          event.preventDefault();
          return;
        }
        if (!isZoomedRef.current) {
          // 等倍へ戻した直後に再び広げた場合は再度ズーム状態へ入る（モードレス）
          if (typeof requestZoomRef?.current !== "function") return;
          requestZoomRef.current(cx, cy, FALLBACK_MIN_SCALE);
        }
        if (t.mode !== "pinch") {
          // 2本目が後から触れた場合はこのフレームを基準にする
          t.mode = "pinch";
          t.startDist = dist > 0 ? dist : 1;
          t.startScale = scaleRef.current;
          t.peakScale = scaleRef.current;
          t.prevCenterX = cx;
          t.prevCenterY = cy;
          event.preventDefault();
          return;
        }
        const ratio = dist > 0 && t.startDist > 0 ? dist / t.startDist : 1;
        const minScale = getMinScale();
        const rawTarget = t.startScale * ratio;
        if (rawTarget > t.peakScale) t.peakScale = rawTarget;
        const target = clamp(rawTarget, minScale, maxScale);
        // ピンチ中心を基準に拡大縮小し、指の移動分は平行移動として加算する
        focusPointRef.current = {
          x: t.prevCenterX,
          y: t.prevCenterY,
          scale: target,
        };
        const applied = applyScaleAtPoint(target, t.prevCenterX, t.prevCenterY);
        // 一度拡大したうえで下限付近までピンチインしたら自動復帰（スマホ縦は手動のみ）
        const exitFloor = getMinScale();
        if (
          !manualExitOnlyRef.current &&
          t.peakScale > FALLBACK_MIN_SCALE + PINCH_PEAK_EPSILON &&
          (rawTarget <= exitFloor + MIN_SCALE_EPSILON ||
            applied <= exitFloor + MIN_SCALE_EPSILON)
        ) {
          resetZoom();
          event.preventDefault();
          return;
        }
        const [nextX, nextY] = clampPan(
          panRef.current.x + (cx - t.prevCenterX),
          panRef.current.y + (cy - t.prevCenterY),
          scaleRef.current
        );
        panRef.current = { x: nextX, y: nextY };
        setPanX(nextX);
        setPanY(nextY);
        t.prevCenterX = cx;
        t.prevCenterY = cy;
        cursorRef.current = { x: cx, y: cy };
        event.preventDefault();
        return;
      }
      if (touches.length === 1) {
        const p = touches[0];
        if (!isZoomedRef.current) return; // 通常スクロールはネイティブに委ねる
        if (t.mode !== "pan") {
          // ピンチ → 1本指へ移行: パン基準をリセット
          t.mode = "pan";
          t.lastX = p.clientX;
          t.lastY = p.clientY;
          return;
        }
        const dx = p.clientX - t.lastX;
        const dy = p.clientY - t.lastY;
        t.lastX = p.clientX;
        t.lastY = p.clientY;
        const [nextX, nextY] = clampPan(
          panRef.current.x + dx,
          panRef.current.y + dy,
          scaleRef.current
        );
        panRef.current = { x: nextX, y: nextY };
        setPanX(nextX);
        setPanY(nextY);
        cursorRef.current = { x: p.clientX, y: p.clientY };
        event.preventDefault();
      }
    };

    const onTouchEnd = (event) => {
      const touches = event.touches;
      const t = touchRef.current;
      if (touches.length === 1) {
        // ピンチ → 1本指パンへ移行
        t.mode = "pan";
        t.lastX = touches[0].clientX;
        t.lastY = touches[0].clientY;
        return;
      }
      if (touches.length === 0) {
        t.mode = null;
        t.startDist = 0;
        t.exited = false;
        // 操作確定: 最終倍率で再ラスタライズしてから will-change を外す
        endRasterSession();
      }
    };

    // iOS Safari はピンチを独自の gesture* イベントでも処理する。
    // touch-action: pan-x pan-y が効く iOS13+ では原則不要だが、旧 iOS の保険として
    // コンテナ内のネイティブピンチを明示的に抑止する（touch 側の処理は維持される）。
    const onGesture = (event) => {
      event.preventDefault();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGesture, { passive: false });
    el.addEventListener("gesturechange", onGesture, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: false });
    el.addEventListener("touchcancel", onTouchEnd, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [containerRef, applyScaleAtPoint, clampPan, endProgrammaticTransition, getMinScale, resetZoom, maxScale, beginRasterSession, endRasterSession, stopZoomPlay]);

  const onPointerDown = useCallback(
    (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      if (isCommentaryBarTarget(event.target)) return;
      // コントロールUI（ボタン）上の押下時はドラッグを開始せず、通常のclickを通す
      if (event.target.closest?.("button, a, [role='button']")) return;
      // ドラッグ開始で自動パン再生は止める
      stopZoomPlay();

      // タッチはネイティブの onTouch*（パン/ピンチ）で処理するため pointer では扱わない
      if (event.pointerType === "touch") return;

      cursorRef.current = { x: event.clientX, y: event.clientY };
      endProgrammaticTransition();

      // 拡大表示中のダブルクリック: 横スクロール画像の表示へ戻す
      const now = Date.now();
      const prev = lastTapRef.current;
      if (
        now - prev.time < 320 &&
        Math.abs(event.clientX - prev.x) < 8 &&
        Math.abs(event.clientY - prev.y) < 8
      ) {
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        event.preventDefault();
        event.stopPropagation();
        resetZoom();
        return;
      }
      lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };

      // ブラウザ標準の画像ドラッグ／テキスト選択によるパン中断を防止
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      // ドラッグ中は will-change を維持して再ラスタライズを促す
      beginRasterSession();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [beginRasterSession, endProgrammaticTransition, resetZoom, stopZoomPlay]
  );

  const onPointerMove = useCallback(
    (event) => {
      if (typeof document !== "undefined" && document.body?.dataset?.mapDrawerOpen === "true") return;
      cursorRef.current = { x: event.clientX, y: event.clientY };
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.stopPropagation();
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      const [nextX, nextY] = clampPan(
        panRef.current.x + (isFiniteNumber(dx) ? dx : 0),
        panRef.current.y + (isFiniteNumber(dy) ? dy : 0),
        scaleRef.current
      );
      panRef.current = { x: nextX, y: nextY };
      setPanX(nextX);
      setPanY(nextY);
    },
    [clampPan]
  );

  const onPointerEnd = useCallback(
    (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.stopPropagation();
      dragRef.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      // 操作確定: 最終倍率で再ラスタライズしてから will-change を外す
      endRasterSession();
    },
    [endRasterSession]
  );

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
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}
