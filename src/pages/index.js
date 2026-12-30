import React from "react";
import HomeGalleryLink from "@/components/home/HomeGalleryLink";
import HomeHero from "@/components/home/HomeHero";
import { getHomeHeroConfig, HERO_START_SCENE_BY_SLUG } from "@/data/homeHeroConfig";
import HomeHubSection from "@/components/home/HomeHubSection";
import HomeLatestScrolls, {
  getLatestScrollTitleens,
} from "@/components/home/HomeLatestScrolls";
import HomePublicBoards from "@/components/home/HomePublicBoards";
import { buildWorldMapEntries } from "@/lib/worldMap/buildWorldMapEntries";
import {
  emakiDisplayTitle,
  formatCountryLabel,
} from "@/utils/emakiDisplayTitle";
import dynamic from "next/dynamic";
import TopRanking from "@/components/emaki/ranking/TopRanking";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import CustomTagCloud from "@/components/keyword/CustomTagCloud";
import CardA from "@/components/ui/CardA";
import Title from "@/components/ui/Title";
import worldMapStyles from "@/components/world-map/worldMapStyles";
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
import { removeNestedEmakisObj } from "@/utils/emakiList";
import { keywordItem, useLocaleMeta } from "@/utils/func";
import "lazysizes";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useRouter } from "next/router";
import { useMemo } from "react";

const isChoujuScroll = (emaki) => emaki.title.includes("鳥獣人物戯画絵巻");

/** トップのポラロイド・ホワイトボード（BETA）— true で HomePublicBoards を再表示 */
const SHOW_HOME_POLAROID_BOARD = false;

const WorldScrollMap = dynamic(
  () => import("@/components/world-map/WorldScrollMap"),
  { ssr: false }
);

function localizeMapCountry(meta, locale) {
  if (!meta) return "";
  if (locale === "ja") return meta.country || "";
  if (locale === "zh-Hans" && meta.country_zh) return meta.country_zh;
  if (locale === "fr" && meta.country_fr) return meta.country_fr;
  return formatCountryLabel(meta.countryen, locale) || meta.countryen || "";
}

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
          isPartOf: {
            "@type": "WebSite",
            name: siteTitle,
            url: SITE_ORIGIN,
            alternateName: ["絵巻物ビューアー", "Handscroll Viewer", "emakimono.com"],
          },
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

const Home = ({
  popularEmakis = [],
  themeHubs = [],
  heroScenesBySlug = {},
  heroStatsBySlug = {},
  mapEntries = [],
}) => {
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
      <HomeHero
        emakis={removeNestedArrayObj}
        heroScenesBySlug={heroScenesBySlug}
        heroStatsBySlug={heroStatsBySlug}
      />
      <HomeLatestScrolls />
      <TopRanking bcg="var(--clr-surface)" emakis={popularEmakis} />
      {SHOW_HOME_POLAROID_BOARD ? (
        <HomePublicBoards />
      ) : mapEntries.length > 0 ? (
        <section
          className="section-grid section-padding"
          aria-label={tCommon("worldMap.sectionTitle")}
          style={{ background: "var(--clr-surface)" }}
        >
          <Title sectiontitle={tCommon("worldMap.sectionTitle")} />
          <p className={worldMapStyles.lead}>{tCommon("worldMap.lead")}</p>
          <WorldScrollMap
            entries={mapEntries}
            t={tCommon}
            showList={false}
            showMapCta
          />
        </section>
      ) : null}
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
  let fullRanking = [];
  try {
    const pageViews = await fetchRankingPageViews();
    fullRanking = buildRankingData(pageViews, emakisData.length);
    popularEmakis = fullRanking.slice(0, 4);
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

  const heroCfg = getHomeHeroConfig(locale ?? "ja");
  const heroScenesBySlug = {};
  const heroStatsBySlug = {};
  const rankingMap = new Map(fullRanking.map((item, i) => [item.titleen, { ...item, rankIndex: i + 1 }]));
  for (const slug of heroCfg.slugs || []) {
    const rItem = rankingMap.get(slug);
    if (rItem) {
      heroStatsBySlug[slug] = {
        rank: rItem.rank || rItem.rankIndex || null,
        views: rItem.views ?? rItem.pageViews ?? rItem.pv ?? null,
      };
    }
    const found = emakisData.find((item) => item.titleen === slug);
    if (found && Array.isArray(found.emakis)) {
      heroScenesBySlug[slug] = {
        readingDirection: found.readingDirection || "rtl",
        scenes: (() => {
          const valid = found.emakis.filter((s) => s && s.src).map((s) => s.src);
          if (valid.length === 0) return [];
          const start = Math.max(0, Math.min(HERO_START_SCENE_BY_SLUG[slug] ?? 0, valid.length - 1));
          const rotated = [...valid.slice(start), ...valid.slice(0, start)];
          return rotated;
        })(),
      };
    }
  }

  const resolvedLocale = locale ?? "ja";
  const rawMapEntries = buildWorldMapEntries();
  const mapEntries = rawMapEntries.map(
    ({ meta, countryen, readingDirection, theme, ...rest }) => ({
      ...rest,
      countryen: countryen ?? null,
      readingDirection,
      theme: theme ?? null,
      displayTitle: emakiDisplayTitle(meta, resolvedLocale) || rest.titleen || "",
      countryLabel: localizeMapCountry(meta, resolvedLocale) || null,
    })
  );

  return {
    props: {
      popularEmakis,
      themeHubs,
      heroScenesBySlug,
      heroStatsBySlug,
      mapEntries,
      ...(await serverSideTranslations(resolvedLocale, ["common"])),
    },
    // /ranking と同様。人気枠を初回 HTML に載せ CLS を防ぐ
    revalidate: 86400,
  };
};

export default Home;
