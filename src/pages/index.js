import HomeGalleryLink from "@/components/home/HomeGalleryLink";
import HomeHubSection from "@/components/home/HomeHubSection";
import HomeLatestScrolls, {
  getLatestScrollTitleens,
} from "@/components/home/HomeLatestScrolls";
import HomePublicBoards from "@/components/home/HomePublicBoards";
import TopRanking from "@/components/emaki/ranking/TopRanking";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import CustomTagCloud from "@/components/keyword/CustomTagCloud";
import CardA from "@/components/ui/CardA";
import Title from "@/components/ui/Title";
import emakisData from "@/data/scroll-metadata";
import ExtractingListData from "@/utils/ExtractingListData";
import { isKusouzuScroll } from "@/utils/buildKusouzuHubData";
import { buildLocaleUrl, SITE_ORIGIN } from "@/libs/constants/dataSiteMeta";
import {
  CHOUJU_GIGA_HUB_PATH,
  KUSOUZU_HUB_PATH,
} from "@/libs/constants/links";
import { filterEmakisForHub, getAllHubPages } from "@/libs/hubPages";
import { fetchRankingPageViews } from "@/libs/api/fetchRankingPageViews";
import { buildRankingData } from "@/utils/buildRankingData";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import { removeNestedEmakisObj } from "@/utils/emakiList";
import { keywordItem, useLocaleMeta } from "@/utils/func";
import "lazysizes";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useRouter } from "next/router";
import { useMemo } from "react";

const isChoujuScroll = (emaki) => emaki.title.includes("鳥獣人物戯画絵巻");

/** JSON-LD: WebPage + ItemList（テーマハブ + 注目絵巻） */
const buildHomeJsonLd = ({
  locale,
  defaultLocale,
  siteTitle,
  pageDesc,
  featuredItems,
  hubNames,
}) => {
  const pageUrl = buildLocaleUrl(locale, "/", defaultLocale);

  const hubItems = [
    {
      name: hubNames.chouju,
      url: buildLocaleUrl(locale, CHOUJU_GIGA_HUB_PATH, defaultLocale),
    },
    {
      name: hubNames.kusouzu,
      url: buildLocaleUrl(locale, KUSOUZU_HUB_PATH, defaultLocale),
    },
    {
      name: hubNames.darkFantasy,
      url: buildLocaleUrl(
        locale,
        "/emaki-hub?theme=dark-fantasy",
        defaultLocale
      ),
    },
    {
      name: hubNames.mangaRoots,
      url: buildLocaleUrl(locale, "/manga-roots", defaultLocale),
    },
  ];

  const scrollItems = featuredItems.map((item, index) => ({
    "@type": "ListItem",
    position: hubItems.length + index + 1,
    name: emakiDisplayTitle(item, locale) || item.titleen || item.title,
    url: buildLocaleUrl(locale, `/${item.titleen}`, defaultLocale),
  }));

  const hubListItems = hubItems.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    url: item.url,
  }));

  return JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": pageUrl,
          name: siteTitle,
          description: pageDesc,
          url: pageUrl,
          isPartOf: { "@type": "WebSite", name: siteTitle, url: SITE_ORIGIN },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: hubListItems.length + scrollItems.length,
            itemListElement: [...hubListItems, ...scrollItems],
          },
        },
      ],
    },
    null,
    " "
  );
};

