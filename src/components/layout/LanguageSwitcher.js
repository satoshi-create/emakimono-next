import styles from "@/components/layout/languageSwitcherStyles";
import { useRouter } from "next/router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "next-i18next";

const stripLocalePrefix = (asPath, locales) => {
  const [pathAndQuery, hash = ""] = asPath.split("#");
  const [path, query = ""] = pathAndQuery.split("?");

  let stripped = path;
  for (const loc of locales) {
    if (stripped.startsWith(`/${loc}/`)) {
      stripped = stripped.slice(`/${loc}`.length) || "/";
      break;
    }
    if (stripped === `/${loc}`) {
      stripped = "/";
      break;
    }
  }

  const filteredQuery = query
    ? query
        .split("&")
        .filter((param) => param && !param.startsWith("spot="))
        .join("&")
    : "";
  const queryPart = filteredQuery ? `?${filteredQuery}` : "";
  const hashPart = hash ? `#${hash}` : "";
  return `${stripped}${queryPart}${hashPart}`;
};

const LOCALE_ORDER = ["en", "ja", "zh-Hans", "ko", "fr", "es"];

const FALLBACK_LOCALE_META = {
  en: { short: "EN", label: "English" },
  ja: { short: "JA", label: "日本語" },
  "zh-Hans": { short: "简体", label: "简体中文" },
  ko: { short: "KO", label: "한국어" },
  fr: { short: "FR", label: "Français" },
  es: { short: "ES", label: "Español" },
};

const languageSwitcherNs = (locale) => {
  if (locale === "zh-Hans") return "zhHans";
  return locale.replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
};

const LanguageSwitcher = () => {
  const router = useRouter();
  const { t } = useTranslation("common");
  const { locales = [], locale: activeLocale = "en", defaultLocale } = router;
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const orderedLocales = useMemo(() => {
    const known = LOCALE_ORDER.filter((loc) => locales.includes(loc));
    const extra = locales.filter((loc) => !LOCALE_ORDER.includes(loc));
    return [...known, ...extra];
  }, [locales]);

  const getLocaleDisplay = (locale) => {
    const ns = languageSwitcherNs(locale);
    const fallback = FALLBACK_LOCALE_META[locale] || {
      short: locale.toUpperCase(),
      label: locale,
    };
    return {
      short: t(`languageSwitcher.${ns}.short`, { defaultValue: fallback.short }),
      label: t(`languageSwitcher.${ns}.ariaLabel`, {
        defaultValue: fallback.label,
      }),
    };
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleLanguageChange = (newLocale) => {
    setOpen(false);
    if (newLocale === activeLocale) return;

    document.cookie = `NEXT_LOCALE=${newLocale};path=/;max-age=31536000;samesite=lax`;

    const pathWithoutLocale = stripLocalePrefix(router.asPath, locales);
    const href =
      newLocale === defaultLocale
        ? pathWithoutLocale
        : `/${newLocale}${pathWithoutLocale === "/" ? "" : pathWithoutLocale}`;

    window.location.assign(href);
  };

  const activeDisplay = getLocaleDisplay(activeLocale);

  return (
    <div ref={containerRef} className={styles.switcher}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("nav.languageSwitch")}: ${activeDisplay.label}`}
      >
        <svg
          className={styles.globeIcon}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span className={styles.currentShort}>{activeDisplay.short}</span>
        <span
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {open && (
        <ul
          className={styles.menu}
          role="listbox"
          aria-label={t("nav.languageSwitch")}
        >
          {orderedLocales.map((locale) => {
            const { short, label } = getLocaleDisplay(locale);
            const isSelected = locale === activeLocale;
            return (
              <li key={locale} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`${styles.option} ${
                    isSelected ? styles.optionActive : ""
                  }`}
                  onClick={() => handleLanguageChange(locale)}
                >
                  <span className={styles.optionMain}>
                    <span className={styles.optionShort}>{short}</span>
                    <span className={styles.optionLabel}>{label}</span>
                  </span>
                  {isSelected && (
                    <span className={styles.check} aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcher;
