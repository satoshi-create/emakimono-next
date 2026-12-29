/**
 * GA4 event helpers for emaki viewer UX measurement.
 *
 * Called from EmakiConteiner.js, _app.js (fullscreen). Event names must match
 * analytics/dimensions.yaml. Related: libs/api/gtag.js.
 */
import * as gtag from "./gtag";

// 計測期間フラグ（本番では環境変数で制御推奨）
const MEASUREMENT_ENABLED = true;
const DEBUG_LOG = process.env.NODE_ENV === "development";

/**
 * 計測イベント送信（GA4 + console.log）
 */
const sendEvent = (eventName, params = {}) => {
  if (!MEASUREMENT_ENABLED) return;

  const eventData = {
    ...params,
    measurement_version: "2025-02-03",
  };

  // GA4送信
  gtag.event(eventName, eventData);

  // 開発時はconsole.logで確認
  if (DEBUG_LOG) {
    console.log(`[計測] ${eventName}`, eventData);
  }
};

// セッションサマリー用カウンタ（⑨で使用、①②からもインクリメント）
let sessionFallbackCount = 0;
let sessionSlowCount = 0;

// =====================================================
// ① 画像読み込み計測
// =====================================================

/**
 * 画像読み込み完了
 * @param {string} emakiId - 絵巻ID
 * @param {number} imageIndex - 画像インデックス
 * @param {number} loadTimeMs - 読み込み時間（ms）
 * @param {string} loadType - "normal" | "fallback_priority" | "fallback_fullscreen"
 */
export const trackImageLoaded = (emakiId, imageIndex, loadTimeMs, loadType = "normal") => {
  // 最初の5枚のみ詳細計測（高頻度イベント抑制）
  if (imageIndex > 4) return;

  sendEvent("image_loaded", {
    emaki_id: emakiId,
    image_index: imageIndex,
    load_time_ms: loadTimeMs,
    load_type: loadType,
  });
};

/**
 * 画像読み込み遅延（フォールバック発火）
 * @param {string} emakiId - 絵巻ID
 * @param {number} imageIndex - 画像インデックス
 * @param {string} fallbackReason - "priority_timeout" | "fullscreen_timeout"
 */
export const trackImageFallback = (emakiId, imageIndex, fallbackReason) => {
  sessionFallbackCount++;
  sendEvent("image_load_fallback", {
    emaki_id: emakiId,
    image_index: imageIndex,
    fallback_reason: fallbackReason,
  });
};

/**
 * フォールバック発火後の描画完了（回復）
 * @param {string} emakiId - 絵巻ID
 * @param {string} fallbackReason - 発火済みタイムアウト理由
 */
export const trackImageLoadRecovered = (emakiId, fallbackReason) => {
  sendEvent("image_load_recovered", {
    emaki_id: emakiId,
    fallback_reason: fallbackReason,
  });
};

// =====================================================
// ② 横スクロール操作計測
// =====================================================

/**
 * 初回自動スクロール開始
 * @param {string} emakiId - 絵巻ID
 * @param {string} deviceType - "pc" | "tablet" | "mobile"
 */
export const trackAutoScrollStarted = (emakiId, deviceType) => {
  sendEvent("auto_scroll_started", {
    emaki_id: emakiId,
    device_type: deviceType,
  });
};

/**
 * 自動スクロール中断（ユーザー操作による）
 * @param {string} emakiId - 絵巻ID
 * @param {string} interruptMethod - "mousedown" | "wheel" | "touch" | "click"
 * @param {number} scrollRatio - 中断時のスクロール進捗（0〜1）
 */
export const trackAutoScrollInterrupted = (emakiId, interruptMethod, scrollRatio) => {
  sendEvent("auto_scroll_interrupted", {
    emaki_id: emakiId,
    interrupt_method: interruptMethod,
    scroll_ratio: Math.round(scrollRatio * 100) / 100,
  });
};

/**
 * 手動スクロール操作検知
 * デバウンス: セッション内で各操作タイプ1回のみ送信
 */
const manualScrollTracked = {
  wheel: false,
  touch: false,
  drag: false,
};

/**
 * 手動スクロール操作（初回のみ計測）
 * @param {string} emakiId - 絵巻ID
 * @param {string} scrollMethod - "wheel" | "touch" | "drag"
 */