const Home = ({ popularEmakis = [], themeHubs = [] }) => {
  const { t: tCommon } = useTranslation("common");
  const { t: meta } = useLocaleMeta();
  const { locale, defaultLocale } = useRouter();
  const removeNestedArrayObj = ExtractingListData();

  const latestTitleenSet = useMemo(
    () => new Set(getLatestScrollTitleens(removeNestedArrayObj)),
    [removeNestedArrayObj]
  );

  const featuredEmakis = useMemo(
    () =>
      removeNestedArrayObj.filter(
        (e) =>
          !isChoujuScroll(e) &&
          !isKusouzuScroll(e) &&
          !latestTitleenSet.has(e.titleen)
      ),
    [removeNestedArrayObj, latestTitleenSet]
  );

  const allKeywords = useMemo(
    () => keywordItem(removeNestedArrayObj),
    [removeNestedArrayObj]
  );

  const pageDesc = tCommon("home.metaDesc");
  const jsonLd = buildHomeJsonLd({
    locale,
    defaultLocale,
    siteTitle: meta.siteTitle,
    pageDesc,
    featuredItems: featuredEmakis,
    hubNames: {
      chouju: tCommon("home.jsonLd.hubs.chouju.name"),
      kusouzu: tCommon("home.jsonLd.hubs.kusouzu.name"),
      darkFantasy: tCommon("home.jsonLd.hubs.darkFantasy.name"),
      mangaRoots: tCommon("home.jsonLd.hubs.mangaRoots.name"),
    },
  });

  return (
    <main>
      <Head
        pagetitle={tCommon("home.metaTitle")}
        pageDesc={pageDesc}
        jsonLd={jsonLd}
      />
      <Header fixed={false} />
      <section
        className="section-grid section-padding"
        style={{ paddingTop: "1.25rem", paddingBottom: "1rem" }}
      >
        <div className="hero">
          <h1 className="heroTitle" style={{ marginBottom: "0.5rem" }}>
            {tCommon("home.hero.title")}
          </h1>
          <p className="heroDesc" style={{ marginBottom: 0 }}>
            {tCommon("home.hero.desc")}
          </p>
        </div>
      </section>
      <TopRanking bcg="var(--clr-surface)" emakis={popularEmakis} />
      <HomeLatestScrolls />
      <HomePublicBoards />
      <HomeHubSection hubs={themeHubs} surface />
      {allKeywords.length > 0 && (
        <section className="section-grid section-padding">
          <Title sectiontitle={tCommon("home.keywords.sectionTitle")} />
          <CustomTagCloud tags={allKeywords} emakiPage compact />
        </section>
      )}
      {featuredEmakis.length > 0 && (
        <>
          <CardA
            emakis={featuredEmakis}
            columns="four"
            sectiontitle={tCommon("home.featuredSectionTitle")}
            sectiontitleen={tCommon("home.featuredSectionTitle")}
            bcg="var(--clr-surface)"
          />
          <HomeGalleryLink surface />
        </>
      )}
      <Footer />
    </main>
  );
};

export const getStaticProps = async ({ locale }) => {
  let popularEmakis = [];
  try {
    const pageViews = await fetchRankingPageViews();
    popularEmakis = buildRankingData(pageViews, 4);
  } catch (error) {
    console.warn("Home getStaticProps: GA ranking fetch failed", error.message);
  }

  // getStaticProps では React hooks 不可。ExtractingListData / useLocaleData は使わない
  const flattenedEmakis = emakisData.map((item) => removeNestedEmakisObj(item));
  const themeHubs = getAllHubPages().map((hub) => {
    const matched = filterEmakisForHub(flattenedEmakis, hub);
    const uniqueThumbs = [];
    for (const item of matched) {
      if (item?.thumb && !uniqueThumbs.includes(item.thumb)) {
        uniqueThumbs.push(item.thumb);
        if (uniqueThumbs.length >= 3) break;
      }
    }
    return {
      slug: hub.slug,
      path: hub.path,
      titleJa: hub.titleJa,
      titleEn: hub.titleEn,
      titleZh: hub.titleZh ?? null,
      titleFr: hub.titleFr ?? null,
      titleEs: hub.titleEs ?? null,
      titleKo: hub.titleKo ?? null,
      descriptionJa: hub.descriptionJa,
      descriptionEn: hub.descriptionEn,
      descriptionZh: hub.descriptionZh ?? null,
      descriptionFr: hub.descriptionFr ?? null,
      descriptionEs: hub.descriptionEs ?? null,
      descriptionKo: hub.descriptionKo ?? null,
      workCount: matched.length,
      coverThumb: uniqueThumbs[0] || "",
      coverThumbs: uniqueThumbs,
    };
  });

  return {
    props: {
      popularEmakis,
      themeHubs,
      ...(await serverSideTranslations(locale ?? "ja", ["common"])),
    },
    // /ranking と同様。人気枠を初回 HTML に載せ CLS を防ぐ
    revalidate: 86400,
  };
};

export default Home;
