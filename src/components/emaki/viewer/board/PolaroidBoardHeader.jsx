import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import styles from "./PolaroidBoardView.module.css";

export function PolaroidBoardHeader({
  isEn,
  locale,
  isCollabMode,
  onSwitchToPersonal,
  onSwitchToPublic,
}) {
  const { t } = useTranslation("common");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  return (
    <header className={`${styles.header} ${styles.boardHeaderBar}`}>
      <div className={styles.boardHeaderLeft}>
        <span title={t("polaroidBoard.betaNotice")} className={styles.betaPill}>
          <span>BETA</span>
          <span className={styles.betaSubText}>{t("polaroidBoard.betaBadge")}</span>
        </span>
        <div
          role="group"
          aria-label={t("polaroidBoard.boardModeAria")}
          className={styles.modeSwitchGroup}
        >
          <Link href="/" locale={locale} passHref>
            <a
              aria-label={t("polaroidBoard.homeAria")}
              title={t("polaroidBoard.homeAria")}
              className={styles.homeIconBtn}
            >
              <span aria-hidden="true">🏠</span>
            </a>
          </Link>
          <button
            type="button"
            onClick={() => {
              if (isCollabMode && onSwitchToPersonal) onSwitchToPersonal();
            }}
            className={`${styles.modeTabBtn} ${!isCollabMode ? styles.modeTabPersonalActive : ""}`}
          >
            <span aria-hidden="true">🔒</span>
            <span>{t("polaroidBoard.personalTab")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isCollabMode && onSwitchToPublic) onSwitchToPublic();
            }}
            className={`${styles.modeTabBtn} ${isCollabMode ? styles.modeTabPublicActive : ""}`}
          >
            <span aria-hidden="true">🌐</span>
            <span>{t("polaroidBoard.publicTab")}</span>
          </button>
        </div>
      </div>

      <div className={styles.boardHeaderRight}>
        <Link href="/type/emaki" locale={locale} passHref>
          <a className={styles.exploreLinkBtn}>{t("polaroidBoard.exploreEmaki")}</a>
        </Link>
        <div ref={menuRef} className={styles.menuWrap}>
          <button
            type="button"
            aria-label={t("polaroidBoard.menuAria")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={styles.hamburgerBtn}
          >
            ☰
          </button>
          {menuOpen && (
            <div className={styles.dropdownMenu}>
              <Link href="/type/emaki" locale={locale} passHref>
                <a onClick={() => setMenuOpen(false)} className={`${styles.dropdownItem} ${styles.mobileOnlyMenuItem}`}>
                  <span>📜</span>
                  <span>{t("polaroidBoard.exploreEmaki")}</span>
                </a>
              </Link>
              <Link href="/board/personal" locale={locale} passHref>
                <a onClick={() => setMenuOpen(false)} className={styles.dropdownItem}>
                  <span>🔒</span>
                  <span>{t("polaroidBoard.personalListLink")}</span>
                </a>
              </Link>
              <div className={styles.dropdownDivider} />
              <Link href="/" locale={locale} passHref>
                <a onClick={() => setMenuOpen(false)} className={styles.dropdownItem}>
                  <span>🖼️</span>
                  <span>{t("polaroidBoard.galleryHomeLink")}</span>
                </a>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