export const trackManualScroll = (emakiId, scrollMethod) => {
  // セッション内で各操作タイプ1回のみ
  if (manualScrollTracked[scrollMethod]) return;
  manualScrollTracked[scrollMethod] = true;

  sendEvent("manual_scroll_detected", {
    emaki_id: emakiId,
    scroll_method: scrollMethod,
  });
};

/**
 * 手動スクロール計測状態をリセット（絵巻切り替え時に呼び出し）
 */
export const resetManualScrollTracking = () => {
  manualScrollTracked.wheel = false;
  manualScrollTracked.touch = false;
  manualScrollTracked.drag = false;
};

// =====================================================
// ③ UI静止耐性計測
// =====================================================

/**
 * UI非表示状態に入った
 * @param {string} emakiId - 絵巻ID
 * @param {number} idleDurationMs - 無操作時間（ms）
 */
export const trackUIHidden = (emakiId, idleDurationMs) => {
  sendEvent("ui_hidden", {
    emaki_id: emakiId,
    idle_duration_ms: idleDurationMs,
  });
};

/**
 * UI再表示トリガー種別の追跡状態
 * セッション内で各トリガー種別1回のみ送信
 */
const uiRevealedTracked = {
  mousemove: false,
  wheel: false,
  touch: false,
  click: false,
  keydown: false,
};

/**
 * UI再表示された（各トリガー種別1回のみ）
 * @param {string} emakiId - 絵巻ID
 * @param {string} triggerType - "mousemove" | "wheel" | "touch" | "click" | "keydown"
 */
export const trackUIRevealed = (emakiId, triggerType) => {
  // 各トリガー種別1回のみ（高頻度イベント抑制）
  if (uiRevealedTracked[triggerType]) return;
  uiRevealedTracked[triggerType] = true;

  sendEvent("ui_revealed", {
    emaki_id: emakiId,
    trigger_type: triggerType,
  });
};

/**
 * UI再表示計測状態をリセット（絵巻切り替え時に呼び出し）
 */
export const resetUIRevealedTracking = () => {
  uiRevealedTracked.mousemove = false;
  uiRevealedTracked.wheel = false;
  uiRevealedTracked.touch = false;
  uiRevealedTracked.click = false;
  uiRevealedTracked.keydown = false;
};

// =====================================================
// ④ シーン遷移・滞在計測
// =====================================================

/**
 * シーン滞在時間計測用の状態
 */
let currentSceneStartTime = Date.now();
let currentSceneIndex = 0;

/**
 * シーン遷移発生
 * @param {string} emakiId - 絵巻ID
 * @param {number} fromScene - 遷移元シーン
 * @param {number} toScene - 遷移先シーン
 * @param {string} source - "navigation" | "modal" | "scroll_detect" | "initial"
 */
export const trackSceneTransition = (emakiId, fromScene, toScene, source) => {
  // 同じシーンへの遷移は無視
  if (fromScene === toScene) return;

  sendEvent("scene_transition", {
    emaki_id: emakiId,
    from_scene: fromScene,
    to_scene: toScene,
    source: source,
  });
};

/**
 * シーン滞在時間を計測・送信
 * @param {string} emakiId - 絵巻ID
 * @param {number} sceneIndex - 離脱したシーン
 * @param {number} dwellMs - 滞在時間（ms）
 */
export const trackSceneDwell = (emakiId, sceneIndex, dwellMs) => {
  // 1秒未満の滞在は無視（ノイズ除去）
  if (dwellMs < 1000) return;

  sendEvent("scene_dwell", {
    emaki_id: emakiId,
    scene_index: sceneIndex,
    dwell_ms: dwellMs,
  });
};

/**
 * シーン変更時の滞在計測ヘルパー
 * @param {string} emakiId - 絵巻ID
 * @param {number} newSceneIndex - 新しいシーンインデックス
 * @param {string} source - 遷移ソース
 */
export const handleSceneChange = (emakiId, newSceneIndex, source) => {
  const now = Date.now();
  const dwellMs = now - currentSceneStartTime;

  // 前のシーンの滞在時間を送信
  if (currentSceneIndex !== newSceneIndex) {
    trackSceneDwell(emakiId, currentSceneIndex, dwellMs);
    trackSceneTransition(emakiId, currentSceneIndex, newSceneIndex, source);
  }

  // 新しいシーンの計測開始
  currentSceneStartTime = now;
  currentSceneIndex = newSceneIndex;
};

/**
 * シーン計測状態をリセット（絵巻切り替え時に呼び出し）
 */
