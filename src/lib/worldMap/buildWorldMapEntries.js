import worldMapOrigins from "@/data/features/worldMapOrigins.json";
import emakiMetadataList from "@/data/scroll-metadata";
import { resolveRotatingThumb } from "@/data/thumbRotationConfig";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";

function resolveMapThumbUrl(thumbOrPath) {
  const raw = thumbOrPath || "";
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/thumb/")) return raw;
  return buildCloudflareImageUrl(raw, [], { width: 480 });
}

/**
 * Join curated map coordinates with scroll metadata for /map.
 * @returns {Array<{
 *   titleen: string,
 *   lat: number,
 *   lng: number,
 *   region: string,
 *   featured: boolean,
 *   theme?: string,
 *   countryen: string,
 *   thumb: string,
 *   readingDirection: "ltr" | "rtl",
 * }>}
 */
export function buildWorldMapEntries() {
  const bySlug = new Map(
    emakiMetadataList.map((item) => [item.titleen, item])
  );

  return Object.entries(worldMapOrigins).flatMap(([titleen, origin]) => {
    const meta = bySlug.get(titleen);
    if (!meta) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[worldMap] missing metadata for ${titleen}`);
      }
      return [];
    }
    const { thumb } = resolveRotatingThumb(meta);
    const thumbSrc = resolveMapThumbUrl(thumb || meta.thumb);

    return [
      {
        titleen,
        lat: origin.lat,
        lng: origin.lng,
        region: origin.region || "other",
        featured: Boolean(origin.featured),
        theme: origin.theme ?? null,
        thumb: thumbSrc,
        countryen: meta.countryen ?? null,
        readingDirection: meta.readingDirection === "ltr" ? "ltr" : "rtl",
        meta,
      },
    ];
  });
}