import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import HubPageShell from "@/components/layout/HubPageShell";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import {
  default as enData,
  default as jaData,
} from "@/data/scroll-metadata";
import { useLocaleMeta } from "@/hooks/useLocale";
import { buildLocaleUrl, SITE_ORIGIN } from "@/libs/constants/dataSiteMeta";
import styles from "@/styles/ByobuHub.module.css";
import Image from "next/image";
import { removeNestedEmakisObj } from "@/utils/func";
import { getLocalizedField } from "@/utils/emakiDisplayTitle";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useTranslation } from "next-i18next";

const buildEmakiJsonLd = ({ locale, defaultLocale, t, meta, items }) => {
  const pageUrl = buildLocaleUrl(locale, "/type/emaki", defaultLocale);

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

const Type = ({ taxonomyMeta, posts, slug }) => {
  const { locale, defaultLocale } = useRouter();
  const { t } = useTranslation("common");
  const { t: meta } = useLocaleMeta();
  const name = getLocalizedField(taxonomyMeta, "type", locale);
  const pageTitle = t("taxonomy.typeGalleryTitle", { name });
  const pageDesc = t("taxonomy.typePageDesc", { name });

  if (slug === "emaki") {
    const jsonLd = buildEmakiJsonLd({
      locale,
      defaultLocale,
      t,
      meta,
      items: posts,
    });

    const heroItem =
      posts.find((item) => item.titleen === "genjimonogatari-emaki-tokugawa") ||
      posts.find((item) => item.thumb);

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
        emakis={posts}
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
  }

  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={pageDesc} />
      <Header />
      <Breadcrumbs name={name} />
      <CardA
        emakis={posts}
        columns={"three"}
        sectionname={"recommend"}
        sectiontitle={pageTitle}
      />
      <Footer />
    </>
  );
};

export default Type;

export const getStaticPaths = async (context) => {
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const validSlugs = [
    ...new Set(
      tEmakisData
        .map(({ typeen }) => typeen)
        .filter((slug) => typeof slug === "string" && slug.trim().length > 0)
        .map((slug) => slug.trim())
    ),
  ];
  const paths = buildI18nStaticPaths(validSlugs);
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const catslug = context.params.slug;
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const sample = tEmakisData.find(({ typeen }) => typeen === catslug) || {};
  const taxonomyMeta = {
    type: sample.type ?? null,
    typeen: sample.typeen ?? null,
    type_zh: sample.type_zh ?? null,
    type_fr: sample.type_fr ?? null,
  };
  const removeNestedArrayObj = tEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });
  const filterdEmakisData = removeNestedArrayObj.filter(
    (item) => item.typeen === catslug
  );

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      taxonomyMeta,
      posts: filterdEmakisData,
      slug: catslug,
    },
  };
};