export const resetSceneTracking = () => {
  currentSceneStartTime = Date.now();
  currentSceneIndex = 0;
};

// =====================================================
// ⑤ フルスクリーン挙動計測
// =====================================================

/**
 * フルスクリーン開始時刻
 */
let fullscreenStartTime = 0;

/**
 * フルスクリーンON
 * @param {string} emakiId - 絵巻ID
 * @param {number} sceneIndex - 開始時のシーン
 */
export const trackFullscreenEnter = (emakiId, sceneIndex) => {
  fullscreenStartTime = Date.now();

  sendEvent("fullscreen_enter", {
    emaki_id: emakiId,
    scene_index: sceneIndex,
  });
};

/**
 * フルスクリーンOFF
 * @param {string} emakiId - 絵巻ID
 * @param {string} exitMethod - "button" | "esc_or_browser"
 */
export const trackFullscreenExit = (emakiId, exitMethod) => {
  const dwellMs = fullscreenStartTime > 0 ? Date.now() - fullscreenStartTime : 0;

  sendEvent("fullscreen_exit", {
    emaki_id: emakiId,
    exit_method: exitMethod,
    dwell_ms: dwellMs,
  });

  fullscreenStartTime = 0;
};

// =====================================================
// ⑥ hash付きURL初期表示計測
// =====================================================

/**
 * hash付きURLでの初期表示
 * @param {string} emakiId - 絵巻ID
 * @param {number} sceneIndex - hash指定されたシーン
 */
export const trackInitialLoadWithHash = (emakiId, sceneIndex) => {
  sendEvent("initial_load_with_hash", {
    emaki_id: emakiId,
    scene_index: sceneIndex,
  });
};

// =====================================================
// ⑦ セッション環境コンテキスト (TIER 1)
// =====================================================

let sessionContextSent = false;

/**
 * セッション環境情報を送信（1セッション1回）
 * @param {string} emakiId
 * @param {number} totalImages - 絵巻の総画像数
 */
export const trackSessionContext = (emakiId, totalImages) => {
  if (typeof window === "undefined") return;
  if (sessionContextSent) return;
  sessionContextSent = true;

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const now = new Date();

  sendEvent("session_context", {
    emaki_id: emakiId,
    device_type: getDeviceType(),
    viewport_width: window.innerWidth,
    viewport_height: window.innerHeight,
    connection_type: conn?.effectiveType || "unknown",
    downlink_mbps: conn?.downlink ?? -1,
    arrival_time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    total_images: totalImages,
  });
};

// =====================================================
// ⑧ 画像ロード遅延検出 (TIER 1)
// =====================================================

/**
 * 画像ロードがアダプティブ閾値の70%を超えた場合に送信
 * fallbackには至らなかったが「遅かった」画像を検出
 * @param {string} emakiId
 * @param {number} imageIndex
 * @param {number} loadTimeMs - 実測ロード時間
 * @param {number} thresholdMs - その時点のアダプティブ閾値
 * @param {boolean} isFullscreen
 * @param {string} loadingType - "eager" | "lazy"
 */
export const trackImageLoadSlow = (emakiId, imageIndex, loadTimeMs, thresholdMs, isFullscreen, loadingType) => {
  if (loadTimeMs < thresholdMs * 0.7) return;

  sessionSlowCount++;
  sendEvent("image_load_slow", {
    emaki_id: emakiId,
    image_index: imageIndex,
    load_time_ms: loadTimeMs,
    threshold_ms: thresholdMs,
    is_fullscreen: isFullscreen,
    loading_type: loadingType,
  });
};

// =====================================================
// ⑨ セッション鑑賞サマリー (TIER 1)
// =====================================================

let sessionMaxScrollRatio = 0;
let sessionScenesVisited = new Set();
let sessionFullscreenUsed = false;
let sessionStartTime = Date.now();
let sessionEmakiId = "";
let engagementSent = false;
let engagementListenerAdded = false;


/**
 * スクロール進捗を更新
 * @param {number} ratio - 現在のスクロール比率 (0-1)
 */
export const updateScrollProgress = (ratio) => {
  if (ratio > sessionMaxScrollRatio) {
    sessionMaxScrollRatio = Math.round(ratio * 100) / 100;
  }
};

/**
 * セッション鑑賞状態を更新
 * @param {string} emakiId
 * @param {number} sceneIndex
 * @param {boolean} fullscreenUsed
 */
