import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";

// =============================================================================
// デバッグスイッチ
// 検証完了後は false にすることで、すべてのコンソール出力を一括で停止できます。
// =============================================================================
const DEBUG_RAIL_STATE = true;

/**
 * カラー付きコンソールデバッグログ
 * @param {string} tag - イベント・処理名
 * @param {string} hypothesis - デバッグ仮説ID ("A" | "B" | "D")
 * @param {...any} args - 出力データ
 */
function logDebug(tag, hypothesis, ...args) {
  if (!DEBUG_RAIL_STATE) return;
  const time = performance.now().toFixed(1);
  const badgeColor =
    hypothesis === "A"
      ? "#ec4899" // ピンク: サプレス・ピン留め・クリック展開
      : hypothesis === "B"
      ? "#3b82f6" // 青: クールダウン・境界復帰
      : "#10b981"; // 緑: 状態変更（D）
  // デバッグ用 console.log をクリーンアップ
}

function hasDeepLinkViewportQuery(query) {
  if (!query || typeof query !== "object") return false;
  const pick = (v) => (Array.isArray(v) ? v[0] : v);
  const spot = pick(query.spot);
  const cx = pick(query.cx);
  const cy = pick(query.cy);
  const cz = pick(query.cz);
  const scene = pick(query.scene);
  return Boolean(
    (spot !== undefined && spot !== "") ||
      (cx !== undefined && cx !== "") ||
      (cy !== undefined && cy !== "") ||
      (cz !== undefined && cz !== "") ||
      (scene !== undefined && scene !== "")
  );
}

/**
 * useViewerDiscoveryRailState
 * 
 * 【責務】
 * 鑑賞画面におけるDiscoveryレール（サイドバー）の開閉状態（railOpen）の唯一の所有者。
 * チラ見え時クリック展開、スクロール開始時のシアター化、開閉チャタリング防止用のサプレス（1200ms）を統括する。
 * 
 * 【バグ1（無限開閉ループ）における関与】
 * - onUserScrollStart（閉じる）と onReachStartBoundary（開く）のクールダウン時間（RAIL_DISMISS_REOPEN_COOLDOWN_MS）を制御
 * - aside クリック時の armRailTheaterSuppress() によるスクロール抑止タイムスタンプ発行
 */
