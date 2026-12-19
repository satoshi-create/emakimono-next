import fs from "fs";
import path from "path";
import type { EmakiMetadata } from "@/types/emaki";
import {
  mergeBayeuxScrollMetadata,
  type BayeuxPanelsAndInscriptions,
} from "@/data/bayeux-tapestry/mergeBayeuxMetadata";

/**
 * =============================================================================
 * 1. 定数・順序整合ヘルパー
 * =============================================================================
 */
const ORDER_JSON_BASENAME = "_order.json";
// 本番ビルド時（getStaticProps 等）の O(N^2) ディスク全読みを防ぐためのインメモリキャッシュ
let prodCache: EmakiMetadata[] | null = null;

function assembleList(
  map: Map<string, EmakiMetadata>,
  order: string[]
): EmakiMetadata[] {
  return order.map((titleen) => {
    const item = map.get(titleen);
    if (!item) {
      throw new Error(`Missing scroll metadata for titleen: ${titleen}`);
    }
    return item;
  });
}

/**
 * =============================================================================
 * 2. サーバー専用フレッシュメタデータローダー (loadEmakiMetadataFresh)
 * -----------------------------------------------------------------------------
 * getStaticProps 等でディスク上の scroll JSON を都度読む（サーバー専用）。
 * =============================================================================
 */
export function loadEmakiMetadataFresh(): EmakiMetadata[] {
  if (typeof window !== "undefined") {
    throw new Error("loadEmakiMetadataFresh() is server-only");
  }
  if (process.env.NODE_ENV === "production" && prodCache) {
    return prodCache;
  }

  const scrollsDir = path.join(
    process.cwd(),
    "src/data/scroll-metadata/scrolls"
  );
  const orderPath = path.join(scrollsDir, ORDER_JSON_BASENAME);
  const order = JSON.parse(fs.readFileSync(orderPath, "utf8")) as string[];

  const bayeuxExtraPath = path.join(
    process.cwd(),
    "src/data/bayeux-tapestry/bayeux_panels.json"
  );
  let bayeuxExtra: BayeuxPanelsAndInscriptions | null = null;

  const map = new Map<string, EmakiMetadata>();
  for (const titleen of order) {
    const filePath = path.join(scrollsDir, `${titleen}.json`);
    let item = JSON.parse(fs.readFileSync(filePath, "utf8")) as EmakiMetadata;
    if (titleen === "bayeux_tapestry") {
      if (!bayeuxExtra) {
        bayeuxExtra = JSON.parse(
          fs.readFileSync(bayeuxExtraPath, "utf8")
        ) as BayeuxPanelsAndInscriptions;
      }
      item = mergeBayeuxScrollMetadata(item, bayeuxExtra);
    }
    map.set(titleen, item);
  }

  const result = assembleList(map, order);
  if (process.env.NODE_ENV === "production") {
    prodCache = result;
  }
  return result;
}

export default { loadEmakiMetadataFresh };