export const updateEngagementState = (emakiId, sceneIndex, fullscreenUsed) => {
  sessionEmakiId = emakiId;
  if (sceneIndex != null) sessionScenesVisited.add(sceneIndex);
  if (fullscreenUsed) sessionFullscreenUsed = true;
};

/**
 * セッション鑑賞サマリーを送信
 */
const sendEngagement = () => {
  if (!sessionEmakiId || engagementSent) return;
  engagementSent = true;

  sendEvent("viewer_engagement", {
    emaki_id: sessionEmakiId,
    total_duration_ms: Date.now() - sessionStartTime,
    max_scroll_ratio: sessionMaxScrollRatio,
    scenes_visited: sessionScenesVisited.size,
    fullscreen_used: sessionFullscreenUsed,
    fallback_count: sessionFallbackCount,
    slow_count: sessionSlowCount,
  });
};

/**
 * engagementリスナーを登録（1回だけ呼ぶ）
 */
export const initEngagementTracking = () => {
  if (engagementListenerAdded || typeof window === "undefined") return;
  engagementListenerAdded = true;

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") sendEngagement();
  });
  window.addEventListener("beforeunload", sendEngagement);
};

// =====================================================
// デバイスタイプ判定ヘルパー
// =====================================================

/** SSR 安全なタッチ主体デバイス判定 */
export const isTouchPrimaryDevice = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(pointer: coarse)")?.matches || navigator.maxTouchPoints > 0);

/**
 * 画面幅からデバイスタイプを判定
 * @returns {"pc" | "tablet" | "mobile"}
 */
export const getDeviceType = () => {
  if (typeof window === "undefined") return "pc";
  const width = window.innerWidth;
  const isTouch = isTouchPrimaryDevice();
  if (width >= 1024) return isTouch ? "tablet" : "pc";
  if (width >= 768) return "tablet";
  return "mobile";
};

/**
 * 全計測状態をリセット（絵巻切り替え時に呼び出し）
 */
export const resetAllTracking = () => {
  resetManualScrollTracking();
  resetUIRevealedTracking();
  resetSceneTracking();
};

// =====================================================
// 観察力クイズ計測
// =====================================================

/**
 * @param {string} emakiId
 * @param {string} quizId
 * @param {number} quizVersion
 */
export const trackQuizStart = (emakiId, quizId, quizVersion) => {
  sendEvent("quiz_start", {
    emaki_id: emakiId,
    quiz_id: quizId,
    quiz_version: quizVersion,
  });
};

/**
 * @param {{ emakiId: string, quizId: string, questionId: string, order: number, choiceIndex: number, isCorrect: boolean }} p
 */
export const trackQuizAnswer = (p) => {
  sendEvent("quiz_answer", {
    emaki_id: p.emakiId,
    quiz_id: p.quizId,
    question_id: p.questionId,
    question_order: p.order,
    choice_index: p.choiceIndex,
    // GA4 カスタムディメンション向けに文字列化（"true" | "false"）
    is_correct: p.isCorrect ? "true" : "false",
  });
};

/**
 * @param {{ emakiId: string, quizId: string, questionId: string, toScene: number, toChapter?: string|number }} p
 */
export const trackQuizJumpToScene = (p) => {
  sendEvent("quiz_jump_to_scene", {
    emaki_id: p.emakiId,
    quiz_id: p.quizId,
    question_id: p.questionId,
    to_scene: p.toScene,
    ...(p.toChapter != null ? { to_chapter: p.toChapter } : {}),
  });
};

/**
 * @param {{ emakiId: string, quizId: string, score: number, total: number, rank: string, jumpCount: number }} p
 */
export const trackQuizComplete = (p) => {
  sendEvent("quiz_complete", {
    emaki_id: p.emakiId,
    quiz_id: p.quizId,
    score: p.score,
    total: p.total,
    rank: p.rank,
    jump_count: p.jumpCount,
  });
};

export const trackQuizShareChallenge = (p) => {
  sendEvent("quiz_share_challenge", {
    quiz_id: p.quizId,
    emaki_id: p.emakiId,
    score: p.score,
    rank: p.rank,
    method: p.method,
  });
};

/**
 * ズーム開始イベントの送信
 * @param {string} emakiId - 絵巻ID
 * @param {"button" | "wheel" | "pinch" | "unknown"} source - 開始トリガー
 */
export const trackZoomOpen = (emakiId, source = "unknown") => {
  sendEvent("emaki_zoom_open", {
    emaki_id: emakiId,
    source,
  });
};

