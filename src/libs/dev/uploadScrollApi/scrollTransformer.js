/**
 * Pure metadata / text transforms for local verification JSON
 * (bayeux_tapestry / papyrus_of_hunefer key contract).
 */

import {
  getPanelsConfig,
  buildViewerChapters,
  buildPanelsForViewer,
} from "@/libs/dev/uploadScrollApi/panelsPipeline";

export function sceneTextFields(scene) {
  if (!scene || typeof scene !== "object") {
    return {
      kobun: "",
      kobunen: "",
      gendaibun: "",
      gendaibunen: "",
      desc: "",
      descen: "",
      desc_zh: "",
      tansaku: null,
    };
  }
  const t =
    scene.text && typeof scene.text === "object" && !Array.isArray(scene.text)
      ? scene.text
      : scene;
  const kobun =
    typeof t.kobun === "string"
      ? t.kobun
      : typeof t.kotobagaki === "string"
        ? t.kotobagaki
        : typeof scene.text === "string"
          ? scene.text
          : "";
  const gendaibun =
    typeof t.gendaibun === "string"
      ? t.gendaibun
      : typeof t.modern === "string"
        ? t.modern
        : "";
  const desc =
    typeof t.desc === "string"
      ? t.desc
      : typeof scene.desc === "string"
        ? scene.desc
        : "";
  const descen =
    typeof t.descen === "string"
      ? t.descen
      : typeof t.en === "string"
        ? t.en
        : typeof scene.descen === "string"
          ? scene.descen
          : "";
  const desc_zh =
    typeof t.desc_zh === "string"
      ? t.desc_zh
      : typeof scene.desc_zh === "string"
        ? scene.desc_zh
        : "";
  const desc_fr =
    typeof t.desc_fr === "string"
      ? t.desc_fr
      : typeof scene.desc_fr === "string"
        ? scene.desc_fr
        : "";
  const desc_es =
    typeof t.desc_es === "string"
      ? t.desc_es
      : typeof scene.desc_es === "string"
        ? scene.desc_es
        : "";
  const desc_ko =
    typeof t.desc_ko === "string"
      ? t.desc_ko
      : typeof scene.desc_ko === "string"
        ? scene.desc_ko
        : "";
  const tansaku =
    (t.tansaku && typeof t.tansaku === "object" ? t.tansaku : null) ||
    (scene.tansaku && typeof scene.tansaku === "object" ? scene.tansaku : null);
  return {
    kobun,
    kobunen: typeof t.kobunen === "string" ? t.kobunen : "",
    gendaibun,
    gendaibunen: typeof t.gendaibunen === "string" ? t.gendaibunen : "",
    desc,
    descen,
    desc_zh,
    desc_fr,
    desc_es,
    desc_ko,
    tansaku,
  };
}

/** bayeux_tapestry 互換: sceneText は boolean */
export function normalizeSceneText(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const t = value.trim().toLowerCase();
    if (t === "true" || t === "1" || t === "yes") return true;
    if (t === "false" || t === "0" || t === "no" || t === "") return false;
  }
  return Boolean(value);
}

/** keyword / keywords → オブジェクト配列（文字列要素も許容） */
export function normalizeKeyword(meta) {
  const kw = meta?.keyword ?? meta?.keywords;
  if (Array.isArray(kw)) return kw;
  if (typeof kw === "string" && kw.trim()) return [kw];
  return [];
}

export function buildChapters(sceneList, usePanels) {
  if (usePanels) {
    return buildViewerChapters(sceneList);
  }
  return sceneList.map((scene, idx) => ({
    chapter: String(scene.id ?? scene.chapter ?? idx + 1),
    title: scene.title ?? "",
    titleen: scene.titleen ?? "",
    range: scene.range ?? null,
  }));
}

/**
 * @param {object} opts
 * @returns {object} metaJson (scroll-metadata/scrolls/{titleen}.json)
 */
