import HubPageShell from "@/components/layout/HubPageShell";
import CardA from "@/components/ui/CardA";
import emakisData from "@/data/scroll-metadata";
import { useLocaleMeta } from "@/hooks/useLocale";
import { buildLocaleUrl, SITE_ORIGIN } from "@/libs/constants/dataSiteMeta";
import styles from "@/styles/ByobuHub.module.css";
import { removeNestedEmakisObj } from "@/utils/emakiList";
import Image from "next/image";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const EMAKI_TYPEEN = "emaki";

const filterEmakiItems = (data = emakisData) =>
  data
    .filter((item) => item.typeen === EMAKI_TYPEEN)
    .map((item) => removeNestedEmakisObj(item));

const buildEmakiJsonLd = ({ locale, defaultLocale, t, meta, items }) => {
  const pageUrl = buildLocaleUrl(locale, "/emaki", defaultLocale);

  const itemListElement = items
    .filter((item) => item.titleen)
    .map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.title || item.titleen,
      url: buildLocaleUrl(locale, `/${item.titleen}`, defaultLocale),
    }));

  const graph = [
    {
      "@type": "CollectionPage",
      "@id": pageUrl,
      name: t("emakiHub.pagetitle"),
      description: t("emakiHub.metaDesc"),
      url: pageUrl,
      isPartOf: { "@type": "WebSite", name: meta.siteTitle, url: SITE_ORIGIN },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: itemListElement.length,
        itemListElement,
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: meta.siteTitle,
          item: buildLocaleUrl(locale, "/", defaultLocale),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: t("emakiHub.breadcrumb"),
          item: pageUrl,
        },
      ],
    },
  ];

  return JSON.stringify(
    { "@context": "https://schema.org", "@graph": graph },
    null,
    " "
  );
};

const EmakiHubPage = ({ items }) => {
  const { t } = useTranslation("common");
  const { t: meta } = useLocaleMeta();
  const { locale, defaultLocale } = useRouter();

  const jsonLd = buildEmakiJsonLd({
    locale,
    defaultLocale,
    t,
    meta,
    items,
  });

  const heroItem =
    items.find((item) => item.titleen === "genjimonogatari-emaki-tokugawa") ||
    items.find((item) => item.thumb);

  const hero = (
    <section className={styles.hero}>
      {heroItem && (
        <div className={styles.heroImageWrap}>
          <Image
            src={heroItem.thumb}
            alt={locale === "ja" ? heroItem.title : heroItem.title_en || heroItem.titleen}
            width={1600}
            height={900}
            sizes="100vw"
            priority
            className={styles.heroImage}
          />
        </div>
      )}
      <div className={styles.heroText}>
        <h1 className={styles.introTitle}>{t("emakiHub.introTitle")}</h1>
        <p className={styles.introLead}>{t("emakiHub.intro")}</p>
      </div>
    </section>
  );

  const listSection = (
    <CardA
      emakis={items}
      columns="three"
      sectiontitle={t("emakiHub.scrollSectionTitle")}
      sectiontitleen={t("emakiHub.scrollSectionTitleEn")}
      needdesc
    />
  );

  return (
    <HubPageShell
      meta={{
        pagetitle: t("emakiHub.pagetitle"),
        pageDesc: t("emakiHub.metaDesc"),
        jsonLd,
      }}
      breadcrumb={{ name: t("emakiHub.breadcrumb") }}
      hero={hero}
      sections={[{ id: "emaki", content: listSection }]}
    />
  );
};

export const getStaticProps = async ({ locale }) => {
  return {
    props: {
      items: filterEmakiItems(),
      ...(await serverSideTranslations(locale ?? "ja", ["common"])),
    },
  };
};

export default EmakiHubPage;
