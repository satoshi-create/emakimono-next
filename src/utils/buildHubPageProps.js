import emakisData from "@/data/scroll-metadata";
import { filterEmakisForHub, getHubBySlug } from "@/libs/hubPages";
import {
  resolveHubDescription,
  resolveHubTitle,
} from "@/libs/hubLocale";
import { buildLocaleUrl, SITE_ORIGIN } from "@/libs/constants/dataSiteMeta";
import { removeNestedEmakisObj } from "@/utils/emakiList";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import { buildGenjiHubData } from "@/utils/buildGenjiHubData";
import { buildChojuGigaHubData } from "@/utils/buildChojuGigaHubData";
import { buildKusouzuHubData } from "@/utils/buildKusouzuHubData";
import { buildHyakkiHubData } from "@/utils/buildHyakkiHubData";
import { buildRakuchuRakugaiHubData } from "@/utils/buildRakuchuRakugaiHubData";

/**
 * 公開ボード一覧と linkedBoard をマージしてハブ用リンク配列を返す。
 *
 * @param {{
 *   relatedBoards?: object[],
 *   linkedBoard?: object | null,
 *   linkedBoardId?: string | null,
 * }} args
 * @returns {object[]}
 */
export function mergeHubBoardLinks({
  relatedBoards = [],
  linkedBoard = null,
  linkedBoardId = null,
} = {}) {
  const byId = new Map();
  relatedBoards.forEach((board) => {
    if (board?.id) byId.set(board.id, board);
  });
  if (linkedBoardId) {
    const existing = byId.get(linkedBoardId);
    byId.set(linkedBoardId, {
      ...(linkedBoard || {}),
      ...(existing || {}),
      id: linkedBoardId,
      title: existing?.title || linkedBoard?.title,
    });
  }
  return Array.from(byId.values());
}

/**
 * 動的ハブページ用 JSON-LD を組み立てる。
 *
 * @param {{
 *   locale: string,
 *   defaultLocale: string,
 *   meta: { siteTitle?: string },
 *   hub: object,
 *   items: object[],
 *   hubDirectoryTitle: string,
 * }} args
 * @returns {string}
 */
export function buildDynamicHubJsonLd({
  locale,
  defaultLocale,
  meta,
  hub,
  items,
  hubDirectoryTitle,
}) {
  const pageTitle = resolveHubTitle(hub, locale);
  const pageDesc = resolveHubDescription(hub, locale);
  const pageUrl = buildLocaleUrl(locale, hub.path, defaultLocale);

  const itemListElement = items
    .filter((item) => item.titleen)
    .map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: emakiDisplayTitle(item, locale),
      url: buildLocaleUrl(locale, `/${item.titleen}`, defaultLocale),
    }));

  const graph = [
    {
      "@type": "CollectionPage",
      "@id": pageUrl,
      name: pageTitle,
      description: pageDesc,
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
          name: hubDirectoryTitle,
          item: buildLocaleUrl(locale, "/hub", defaultLocale),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: pageTitle,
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
}

/**
 * hub/[slug] の getStaticProps 用データ整形。
 *
 * @param {{ slug?: string, locale?: string }} args
 * @returns {{ notFound: true } | { props: object }}
 */
export function buildHubPageProps({ slug, locale } = {}) {
  const hub = getHubBySlug(slug);
  if (!hub) {
    return { notFound: true };
  }

  let builtinHubData = null;
  if (slug === "chouju-giga") builtinHubData = buildChojuGigaHubData();
  else if (slug === "kusouzu") builtinHubData = buildKusouzuHubData();
  else if (slug === "hyakki") builtinHubData = buildHyakkiHubData();
  else if (slug === "rakuchu-rakugai")
    builtinHubData = buildRakuchuRakugaiHubData();

  const items = builtinHubData
    ? []
    : filterEmakisForHub(emakisData, hub).map((item) =>
        removeNestedEmakisObj(item)
      );

  return {
    props: {
      hub,
      items,
      builtinHubData,
      genjiChapters:
        slug === "genji-world" ? buildGenjiHubData().chapters : null,
    },
  };
}