export function buildMetaJson({
  scrollId,
  titleen,
  meta,
  thumbPublic,
  images,
  chapters,
  emakis,
  usePanels,
  panelConfig,
  originalStructure,
}) {
  const m = meta && typeof meta === "object" ? meta : {};
  const keyword = normalizeKeyword(m);

  return {
    id: m.id ?? scrollId,
    title: m.title || titleen,
    ...(m.title_en ? { title_en: m.title_en } : {}),
    titleen,
    // 新着順（検索モーダル / 最新の作品）ソートのため未設定時は登録日を付与
    publishedAt: m.publishedAt || new Date().toISOString().slice(0, 10),
    ...(m.title_zh ? { title_zh: m.title_zh } : {}),
    ...(m.title_fr ? { title_fr: m.title_fr } : {}),
    ...(m.title_es ? { title_es: m.title_es } : {}),
    ...(m.title_ko ? { title_ko: m.title_ko } : {}),
    author: m.author ?? "",
    authoren: m.authoren ?? "",
    ...(m.author_zh ? { author_zh: m.author_zh } : {}),
    ...(m.author_fr ? { author_fr: m.author_fr } : {}),
    ...(m.author_es ? { author_es: m.author_es } : {}),
    ...(m.author_ko ? { author_ko: m.author_ko } : {}),
    era: m.era ?? "",
    eraen: m.eraen ?? "",
    ...(m.era_zh ? { era_zh: m.era_zh } : {}),
    ...(m.era_fr ? { era_fr: m.era_fr } : {}),
    ...(m.era_es ? { era_es: m.era_es } : {}),
    ...(m.era_ko ? { era_ko: m.era_ko } : {}),
    type: m.type ?? "",
    typeen: m.typeen ?? "",
    ...(m.type_zh ? { type_zh: m.type_zh } : {}),
    ...(m.type_fr ? { type_fr: m.type_fr } : {}),
    ...(m.type_es ? { type_es: m.type_es } : {}),
    ...(m.type_ko ? { type_ko: m.type_ko } : {}),
    desc: m.desc ?? "",
    descen: m.descen ?? "",
    ...(m.desc_zh ? { desc_zh: m.desc_zh } : {}),
    ...(m.desc_fr ? { desc_fr: m.desc_fr } : {}),
    ...(m.desc_es ? { desc_es: m.desc_es } : {}),
    ...(m.desc_ko ? { desc_ko: m.desc_ko } : {}),
    thumb: m.thumb ?? thumbPublic,
    sceneText: normalizeSceneText(m.sceneText ?? false),
    sourceImage: m.sourceImage ?? "",
    ...(m.sourceImageen ? { sourceImageen: m.sourceImageen } : {}),
    ...(m.sourceImage_zh ? { sourceImage_zh: m.sourceImage_zh } : {}),
    ...(m.sourceImage_fr ? { sourceImage_fr: m.sourceImage_fr } : {}),
    ...(m.sourceImage_es ? { sourceImage_es: m.sourceImage_es } : {}),
    ...(m.sourceImage_ko ? { sourceImage_ko: m.sourceImage_ko } : {}),
    sourceImageUrl: m.sourceImageUrl ?? "",
    sourceAuthor: m.sourceAuthor ?? "",
    ...(m.sourceAuthoren ? { sourceAuthoren: m.sourceAuthoren } : {}),
    ...(m.sourceAuthor_zh ? { sourceAuthor_zh: m.sourceAuthor_zh } : {}),
    ...(m.sourceAuthor_fr ? { sourceAuthor_fr: m.sourceAuthor_fr } : {}),
    ...(m.sourceAuthor_es ? { sourceAuthor_es: m.sourceAuthor_es } : {}),
    ...(m.sourceAuthor_ko ? { sourceAuthor_ko: m.sourceAuthor_ko } : {}),
    sourceCollection: m.sourceCollection ?? "",
    sourceLicense: m.sourceLicense ?? "",
    reference:
      m.reference != null && m.reference !== "" ? m.reference : [],
    ...((m.reading_direction || m.readingDirection) === "ltr"
      ? { readingDirection: "ltr" }
      : {}),
    keyword,
    delivery: "local",
    images,
    chapters,
    emakis,
    ...(usePanels ? { panels: buildPanelsForViewer(panelConfig) } : {}),
    ...(originalStructure &&
    typeof originalStructure === "object" &&
    !Array.isArray(originalStructure)
      ? { originalStructure }
      : {}),
  };
}

export function buildScrollTextEntries(sceneList) {
  return sceneList.map((scene, idx) => {
    const tf = sceneTextFields(scene);
    const entry = {
      chapter: String(scene.id ?? scene.chapter ?? idx + 1),
      title: scene.title ?? "",
      titleen: scene.titleen ?? "",
      kobun: tf.kobun,
      gendaibun: tf.gendaibun,
      desc: tf.desc,
    };
    if (scene.title_zh) entry.title_zh = scene.title_zh;
    if (scene.title_fr) entry.title_fr = scene.title_fr;
    if (scene.title_es) entry.title_es = scene.title_es;
    if (scene.title_ko) entry.title_ko = scene.title_ko;
    if (tf.kobunen) entry.kobunen = tf.kobunen;
    if (tf.gendaibunen) entry.gendaibunen = tf.gendaibunen;
    if (tf.descen) entry.descen = tf.descen;
    if (tf.desc_zh) entry.desc_zh = tf.desc_zh;
    if (tf.desc_fr) entry.desc_fr = tf.desc_fr;
    if (tf.desc_es) entry.desc_es = tf.desc_es;
    if (tf.desc_ko) entry.desc_ko = tf.desc_ko;
    if (tf.tansaku) entry.tansaku = tf.tansaku;
    return entry;
  });
}

export function hasScrollTextContent(sceneList) {
  return sceneList.some((s) => {
    const tf = sceneTextFields(s);
    return (
      tf.kobun.trim() ||
      tf.kobunen.trim() ||
      tf.gendaibun.trim() ||
      tf.gendaibunen.trim() ||
      tf.desc.trim() ||
      tf.descen.trim() ||
      Boolean(tf.tansaku)
    );
  });
}

/** panels 正規化の薄いラッパ（executeLocalVerification 用） */
export function resolvePanelsConfig(panels) {
  return getPanelsConfig(Array.isArray(panels) ? panels : []);
}
