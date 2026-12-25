/**
 * 絵巻メタ data からスポット編集・パノラマストリップ用設定を1箇所で解決する。
 */
import {
  DEFAULT_SPOT_MASTERS,
  getRakuchuSpotKindClass,
} from "./rakuchuSpotPreset";

/** 汎用 `spot.kind` → spotPinsStyles.js / globals.css (.sp-*) のクラスキー */
const GENERIC_SPOT_KIND_CLASS_BY_KIND = {
  highlight: "pinHighlight",
  character: "pinCharacter",
  architecture: "pinArchitecture",
  ritual: "pinRitual",
  inscription: "pinInscription",
  detail: "pinDetail",
};

/**
 * 汎用 `spot.kind` に対応するピンスタイルクラスを解決する。
 * 未知の kind や未指定時は空文字を返し、呼び出し側のプリセットへフォールバックさせる。
 *
 * @param {{ kind?: string } | null | undefined} spot
 * @param {Record<string, string> | undefined} styles
 * @returns {string}
 */
export function getGenericSpotKindClass(spot, styles) {
  const kind =
    typeof spot?.kind === "string" ? spot.kind.trim().toLowerCase() : "";
  const styleKey = GENERIC_SPOT_KIND_CLASS_BY_KIND[kind];
  if (!styleKey) return "";
  return styles?.[styleKey] ?? "";
}

/**
 * @param {Record<string, unknown> | null | undefined} data 絵巻メタ（titleen / spots / panels 等）
 * @returns {{
 *   usePanoramaStrip: boolean,
 *   masterSpots: unknown[],
 *   getSpotKindClass: ((spot: any, styles?: Record<string, string>) => string) | undefined,
 * }}
 */
export function resolveScrollSpotConfig(data, options = {}) {
  const titleen = String(data?.titleen || "");
  const isRakuchu = titleen.startsWith("rakuchu_rakugai");
  const hasPanelsPipeline =
    Array.isArray(data?.panels) && data.panels.length > 0;
  const hasSliceSpots =
    Array.isArray(data?.emakis) &&
    data.emakis.some((s) => Array.isArray(s?.spots) && s.spots.length > 0);
  const usePanoramaStrip =
    typeof options.hasPanoramaSpots === "boolean"
      ? options.hasPanoramaSpots
      : Boolean(Array.isArray(data?.spots) || hasPanelsPipeline || hasSliceSpots);

  let masterSpots = [];
  if (isRakuchu) {
    masterSpots = DEFAULT_SPOT_MASTERS;
  } else if (Array.isArray(data?.spotMasters)) {
    masterSpots = data.spotMasters;
  }

  const getSpotKindClass = (spot, styles) => {
    const genericClass = getGenericSpotKindClass(spot, styles);
    if (genericClass) return genericClass;
    if (isRakuchu) return getRakuchuSpotKindClass(spot, styles);
    return "";
  };

  return { usePanoramaStrip, masterSpots, getSpotKindClass };
}