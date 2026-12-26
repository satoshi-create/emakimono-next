import styles from "@/components/navigation/breadcrumbsStyles";
import { getHubBySlug } from "@/libs/hubPages";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";

const Breadcrumbs = ({ name, test, testen, items }) => {
  const { locale, asPath } = useRouter();
  const { t } = useTranslation("common");
  const isJa = locale === "ja";
  const cleanPath = (asPath || "").split(/[?#]/)[0];

  let resolvedTrails = [];
  if (Array.isArray(items) && items.length > 0) {
    resolvedTrails = items;
  } else if (test) {
    const normalizedHref =
      testen && (testen.startsWith("/") ? testen : `/${testen}`);
    resolvedTrails = normalizedHref ? [{ label: test, href: normalizedHref }] : [];
  } else if (/^\/genji\/[^/]+$/.test(cleanPath)) {
    const genjiHub = getHubBySlug("genji-world");
    if (genjiHub) {
      resolvedTrails = [
        {
          label: isJa ? "テーマ・特集ハブ一覧" : locale === "es" ? "Temas seleccionados y directorio" : "Curated Themes & Hub Directory",
          href: "/hub",
        },
        {
          label: isJa ? genjiHub.titleJa : genjiHub.titleEn,
          href: genjiHub.path || "/hub/genji-world",
        },
      ];
    }
  } else if (/^\/kusouzu\/[^/]+$/.test(cleanPath) && cleanPath !== "/kusouzu/chapters-kusouzu") {
    const kusouzuHub = getHubBySlug("kusouzu");
    if (kusouzuHub) {
      resolvedTrails = [
        {
          label: isJa ? "テーマ・特集ハブ一覧" : locale === "es" ? "Temas seleccionados y directorio" : "Curated Themes & Hub Directory",
          href: "/hub",
        },
        {
          label: isJa ? kusouzuHub.titleJa : kusouzuHub.titleEn,
          href: kusouzuHub.path || "/hub/kusouzu",
        },
      ];
    }
  }

  return (
    <section className={styles.container}>
      <ul className={styles.breadcrumbs}>
        <Link href="/">
          <a>{t("breadcrumbs.home")}</a>
        </Link>

        {resolvedTrails.map((trail) => (
          <span key={trail.href} style={{ display: "contents" }}>
            <p>{">"}</p>
            <Link href={trail.href} locale={locale}>
              <a>{trail.label}</a>
            </Link>
          </span>
        ))}

        <p> {" > "} </p>
        <p>{name}</p>
      </ul>
    </section>
  );
};

export default Breadcrumbs;