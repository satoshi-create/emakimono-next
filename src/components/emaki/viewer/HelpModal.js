import styles from "@/components/emaki/viewer/helpModalStyles";
import { faClose } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { AppContext } from "@/context/AppContext";
import { isQuizFabHidden, setQuizFabHidden } from "@/libs/api/quizFabPrefs";
import { useTranslation } from "next-i18next";

/**
 * 内部ヘルプモーダル
 *
 * 設計原則:
 * - 絵巻閲覧文脈を分断しない（背景に絵巻を維持）
 * - 非言語ナッジ: アイコンベースで「見せる」形式
 * - 閉じ方: 背景クリック / Escapeキー / 閉じるボタン
 * - モーダル表示中は絵巻のスクロールを固定
 * - デバイスに応じたヘルプ内容の切り替え
 */
const HelpModal = () => {
  const { closeHelpModal } = useContext(AppContext);
  const { t } = useTranslation("common");

  const handleGuideClick = () => {
    closeHelpModal();
  };

  // タッチデバイス判定（画面幅ではなくデバイスの能力で判定）
  // フルスクリーン時に横向きになっても、タッチデバイスならモバイル用UIを表示
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [quizFabIsHidden, setQuizFabIsHidden] = useState(false);

  useEffect(() => {
    setQuizFabIsHidden(isQuizFabHidden());
  }, []);

  useEffect(() => {
    // タッチデバイスかどうかを判定
    // navigator.maxTouchPoints: タッチポイントの最大数（0ならタッチ非対応）
    // 'ontouchstart' in window: タッチイベントがサポートされているか
    const checkTouchDevice = () => {
      const hasTouchPoints = navigator.maxTouchPoints > 0;
      const hasTouchEvent = 'ontouchstart' in window;
      return hasTouchPoints || hasTouchEvent;
    };

    setIsTouchDevice(checkTouchDevice());
  }, []);

  // Escapeキーで閉じる
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeHelpModal();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeHelpModal]);

  // モーダル表示中は絵巻のスクロールを固定
  useEffect(() => {
    // ホイールイベントをブロック
    const blockWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    // キーボードの矢印キーをブロック
    const blockArrowKeys = (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // タッチイベントをブロック（SP/TB用）
    const blockTouch = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    // capture フェーズでイベントをブロック（他のリスナーより先に実行）
    document.addEventListener("wheel", blockWheel, { passive: false, capture: true });
    document.addEventListener("keydown", blockArrowKeys, { capture: true });
    document.addEventListener("touchmove", blockTouch, { passive: false, capture: true });

    return () => {
      document.removeEventListener("wheel", blockWheel, { capture: true });
      document.removeEventListener("keydown", blockArrowKeys, { capture: true });
      document.removeEventListener("touchmove", blockTouch, { capture: true });
    };
  }, []);

  return (
    <div className={styles.overlay}>
      {/* 背景クリックで閉じる */}
      <div className={styles.backdrop} onClick={closeHelpModal} />

      <div className={styles.modal}>
        <button
          className={styles.closeBtn}
          onClick={closeHelpModal}
          aria-label={t("help.closeHelp")}
        >
          <FontAwesomeIcon icon={faClose} />
        </button>

        <h3 className={styles.title}>{t("help.title")}</h3>

        <div className={styles.content}>
          {isTouchDevice ? (
            // タッチデバイス（SP/TB）: スワイプ + 矢印キー
            <>
              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* スワイプアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    {/* 指のアイコン */}
                    <path
                      d="M12 14V6C12 4.89543 12.8954 4 14 4C15.1046 4 16 4.89543 16 6V12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M16 11C16 9.89543 16.8954 9 18 9C19.1046 9 20 9.89543 20 11V14C20 17.3137 17.3137 20 14 20H12C9.79086 20 8 18.2091 8 16V14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* 左右矢印（動き） */}
                    <path
                      d="M4 12L7 12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <animate
                        attributeName="opacity"
                        values="1;0.3;1"
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <path
                      d="M5 10L3 12L5 14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <animate
                        attributeName="opacity"
                        values="1;0.3;1"
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    </path>
                  </svg>
                </div>
                <p className={styles.label}>{t("help.swipeToScroll")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* 矢印キーアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M15 18L9 12L15 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 18L15 12L9 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      transform="translate(6, 0)"
                      opacity="0.4"
                    />
                  </svg>
                </div>
                <p className={styles.label}>{t("help.useArrowKeys")}</p>
              </div>
            </>
          ) : (
            // PC（非タッチデバイス）: ホイール + 矢印キー + スクロールバー
            <>
              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* マウスホイールアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="9"
                      y="6"
                      width="6"
                      height="12"
                      rx="3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="12" cy="10" r="1.5" fill="currentColor">
                      <animate
                        attributeName="cy"
                        values="10;14;10"
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </svg>
                </div>
                <p className={styles.label}>{t("help.useMouseWheel")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* 矢印キーアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M15 18L9 12L15 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 18L15 12L9 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      transform="translate(6, 0)"
                      opacity="0.4"
                    />
                  </svg>
                </div>
                <p className={styles.label}>{t("help.useArrowKeysAlso")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* スクロールバーアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    {/* スクロールバーのトラック */}
                    <rect
                      x="3"
                      y="18"
                      width="18"
                      height="3"
                      rx="1.5"
                      stroke="currentColor"
                      strokeWidth="1"
                      fill="none"
                    />
                    {/* スクロールバーのつまみ（左右に動く） */}
                    <rect
                      x="6"
                      y="18.5"
                      width="6"
                      height="2"
                      rx="1"
                      fill="currentColor"
                    >
                      <animate
                        attributeName="x"
                        values="6;12;6"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                    </rect>
                    {/* 左右矢印 */}
                    <path
                      d="M5 12L9 12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M6 10L4 12L6 14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M19 12L15 12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 10L20 12L18 14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <p className={styles.label}>{t("help.useScrollbar")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* 手のひらモードアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 5V14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M9 7C9 5.89543 9.89543 5 11 5C12.1046 5 13 5.89543 13 7V12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M13 11C13 9.89543 13.8954 9 15 9C16.1046 9 17 9.89543 17 11V14C17 17.3137 14.3137 20 11 20H9C6.79086 20 5 18.2091 5 16V14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* 左右矢印（動き） */}
                    <path d="M4 13L7 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <animate attributeName="opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite" />
                    </path>
                    <path d="M5 11L3 13L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M20 13L17 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <animate attributeName="opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite" />
                    </path>
                    <path d="M19 11L21 13L19 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className={styles.label}>{t("help.palmModeHint")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* Ctrl + マウスホイール複合アイコン */}
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 28 28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.icon}
                    style={{ overflow: "visible" }}
                  >
                    {/* Ctrl キーキャップ風バッジ */}
                    <rect x="1" y="7" width="13" height="14" rx="2.5" stroke="currentColor" fill="none" />
                    <text
                      x="7.5"
                      y="16.5"
                      fontSize="6.2"
                      fontWeight="bold"
                      fill="currentColor"
                      stroke="none"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontFamily="var(--font-ui), sans-serif"
                    >
                      Ctrl
                    </text>
                    {/* プラス記号 */}
                    <path d="M15.5 14h2.5M16.75 12.75v2.5" strokeWidth="1.4" />
                    {/* マウス本体 */}
                    <rect x="19.5" y="4" width="7.5" height="13" rx="3.75" />
                    {/* マウスのホイール線 */}
                    <line x1="23.25" y1="6.5" x2="23.25" y2="8.5" strokeWidth="2" />
                  </svg>
                </div>
                <p className={styles.label}>{t("help.useZoom")}</p>
              </div>

              <div className={styles.helpItem}>
                <div className={styles.iconWrapper}>
                  {/* Fキーアイコン */}
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="4"
                      y="4"
                      width="16"
                      height="16"
                      rx="3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <text
                      x="12"
                      y="16.5"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill="currentColor"
                    >
                      F
                    </text>
                  </svg>
                </div>
                <p className={styles.label}>{t("help.fullscreenShortcut")}</p>
              </div>
            </>
          )}
        </div>

        {quizFabIsHidden && (
          <button
            type="button"
            className={styles.guideLink}
            onClick={() => {
              setQuizFabHidden(false);
              setQuizFabIsHidden(false);
              if (typeof window !== "undefined") {
                window.dispatchEvent(new Event("emaki-quiz-show-fab"));
              }
              closeHelpModal();
            }}
          >
            {t("quiz.showFab")}
          </button>
        )}

        <Link href="/guide" passHref>
          <a
            className={styles.guideLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleGuideClick}
          >
            {t("help.fullGuide")} ↗
          </a>
        </Link>
      </div>
    </div>
  );
};

export default HelpModal;
