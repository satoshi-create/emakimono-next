/**
 * SceneCommentaryBar — 表示判定・スライス番号・本文プレーン等の Pure Logic。
 */
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import { findGeoSpotByScrollSpot } from "@/data/hub/rakuchuRakugaiGeoSpots";

export function computeActiveSliceNumber(data, navIndex, emakiCurrent) {
  const currentSliceItem = Array.isArray(data?.emakis)
    ? data.emakis[navIndex]
    : null;
  const emakis = data?.emakis;
  if (!Array.isArray(emakis)) {
    return (
      emakiCurrent?.panel_number ??
      emakiCurrent?.index ??
      (typeof navIndex === "number" ? navIndex + 1 : 1)
    );
  }
  const imageOrdinal = emakis
    .slice(0, navIndex + 1)
    .filter((e) => e.cat === "image").length;
  if (currentSliceItem?.cat === "image") {
    const direct =
      currentSliceItem.panel_number ??
      currentSliceItem.scene_id ??
      currentSliceItem.index;
    if (direct != null && Number.isFinite(Number(direct))) {
      return Number(direct);
    }
    return imageOrdinal > 0 ? imageOrdinal : 1;
  }
  if (currentSliceItem?.cat === "ekotoba") {
    const nextImage = emakis.slice(navIndex + 1).find((e) => e.cat === "image");
    if (nextImage) {
      const n = nextImage.panel_number ?? nextImage.scene_id ?? nextImage.index;
      if (n != null && Number.isFinite(Number(n))) return Number(n);
    }
    return imageOrdinal > 0 ? imageOrdinal : 1;
  }
  return (
    emakiCurrent?.panel_number ??
    emakiCurrent?.index ??
    (imageOrdinal > 0 ? imageOrdinal : 1)
  );
}

export function resolveBaseShareTitle(data, locale) {
  const { title } = data ?? {};
  return locale === "en"
    ? emakiDisplayTitle(data, locale)
    : `${title ?? ""}`.trim();
}

export function resolveActiveGeoSpot(titleen, byobu, selectedSpot) {
  const activeSpotId =
    byobu.isByobuSpotMode && byobu.activeByobuSpot?.id
      ? String(byobu.activeByobuSpot.id)
      : selectedSpot?.id
        ? String(selectedSpot.id)
        : null;
  if (!titleen || !activeSpotId) return null;
  return findGeoSpotByScrollSpot(titleen, activeSpotId);
}

export function derivePlainBody(emaki) {
  if (emaki.activeMode === "desc") return emaki.chapterTexts.desc;
  if (emaki.activeMode === "gendaibun") return emaki.chapterTexts.gendaibun;
  if (emaki.activeMode === "tansaku" || emaki.activeMode === "sou") {
    return (emaki.tansakuData?.summary || "").replace(/<[^>]+>/g, "").trim();
  }
  return emaki.chapterTexts.kobun;
}

export function deriveHasBody(byobu, spotDisplay, emaki, plainBody) {
  if (byobu.isByobuSpotMode) {
    return byobu.activeByobuSpot ? Boolean(spotDisplay?.spotBody) : true;
  }
  if (emaki.activeMode === "tansaku" || emaki.activeMode === "sou") {
    return Boolean(
      emaki.tansakuData &&
        (emaki.tansakuData.prompt ||
          (Array.isArray(emaki.tansakuData.motifs) &&
            emaki.tansakuData.motifs.length > 0) ||
          emaki.tansakuData.motif ||
          emaki.tansakuData.summary)
    );
  }
  return plainBody.length > 0;
}

export function deriveHasRest(hasBody, plainBody, locale) {
  const splitAt =
    locale === "en" ? plainBody.search(/\.\s/) : plainBody.indexOf("。");
  return hasBody && splitAt >= 0 && splitAt < plainBody.length - 1;
}

export function readMoreLabelForLocale(locale) {
  return locale === "en" ? "More ▾" : "もっと見る";
}