/**
 * ズーム終了イベントの送信
 * @param {string} emakiId - 絵巻ID
 * @param {number} durationSec - ズーム滞在秒数
 * @param {number} maxScale - 到達した最大倍率
 */
export const trackZoomClose = (emakiId, durationSec = 0, maxScale = 1) => {
  sendEvent("emaki_zoom_close", {
    emaki_id: emakiId,
    duration_sec: Math.round(durationSec),
    max_scale: Number(maxScale.toFixed(2)),
  });
};

/**
 * スマホ縦画面ショート（縦画面ズーム）のスワイプ／シーン切替イベント
 * 既存の scene_transition を source="zoom_short" として 1 回だけ送信する
 * @param {string} emakiId - 絵巻ID
 * @param {number} fromScene - 遷移元シーン
 * @param {number} toScene - 遷移先シーン
 * @param {"next" | "prev"} [direction] - スワイプ方向
 */
export const trackZoomShortSwipe = (
  emakiId,
  fromScene,
  toScene,
  direction = "next",
) => {
  if (fromScene === toScene) return;
  sendEvent("scene_transition", {
    emaki_id: emakiId,
    from_scene: fromScene,
    to_scene: toScene,
    source: "zoom_short",
    swipe_direction: direction,
  });
};

/**
 * スマホ縦画面ショートUI表示イベント（縦画面ズーム開始時）
 * @param {string} emakiId - 絵巻ID
 * @param {number | null} [sceneIndex] - 表示開始時のシーン
 */
export const trackZoomShortView = (emakiId, sceneIndex = null) => {
  sendEvent("zoom_short_view", {
    emaki_id: emakiId || "",
    scene_index: typeof sceneIndex === "number" ? sceneIndex : null,
  });
};

/**
 * スマホ縦画面ショートの右端アクション操作イベント
 * @param {string} emakiId - 絵巻ID
 * @param {string} action - "capture" | "short_video" | "share" | "commentary" | "short_share" | "save"
 * @param {number | null} [sceneIndex] - 現在のシーン
 */
export const trackZoomShortAction = (emakiId, action, sceneIndex = null) => {
  if (!action) return;
  sendEvent("zoom_short_action", {
    emaki_id: emakiId || "",
    action,
    scene_index: typeof sceneIndex === "number" ? sceneIndex : null,
  });
};

/**
 * ポラロイドモーダル起動計測
 * @param {Object} params
 * @param {"commentary" | "zoom_capture"} params.source - 起動元（コメンタリーバー or ズーム画面）
 * @param {string} [params.scrollId] - 絵巻物識別子
 * @param {number} [params.sceneIndex] - 対象スライス番号
 */
export const trackPolaroidOpen = ({ source, scrollId, sceneIndex }) => {
  sendEvent("polaroid_modal_open", {
    trigger_source: source,
    scroll_id: scrollId || "",
    emaki_id: scrollId || "",
    scene_index: typeof sceneIndex === "number" ? sceneIndex : null,
  });
};

/**
 * ポラロイドモーダル終了計測
 * @param {Object} params
 * @param {string} [params.scrollId] - 絵巻物識別子
 */
export const trackPolaroidClose = ({ scrollId } = {}) => {
  sendEvent("polaroid_modal_close", {
    scroll_id: scrollId || "",
    emaki_id: scrollId || "",
  });
};

/**
 * ポラロイドテーマ変更計測
 * @param {Object} params
 * @param {string} params.theme - 選択されたテーマ名（white, washi, sumi等）
 * @param {string} [params.scrollId] - 絵巻物識別子
 */
export const trackPolaroidThemeChange = ({ theme, scrollId }) => {
  sendEvent("polaroid_theme_change", {
    theme_name: theme,
    scroll_id: scrollId || "",
    emaki_id: scrollId || "",
  });
};

/**
 * ポラロイド保存・共有シート起動計測
 * @param {Object} params
 * @param {"save" | "share"} params.sheetMode - シートモード
 * @param {string} [params.scrollId] - 絵巻物識別子
 * @param {number} [params.sceneIndex] - 対象スライス番号
 */
export const trackPolaroidSheetOpen = ({ sheetMode, scrollId, sceneIndex }) => {
  sendEvent("polaroid_sheet_open", {
    sheet_mode: sheetMode,
    scroll_id: scrollId || "",
    emaki_id: scrollId || "",
    scene_index: sceneIndex,
  });
};