export const useViewerDiscoveryRailState = ({
  viewerFullscreen = false,
  articleRef,
  onLog,
}) => {
  const router = useRouter();
  // ---------------------------------------------------------------------------
  // 1. 状態管理（State）
  // ---------------------------------------------------------------------------
  // レールの開閉状態（true: 2列表示 / false: シアター全幅モード）
  // 座標・スポット指定のディープリンク遷移時は最初からシアターモード（全幅）で開く
  // デフォルトはシアターモード（全幅）＋下部サイドバー配置
  const [railOpen, setRailOpen] = useState(false);

  // 作品遷移で再マウントされない場合に備え、作品パス変更時はシアターモードへ戻す
  useEffect(() => {
    setRailOpen(false);
  }, [router?.asPath]);

  useEffect(() => {
    if (!router?.isReady) return;
    if (hasDeepLinkViewportQuery(router.query)) {
      if (typeof suppressRailTheaterRef !== "undefined" && suppressRailTheaterRef?.current !== undefined) {
        suppressRailTheaterRef.current = Date.now() + 1800;
      }
      setRailOpen(false);
    }
  }, [
    router?.isReady,
    router?.query?.spot,
    router?.query?.cx,
    router?.query?.cy,
    router?.query?.cz,
    router?.query?.scene,
  ]);

  // ---------------------------------------------------------------------------
  // 3. 参照管理（Refs）- 再レンダリングをトリガーしない値の保持
  // ---------------------------------------------------------------------------
  const suppressRailTheaterRef = useRef(0);
  const railPinFromExpandRef = useRef(false);
  const railPinScrollLeftRef = useRef(0);
  const railOpenRef = useRef(railOpen);
  const theaterDismissedAtRef = useRef(0);
  const lastScrollCloseNotifyRef = useRef(0);
  const expandClickGuardUntilRef = useRef(0);

  // レンダリング間での最新 state の参照同期
  useEffect(() => {
    railOpenRef.current = railOpen;
    logDebug("State:RailOpenChanged", "D", { railOpen, viewerFullscreen });
  }, [railOpen, viewerFullscreen]);

  // ---------------------------------------------------------------------------
  // [フロー 1] スクロール開始通知ハンドラ（子 hook から呼ばれる）
  // レールが開いている場合、シアターモードへ遷移（railOpen: false）
  // ---------------------------------------------------------------------------
  const onUserScrollStart = useCallback(() => {
    const suppressed = Date.now() < suppressRailTheaterRef.current;
    const now = Date.now();
    const suppressRemainMs = Math.max(0, suppressRailTheaterRef.current - now);
    const debounceRemainMs = Math.max(0, 120 - (now - lastScrollCloseNotifyRef.current));

    logDebug("Callback:ScrollStart", "A", {
      railOpen: railOpenRef.current,
      suppressed,
      suppressRemainMs,
      debounceRemainMs,
      viewerFullscreen,
    });

    if (typeof onLog === "function") {
      onLog(
        "onUserScrollStart",
        suppressed ? "scroll-close-suppressed" : "scroll-close-attempt",
        {
          railOpen: railOpenRef.current,
          suppressed,
          suppressRemainMs,
          debounceRemainMs,
        },
        "A"
      );
    }

    // サプレスガードまたは全画面時は閉じる動作を遮断
    if (suppressed) return;
    if (!railOpenRef.current || viewerFullscreen) return;

    // 120ms 以内の連打はデバウンス
    if (now - lastScrollCloseNotifyRef.current < 120) return;

    lastScrollCloseNotifyRef.current = now;
    theaterDismissedAtRef.current = now;
    railPinFromExpandRef.current = false;

    logDebug("Action:CloseRail -> TheaterMode", "A");
    setRailOpen(false);
  }, [viewerFullscreen, onLog]);

  // ---------------------------------------------------------------------------
  // [フロー 2] 先頭境界到達通知ハンドラ（子 hook から呼ばれる）
  // シアターモードである場合、レールを再展開（railOpen: true）
  // ---------------------------------------------------------------------------
  // 先頭到達・逆方向 wheel による自動復活は無効化（下部サイドバークリック時のみ復活）
  const onReachStartBoundary = useCallback(() => {
    logDebug("Callback:ReachBoundary", "B", {
      railOpen: railOpenRef.current,
      autoReopen: false,
    });
    if (typeof onLog === "function") {
      onLog(
        "onReachStartBoundary",
        "boundary-open-disabled",
        { railOpen: railOpenRef.current },
        "B"
      );
    }
  }, [onLog]);

  // ---------------------------------------------------------------------------
  // [フロー 3] aside（レール要素）のイベントハンドラ群
  // ---------------------------------------------------------------------------

  /**
   * aside の onPointerDown ハンドラ（再展開しないため no-op）
   */
  const handleRailPointerDown = useCallback(() => {}, []);

  /**
   * レールを手動展開する（下部バーのレールクリック / 関連カードボタン）
   */
  const expandRail = useCallback(
    (reason) => {
      if (railOpenRef.current) return;
      suppressRailTheaterRef.current = Date.now() + 1200;
      expandClickGuardUntilRef.current = Date.now() + 550;
      railPinFromExpandRef.current = true;
      railPinScrollLeftRef.current = articleRef?.current?.scrollLeft ?? 0;
      logDebug("Action:ExpandRail", "A", { reason });
      setRailOpen(true);
    },
    [articleRef]
  );

  /**
   * aside の onClick ハンドラ（閉時のみクリックで展開。リンク・ボタン操作を優先）
   */
  const handleRailClick = useCallback(
    (e) => {
      if (railOpenRef.current) return;
      if (e?.target?.closest?.("a, button")) return;
      expandRail("Click");
    },
    [expandRail]
  );

  const toggleRail = useCallback(() => {
    if (railOpenRef.current) {
      railPinFromExpandRef.current = false;
      setRailOpen(false);
      return;
    }
    expandRail("Toggle");
  }, [expandRail]);

  return {
    railOpen,
    setRailOpen,
    suppressRailTheaterRef,
    expandClickGuardUntilRef,
    railPinFromExpandRef,
    railPinScrollLeftRef,
    onUserScrollStart,
    onReachStartBoundary,
    handleRailPointerDown,
    handleRailClick,
    toggleRail,
  };
};

export default useViewerDiscoveryRailState;