import fs from "fs";
import {
  SCROLL_METADATA_DIR,
  readScrollMetadata,
} from "@/libs/scroll-pipeline/scrollMetadataFs";

export const SPOT_KIND_OPTIONS = [
  "highlight",
  "character",
  "architecture",
  "ritual",
  "inscription",
  "detail",
];

export const SPOT_LOCALE_FIELDS = [
  { locale: "ja", nameKey: "name", descriptionKey: "description" },
  { locale: "en", nameKey: "nameen", descriptionKey: "descriptionen" },
  { locale: "zh", nameKey: "name_zh", descriptionKey: "description_zh" },
  { locale: "fr", nameKey: "name_fr", descriptionKey: "description_fr" },
  { locale: "es", nameKey: "name_es", descriptionKey: "description_es" },
  { locale: "ko", nameKey: "name_ko", descriptionKey: "description_ko" },
];

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isWorkMetadataFile(file) {
  if (typeof file !== "string" || !file.endsWith(".json")) return false;
  const base = file.slice(0, -".json".length);
  // `_order.json` 等のアンダースコア/ドット始まりは作品メタデータではない
  if (!base || base.startsWith("_") || base.startsWith(".")) return false;
  return true;
}

export function listScrollMetadataSlugs() {
  if (!fs.existsSync(SCROLL_METADATA_DIR)) return [];
  return fs
    .readdirSync(SCROLL_METADATA_DIR)
    .filter(isWorkMetadataFile)
    .map((file) => file.slice(0, -".json".length))
    .sort();
}

export function normalizeSpot(spot, context = {}) {
  if (!spot || typeof spot !== "object") return null;

  const names = {};
  const descriptions = {};
  for (const def of SPOT_LOCALE_FIELDS) {
    names[def.locale] = asText(spot[def.nameKey]);
    descriptions[def.locale] = asText(spot[def.descriptionKey]);
  }

  const numericX = Number(spot.x);
  const numericY = Number(spot.y);
  const kind = asText(spot.kind) || "highlight";
  const sliceIndex = Number.isInteger(context.sliceIndex)
    ? context.sliceIndex
    : Number.isInteger(spot.sliceIndex)
      ? spot.sliceIndex
      : null;

  return {
    ...spot,
    id: asText(spot.id),
    name: asText(spot.name),
    kind,
    x: Number.isFinite(numericX) ? numericX : null,
    y: Number.isFinite(numericY) ? numericY : null,
    names,
    descriptions,
    scope: context.scope || "slice",
    sliceIndex,
    sliceImageName: context.sliceImageName || null,
  };
}

export function buildWorkSpotCatalog(fileSlug, data) {
  const emakis = Array.isArray(data?.emakis) ? data.emakis : [];
  const imageSlices = emakis.filter((item) => item?.cat === "image");

  const slices = imageSlices.map((slice, sliceIndex) => {
    const sliceImageName = asText(slice.name) || asText(slice.src);
    const spots = (Array.isArray(slice.spots) ? slice.spots : [])
      .map((spot) =>
        normalizeSpot(spot, {
          scope: "slice",
          sliceIndex,
          sliceImageName,
        })
      )
      .filter(Boolean);

    return {
      sliceIndex,
      emakisIndex: emakis.indexOf(slice),
      imageName: sliceImageName,
      name: asText(slice.name),
      src: asText(slice.src),
      srcWidth: slice.srcWidth ?? null,
      srcHeight: slice.srcHeight ?? null,
      spots,
    };
  });

  const panoramaSpots = (Array.isArray(data?.spots) ? data.spots : [])
    .map((spot) =>
      normalizeSpot(spot, {
        scope: "panorama",
        sliceIndex: null,
        sliceImageName: null,
      })
    )
    .filter(Boolean);

  const spots = [...slices.flatMap((slice) => slice.spots), ...panoramaSpots];
  const titleen = asText(data?.titleen) || fileSlug;

  return {
    slug: titleen,
    fileSlug,
    titleen,
    title: asText(data?.title),
    title_en: asText(data?.title_en),
    type: asText(data?.type),
    typeen: asText(data?.typeen),
    thumb: asText(data?.thumb),
    readingDirection: data?.readingDirection === "ltr" ? "ltr" : "rtl",
    emakisCount: emakis.length,
    sliceCount: slices.length,
    sliceImages: slices.map((slice) => slice.imageName),
    hasPanoramaSpots: panoramaSpots.length > 0,
    panoramaSpots,
    slices,
    spots,
    spotCount: spots.length,
  };
}

export function aggregateSpotCatalog() {
  const works = [];

  for (const slug of listScrollMetadataSlugs()) {
    try {
      const loaded = readScrollMetadata(slug);
      if (!loaded) continue;
      works.push(buildWorkSpotCatalog(slug, loaded.data));
    } catch {
      // 壊れた JSON は他作品の表示を止めないようスキップ
    }
  }

  return {
    ok: true,
    works,
    summary: {
      totalWorks: works.length,
      totalSlices: works.reduce((sum, work) => sum + work.sliceCount, 0),
      totalSpots: works.reduce((sum, work) => sum + work.spotCount, 0),
    },
  };
}
