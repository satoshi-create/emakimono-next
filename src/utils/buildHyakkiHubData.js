import emakisMetadata from "@/data/scroll-metadata";
import { HYAKKI_CLUSTER_TITLEEN } from "@/libs/constants/discoveryLinks";
import { isWithdrawnScroll } from "@/libs/constants/withdrawnScrolls";
import { pickEmakiLocalizedFields } from "@/utils/emakiDisplayTitle";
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
      type: emaki.type ?? "絵巻",
      typeen: emaki.typeen ?? "Emaki",
      ...pickEmakiLocalizedFields(emaki),
      titleen: emaki.titleen,
      thumb: emaki.thumb ?? null,
      era: emaki.era ?? null,
      eraen: emaki.eraen ?? null,
      author: emaki.author ?? null,
      authoren: emaki.authoren ?? null,
      edition: emaki.edition ?? null,
    }));

  const hero =
    scrolls.find((s) => s.titleen === "hyakki_utokyo") ?? scrolls[0] ?? null;

  return {
    scrolls,
    heroThumb: hero?.thumb ?? null,
  };
}
