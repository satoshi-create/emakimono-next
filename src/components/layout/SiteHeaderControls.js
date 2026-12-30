import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import SearchBoxButton from "@/components/search/SearchBoxButton";
import SocialLinks from "@/components/social/SocialLinks";
import SidebarHome from "@/components/ui/SidebarHome";
import { getContactUrl } from "@/libs/constants/links";
import { AppContext } from "@/context/AppContext";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { createElement, useContext } from "react";
import { Mail, Menu } from "react-feather";
import { useTranslation } from "next-i18next";

/**
 * 共通ヘッダー行（ロゴ・タイトル・言語/SNS/検索・お問い合わせ・メニュー）。
 * 外枠グリッド・NavLinks・sticky は Header / EmakiHeader 側の責務。
 */
const SiteHeaderControls = ({
  styles,
  showDevLink = false,
  homeLinkPrefetch = false,
  menuIconVariant = "feather",
  mobileToolbarVariant = "mobileToolbar",
  contactBtnVariant = "contactbtn",
  socialWrapper = "div",
  searchUsesSearchDesktopClass = true,
}) => {
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const { openSidebar = () => {}, devToolsVisible = false } =
    useContext(AppContext) ?? {};

  const mobileToolbarClass =
    mobileToolbarVariant === "langMobile"
      ? styles.langMobile
      : styles.mobileToolbar;

  const searchDesktopClasses = searchUsesSearchDesktopClass
    ? `${styles.searchDesktop} ${styles.desktopOnly}`
    : styles.desktopOnly;

  const showDev =
    showDevLink &&
    devToolsVisible &&
    (process.env.NODE_ENV === "development" ||
      (typeof window !== "undefined" &&
        Boolean(process.env.NEXT_PUBLIC_BOARD_ADMIN_KEY) &&
        localStorage.getItem("emakimono_board_admin_key") ===
          process.env.NEXT_PUBLIC_BOARD_ADMIN_KEY));

  return (
    <div className={styles.center}>
      <Image
        src={"/favicon.ico"}
        alt="favicon"
        className={styles.favicon}
        width={48}
        height={48}
      />
      <Link href="/" prefetch={homeLinkPrefetch ? undefined : false}>
        <a className={styles.title}>{t("header.siteTitle")}</a>
      </Link>
      <div className={styles.desktopOnly}>
        <LanguageSwitcher />
      </div>
      {createElement(
        socialWrapper,
        { className: `${styles.sociallinks} ${styles.desktopOnly}` },
        <SocialLinks />
      )}
      <div className={searchDesktopClasses}>
        <SearchBoxButton />
      </div>
      <div className={mobileToolbarClass}>
        <LanguageSwitcher />
        <SearchBoxButton variant="iconOnly" />
      </div>
      {showDev && (
        <Link href="/dev" prefetch={false}>
          <a
            style={{
              padding: "4px 8px",
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 0,
              border: "1px solid #d1d5db",
              background: "#111827",
              color: "#fff",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              whiteSpace: "nowrap",
            }}
          >
            Dev (/dev)
          </a>
        </Link>
      )}
      <a
        href={getContactUrl(locale)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.desktopOnly} ${styles[contactBtnVariant]}`}
        title={t("header.feedback")}
        aria-label={t("header.feedback")}
      >
        <Mail className={`${styles.contacticon}`} />
      </a>
      <nav className={styles.nav}>
        <div className={styles.navcenter}>
          <button
            className={`${styles.openbtn} btn`}
            onClick={() => openSidebar()}
            aria-label={t("nav.openMenu")}
          >
            {menuIconVariant === "fontawesome" ? (
              <FontAwesomeIcon
                icon={faBars}
                className={`${styles.fabarsicon}`}
              />
            ) : (
              <Menu className={styles.menuIcon} />
            )}
          </button>
        </div>
        <SidebarHome />
      </nav>
    </div>
  );
};

export default SiteHeaderControls;