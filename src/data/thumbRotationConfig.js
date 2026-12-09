import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";

// サムネイルを自動切り替えする周期（日数）: 7 = 週替わり, 1 = 日替わり
export const THUMB_ROTATION_DAYS = 7;

/**
 * 作品ごとの代表シーン候補と切り抜き位置（objectPosition）設定
 * - scenes: 0始まりの有効シーン番号配列（emakis 配列内のインデックス）、または { index, position } の配列
 * - position: デフォルトの CSS object-position（例: "center 35%", "right center"）
 */
export const THUMB_SCENES_BY_SLUG = {
  "Chōjū-jinbutsu-giga_first": {
    position: "center 55%",
    scenes: [6, 10, 14, 18],
  },
  "Chōjū-jinbutsu-giga_second": {
    position: "center 55%",
    scenes: [4, 8, 12, 16],
  },
  "Chōjū-jinbutsu-giga_third": {
    position: "center 50%",
    scenes: [3, 6, 9, 12],
  },
  "Chōjū-jinbutsu-giga_fourth": {
    position: "center 50%",
    scenes: [2, 5, 8, 10],
  },
  "jigokusoushi_anzyuin": {
    position: "center 45%",
    scenes: [1, 3, 5, 7],
  },
  "along_the_river_during_the_qingming_festival": {
    position: "center 50%",
    scenes: [8, 14, 20, 25],
  },
  "kusoushiemaki": {
    position: "center 45%",
    scenes: [2, 4, 6, 8, 10],
  },
  "kusouzu_kobayasieieitaku": {
    position: "center 40%",
    scenes: [0, 2, 4, 6],
  },
  "kusouzu_wellcome_noble_lady": {
    position: "center 45%",
    scenes: [1, 3, 5],
  },
  "kusouzumaki": {
    position: "center 45%",
    scenes: [1, 3, 5, 7],
  },
  "nine-stages-of-decay-empress-danrin": {
    position: "center 40%",
    scenes: [1, 3, 5, 7],
  },
  "genjimonogatari-emaki-tokugawa": {
    position: "center 40%",
    scenes: [0, 2, 4, 6],
  },
  "hyakki_utokyo": {
    position: "center 45%",
    scenes: [0, 3, 6, 9],
  },
  "rakuchu_rakugai_funaki": {
    position: "center 45%",
    scenes: [0, 2, 4, 6],
  },
};

function hashSlug(slug) {
  let h = 0;
  const s = String(slug || "");
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function resolveRotatingThumb(rawItem, nowMs = Date.now()) {
  if (!rawItem) {
    return { thumb: "", thumbObjectPosition: "center center" };
  }

  const slug = rawItem.titleen;
  const cfg = THUMB_SCENES_BY_SLUG[slug];
  const allScenes = Array.isArray(rawItem.emakis)
    ? rawItem.emakis.filter((s) => s && s.src)
    : [];
  const imageOnlyScenes = allScenes.filter((s) => s.cat !== "ekotoba");

  // 設定がある場合は候補シーンから一定周期（THUMB_ROTATION_DAYS）で選択
  if (cfg && Array.isArray(cfg.scenes) && cfg.scenes.length > 0 && allScenes.length > 0) {
    const periodIndex = Math.floor(nowMs / (1000 * 60 * 60 * 24 * THUMB_ROTATION_DAYS));
    const slot = (periodIndex + hashSlug(slug)) % cfg.scenes.length;
    const entry = cfg.scenes[slot];
    const targetIdx = typeof entry === "number" ? entry : entry?.index ?? 0;
    const clampedIdx = Math.max(0, Math.min(targetIdx, allScenes.length - 1));
    let chosenScene = allScenes[clampedIdx];
    // 万一 ekotoba を指した場合は最寄りの絵画シーンへフォールバック
    if (chosenScene?.cat === "ekotoba" && imageOnlyScenes.length > 0) {
      chosenScene = imageOnlyScenes[slot % imageOnlyScenes.length];
    }
    const position =
      (typeof entry === "object" && entry?.position) || cfg.position || "center center";

    if (chosenScene?.src) {
      return {
        thumb: buildCloudflareImageUrl(chosenScene.src),
        thumbObjectPosition: position,
      };
    }
  }

  // 未設定作品でも、thumb が未指定または壊れている場合は絵画シーンのみから自動ローテーション
  if ((!rawItem.thumb || rawItem.thumb === "") && imageOnlyScenes.length > 0) {
    const periodIndex = Math.floor(nowMs / (1000 * 60 * 60 * 24 * THUMB_ROTATION_DAYS));
    const maxCandidates = Math.min(imageOnlyScenes.length, 5);
    const slot = (periodIndex + hashSlug(slug)) % maxCandidates;
    return {
      thumb: buildCloudflareImageUrl(imageOnlyScenes[slot].src),
      thumbObjectPosition: "center center",
    };
  }

  return {
    thumb: rawItem.thumb || "",
    thumbObjectPosition: cfg?.position || "center center",
  };
}
