import {
  DISCOVERY_SPOTLIGHT_GROUPS,
  HYAKKI_CLUSTER_TITLEEN,
  RAKUCHU_RAKUGAI_CLUSTER_TITLEEN,
} from "@/libs/constants/discoveryLinks";
import {
  CHOUJU_GIGA_HUB_PATH,
  HOME_LATEST_SCROLLS,
  HYAKKI_HUB_PATH,
  KUSOUZU_HUB_PATH,
  RAKUCHU_RAKUGAI_HUB_PATH,
} from "@/libs/constants/links";
import { isChojuGigaScroll } from "@/utils/buildChojuGigaHubData";
import { isHyakkiClusterScroll } from "@/utils/buildHyakkiHubData";
import { isKusouzuScroll } from "@/utils/buildKusouzuHubData";
import { isRakuchuRakugaiClusterScroll } from "@/utils/buildRakuchuRakugaiHubData";

const CHOJU_TITLEENS = [
  "Chōjū-jinbutsu-giga_first",
  "Chōjū-jinbutsu-giga_second",
  "Chōjū-jinbutsu-giga_third",
  "Chōjū-jinbutsu-giga_fourth",
];

const collectKeywordSlugs = (item) => {
  const list = Array.isArray(item?.keyword) ? item.keyword : [];
  const slugs = new Set();
  for (const k of list) {
    const slug = typeof k === "string" ? k : k?.slug;
    if (slug) slugs.add(slug);
  }
  return slugs;
};

/**
 * current と candidate の共通タグ・時代・国・種別による関連度スコア。
 * 同一作品は除外し 0 を返す。
 */
export function scoreRelatedEmaki(current, candidate) {
  if (!current || !candidate) return 0;
  if (
    current.titleen &&
    candidate.titleen &&
    current.titleen === candidate.titleen
  ) {
    return 0;
  }
  let score = 0;
  const currentSlugs = collectKeywordSlugs(current);
  if (currentSlugs.size > 0) {
    for (const slug of collectKeywordSlugs(candidate)) {
      if (currentSlugs.has(slug)) score += 3;
    }
  }
  if (current.eraen && candidate.eraen && current.eraen === candidate.eraen) {
    score += 2;
  }
  if (
    current.countryen &&
    candidate.countryen &&
    current.countryen === candidate.countryen
  ) {
    score += 2;
  }
  if (
    current.typeen &&
    candidate.typeen &&
    current.typeen === candidate.typeen
  ) {
    score += 1;
  }
  return score;
}

/**
 * all から current 自身を除き、関連度スコア降順・titleen 昇順で上位 limit 件を返す。
 */
export function getRecommendedTitleens(current, all, limit = 6) {
  if (!current || !Array.isArray(all) || all.length === 0 || limit <= 0) {
    return [];
  }
  return all
    .filter(
      (candidate) =>
        candidate &&
        candidate.titleen &&
        candidate.titleen !== current.titleen
    )
    .map((candidate) => ({
      titleen: candidate.titleen,
      score: scoreRelatedEmaki(current, candidate),
    }))
    .sort((a, b) =>
      b.score !== a.score
        ? b.score - a.score
        : a.titleen.localeCompare(b.titleen)
    )
    .slice(0, limit)
    .map((entry) => entry.titleen);
}

/**
 * ビューア横レール用の「次に見る」プラン。
 * 累計ランキングではなくクラスター／最新を優先する。
 */
export function resolveViewerDiscoveryPlan(emaki, all = []) {
  const current = emaki?.titleen;
  if (!current) {
    return {
      titleKey: "discovery.railTitle",
      ctaHref: "/type/emaki",
      ctaKey: "discovery.ctaGallery",
      titleens: HOME_LATEST_SCROLLS.map((s) => s.titleen).slice(0, 5),
    };
  }

  if (isHyakkiClusterScroll(emaki)) {
    return {
      titleKey: "discovery.groupYokai",
      ctaHref: HYAKKI_HUB_PATH,
      ctaKey: "discovery.ctaHyakkiHub",
      titleens: HYAKKI_CLUSTER_TITLEEN.filter((t) => t !== current),
    };
  }

  if (isRakuchuRakugaiClusterScroll(emaki)) {
    return {
      titleKey: "rakuchuRakugaiHub.linkLabel",
      ctaHref: RAKUCHU_RAKUGAI_HUB_PATH,
      ctaKey: "rakuchuRakugaiHub.hubNudgeLabel",
      titleens: RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.filter((t) => t !== current),
      noExpand: true,
    };
  }

  if (isChojuGigaScroll(emaki)) {
    return {
      titleKey: "discovery.groupChoju",
      ctaHref: CHOUJU_GIGA_HUB_PATH,
      ctaKey: "discovery.ctaChojuHub",
      titleens: CHOJU_TITLEENS.filter((t) => t !== current),
    };
  }

  if (isKusouzuScroll(emaki)) {
    const group = DISCOVERY_SPOTLIGHT_GROUPS.find((g) => g.id === "rokudo");
    return {
      titleKey: group.titleKey,
      ctaHref: KUSOUZU_HUB_PATH,
      ctaKey: "discovery.ctaKusouzuHub",
      titleens: (group?.titleens || []).filter((t) => t !== current),
    };
  }

  const matched = DISCOVERY_SPOTLIGHT_GROUPS.find((g) =>
    g.titleens.includes(current)
  );
  if (matched) {
    return {
      titleKey: matched.titleKey,
      ctaHref: matched.ctaHref,
      ctaKey: matched.ctaKey,
      titleens: matched.titleens.filter((t) => t !== current),
    };
  }

  if (Array.isArray(all) && all.length > 0) {
    return {
      titleKey: "discovery.railTitle",
      ctaHref: "/type/emaki",
      ctaKey: "discovery.ctaGallery",
      titleens: getRecommendedTitleens(emaki, all),
    };
  }

  const latest = HOME_LATEST_SCROLLS.map((s) => s.titleen).filter(
    (t) => t !== current
  );
  return {
    titleKey: "discovery.railTitle",
    ctaHref: "/type/emaki",
    ctaKey: "discovery.ctaGallery",
    titleens: latest.slice(0, 5),
  };
}

/** プランの titleens に最新枠を足して上限まで埋める（重複除外） */
export function expandDiscoveryTitleens(
  planTitleens,
  currentTitleen,
  limit = 6,
  noExpand = false
) {
  const skipLatestFill =
    noExpand ||
    (currentTitleen &&
      RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.includes(currentTitleen));
  if (skipLatestFill) {
    return [...(planTitleens || [])].slice(0, limit);
  }
  const seen = new Set([currentTitleen, ...(planTitleens || [])]);
  const out = [...(planTitleens || [])];
  for (const { titleen } of HOME_LATEST_SCROLLS) {
    if (out.length >= limit) break;
    if (seen.has(titleen)) continue;
    seen.add(titleen);
    out.push(titleen);
  }
  return out.slice(0, limit);
}