/**
 * ポラロイド書き出し・共有成功計測
 * @param {Object} params
 * @param {"polaroid" | "reel" | "video" | "x_copy" | "reel_copy"} params.exportType - 出力形式
 * @param {string} [params.scrollId] - 絵巻物識別子
 * @param {boolean} [params.hasMessage] - ユーザーキャプション入力の有無
 */
export const trackPolaroidExportSuccess = ({ exportType, scrollId, hasMessage }) => {
  sendEvent("polaroid_export_success", {
    export_type: exportType,
    scroll_id: scrollId || "",
    emaki_id: scrollId || "",
    has_message: Boolean(hasMessage),
  });
};

// =====================================================
// ポラロイドボード利用計測
// =====================================================

/**
 * ポラロイドボード表示計測
 * @param {Object} params
 * @param {"personal" | "public" | "shared" | "home"} params.boardType - ボード種別
 * @param {string} [params.boardId] - ボードID（公開・共有時）
 * @param {number} [params.itemCount] - 表示中のカード枚数
 */
export const trackBoardView = ({ boardType, boardId = "", itemCount = 0 }) => {
  sendEvent("polaroid_board_view", {
    board_type: boardType,
    board_id: boardId,
    item_count: Number(itemCount) || 0,
    device_type: getDeviceType(),
  });
};

// =====================================================
// 世界巻物マップ（/map）
// =====================================================

export const trackMapView = ({ map_scope = "world" } = {}) => {
  sendEvent("map_view", { map_scope });
};

export const trackMapPinClick = ({
  emaki_id,
  countryen = "",
  lat,
  lng,
} = {}) => {
  sendEvent("map_pin_click", {
    emaki_id: emaki_id || "",
    countryen,
    lat,
    lng,
  });
};

export const trackMapFilterSelect = ({
  filter_type,
  filter_value,
} = {}) => {
  sendEvent("map_filter_select", {
    filter_type: filter_type || "",
    filter_value: filter_value || "",
  });
};

export const trackMapToViewerClick = ({ emaki_id, source = "pin" } = {}) => {
  sendEvent("map_to_viewer_click", {
    emaki_id: emaki_id || "",
    source,
  });
};

/**
 * ポラロイドボードへの新規カード投稿計測
 * @param {Object} params
 * @param {"personal" | "public"} params.boardType - 投稿先ボード種別
 * @param {string} [params.boardId] - 公開ボードID
 * @param {string} [params.scrollId] - 元絵巻ID
 * @param {boolean} [params.hasMessage] - コメント入力有無
 */
export const trackBoardItemPin = ({
  boardType,
  boardId = "",
  scrollId = "",
  hasMessage = false,
}) => {
  sendEvent("polaroid_board_item_pin", {
    board_type: boardType,
    board_id: boardId,
    scroll_id: scrollId,
    emaki_id: scrollId,
    has_message: Boolean(hasMessage),
    device_type: getDeviceType(),
  });
};

/**
 * ポラロイドボード上のカード操作計測
 * @param {Object} params
 * @param {"move" | "like" | "delete" | "memo_edit" | "jump_to_scroll"} params.action - 操作種別
 * @param {"personal" | "public" | "shared" | "home"} params.boardType - ボード種別
 * @param {string} [params.boardId] - ボードID
 * @param {string} [params.scrollId] - 元絵巻ID
 */
export const trackBoardItemAction = ({
  action,
  boardType,
  boardId = "",
  scrollId = "",
}) => {
  sendEvent("polaroid_board_item_action", {
    board_action: action,
    board_type: boardType,
    board_id: boardId,
    scroll_id: scrollId,
    emaki_id: scrollId,
  });
};

const boardGestureTracked = {
  pan: false,
  wheel_zoom: false,
  pinch_zoom: false,
  button_zoom: false,
};

/**
 * ポラロイドボード上のキャンバス操作（パン・ズーム）計測（セッション内で各操作1回のみ）
 * @param {"pan" | "wheel_zoom" | "pinch_zoom" | "button_zoom"} gestureType - 操作種別
 * @param {"personal" | "public" | "shared" | "home"} [boardType] - ボード種別
 */
export const trackBoardViewportGesture = (gestureType, boardType = "public") => {
  if (!gestureType || boardGestureTracked[gestureType]) return;
  boardGestureTracked[gestureType] = true;

  sendEvent("polaroid_board_viewport_gesture", {
    gesture_type: gestureType,
    board_type: boardType,
    device_type: getDeviceType(),
  });
};
