import emakisMetadata from "@/data/scroll-metadata";
import { HYAKKI_CLUSTER_TITLEEN } from "@/libs/constants/discoveryLinks";
import { isWithdrawnScroll } from "@/libs/constants/withdrawnScrolls";
import { removeNestedEmakisObj } from "@/utils/func";

const TITLEEN_SET = new Set(HYAKKI_CLUSTER_TITLEEN);

/** Scroll belongs to the hyakki / tsukumogami discovery cluster. */
export function isHyakkiClusterScroll(emaki) {
  return TITLEEN_SET.has(emaki?.titleen);
}

/**
 * Hub data for /hyakki/chapters.
 * Order follows HYAKKI_CLUSTER_TITLEEN (stable curation).
 */
export function buildHyakkiHubData() {
  const byTitleen = new Map(
    emakisMetadata
      .filter(
        (emaki) =>
          isHyakkiClusterScroll(emaki) && !isWithdrawnScroll(emaki.titleen)
      )
      .map((emaki) => [emaki.titleen, removeNestedEmakisObj(emaki)])
  );

  const scrolls = HYAKKI_CLUSTER_TITLEEN.map((titleen) => byTitleen.get(titleen))
    .filter(Boolean)
    .map((emaki) => ({
      titleen: emaki.titleen,
      type: emaki.type ?? "絵巻",
      typeen: emaki.typeen ?? "Emaki",
      title: emaki.title,
      title_en: emaki.title_en ?? null,
      title_zh: emaki.title_zh ?? null,
      title_fr: emaki.title_fr ?? null,
      title_es: emaki.title_es ?? null,
      title_ko: emaki.title_ko ?? null,
      thumb: emaki.thumb ?? null,
      era: emaki.era ?? null,
      eraen: emaki.eraen ?? null,
      author: emaki.author ?? null,
      authoren: emaki.authoren ?? null,
      desc: emaki.desc ?? null,
      descen: emaki.descen ?? null,
      edition: emaki.edition ?? null,
    }));

  const hero =
    scrolls.find((s) => s.titleen === "hyakki_utokyo") ?? scrolls[0] ?? null;

  return {
    scrolls,
    heroThumb: hero?.thumb ?? null,
  };
}
