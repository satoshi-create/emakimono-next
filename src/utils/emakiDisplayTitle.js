/**
 * Returns true when the active locale is Japanese.
 *
 * @param {string} [locale]
 * @returns {boolean}
 */
export function isJa(locale) {
  return locale === "ja";
}

/**
 * @param {string} [locale]
 * @returns {boolean}
 */
export function isZhLocale(locale) {
  return (
    locale === "zh-Hans" ||
    locale === "zh-Hant" ||
    (typeof locale === "string" && locale.startsWith("zh"))
  );
}

/**
 * @param {string} [locale]
 * @returns {string[]}
 */
function localeFieldSuffixes(locale) {
  if (!locale || locale === "ja" || locale === "en") return [];
  const out = [];
  if (isZhLocale(locale)) {
    out.push("_zhHans", "_zh", "zh");
  }
  const underscore = locale.includes("-")
    ? `_${locale.replace(/-/g, "_")}`
    : `_${locale}`;
  out.push(underscore, `_${locale}`);
  const camel = locale.replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
  out.push(camel);
  const cap =
    locale.charAt(0).toUpperCase() +
    locale.slice(1).replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
  out.push(cap);
  return [...new Set(out)];
}

/**
 * @param {Record<string, any>} item
 * @param {string} baseKey
 * @param {string} [locale]
 * @returns {string}
 */
function pickLocalizedBaseKey(item, baseKey, locale) {
  if (!item) return "";
  for (const suf of localeFieldSuffixes(locale)) {
    const keys = [
      `${baseKey}${suf}`,
      `${baseKey}${suf.replace(/^_/, "")}`,
    ];
    for (const k of keys) {
      const v = item[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return "";
}

/**
 * Locale-aware spot display name (name / nameen / zh variants).
 *
 * @param {{ name?: string, nameen?: string, name_en?: string, name_zh?: string, name_zhHans?: string, namezh?: string }} spot
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedSpotName(spot, locale) {
  if (!spot) return "";
  if (locale === "ja") {
    return spot.name || "";
  }
  const localized = pickLocalizedBaseKey(spot, "name", locale);
  if (localized) return localized;
  if (isZhLocale(locale)) {
    return (
      spot.name_zhHans ||
      spot.name_zh ||
      spot.namezh ||
      spot.nameen ||
      spot.name_en ||
      spot.name ||
      ""
    );
  }
  return spot.nameen || spot.name_en || spot.name || "";
}

/**
 * Quiz choice / rank label with locale fallback (ja vs non-ja).
 *
 * @param {{ labelJa?: string, labelEn?: string, label_zh?: string, label_zhHans?: string }} item
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedQuizLabel(item, locale) {
  if (!item) return "";
  if (locale === "ja") {
    return item.labelJa || item.labelEn || "";
  }
  return item.labelEn || item.labelJa || "";
}

/**
 * Resolves a localized field from an object with English fallback for non-Japanese locales.
 *
 * @param {Record<string, any>} item
 * @param {string} baseKey
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedField(item, baseKey, locale) {
  if (!item) return "";
  const cap = baseKey.charAt(0).toUpperCase() + baseKey.slice(1);
  if (locale === "ja") {
    return (
      item[baseKey] ||
      item[`${baseKey}Ja`] ||
      item[`${baseKey}_en`] ||
      item[`${baseKey}en`] ||
      item[`${baseKey}En`] ||
      ""
    );
  }
  const localized = pickLocalizedBaseKey(item, baseKey, locale);
  if (localized) return localized;
  if (isZhLocale(locale)) {
    return (
      item[`${baseKey}_zhHans`] ||
      item[`${baseKey}_zh`] ||
      item[`${baseKey}zh`] ||
      item[`${baseKey}Zh`] ||
      item[`${baseKey}_en`] ||
      item[`${baseKey}en`] ||
      item[`${baseKey}En`] ||
      item[baseKey] ||
      item[`${baseKey}Ja`] ||
      ""
    );
  }
  return (
    item[`${baseKey}_en`] ||
    item[`${baseKey}en`] ||
    item[`${baseKey}En`] ||
    item[baseKey] ||
    item[`${baseKey}Ja`] ||
    ""
  );
}

/**
 * 作品オブジェクトから多言語 title / desc 系フィールドを漏れなく抽出する。
 * ハブ scrolls 組み立てでスプレッドし、ロケール虫食いを防ぐ。
 *
 * @param {Record<string, any>} item
 * @returns {Record<string, any>}
 */
export function pickEmakiLocalizedFields(item) {
  if (!item || typeof item !== "object") return {};
  const out = {};
  for (const [key, value] of Object.entries(item)) {
    if (value == null || value === "") continue;
    const isTitle =
      key === "title" ||
      key === "titleen" ||
      key === "titlezh" ||
      key.startsWith("title_");
    const isDesc =
      key === "desc" ||
      key === "descen" ||
      key === "desczh" ||
      key.startsWith("desc_");
    if (isTitle || isDesc) out[key] = value;
  }
  return out;
}

/**
 * Locale-aware display title for an emaki scroll.
 * URL / analytics id remains `titleen`; optional `title_en` is English UI/SEO only.
 *
 * @param {{ title?: string, titleen?: string, title_en?: string, title_zh?: string, title_zhHans?: string }} data
 * @param {string} [locale]
 * @returns {string}
 */
export function emakiDisplayTitle(data, locale) {
  if (!data) return "";
  if (locale === "ja") {
    return data.title || "";
  }
  const localized = pickLocalizedBaseKey(data, "title", locale);
  if (localized) return localized;
  if (locale === "zh-Hans") {
    return (
      data.title_zhHans ||
      data.title_zh ||
      data.titlezh ||
      data.title_en ||
      data.title ||
      ""
    );
  }
  return data.title_en || data.title || "";
}


/**
 * ハブ定義オブジェクトからロケールに応じたタイトルを解決する（全言語対応）
 */
export function getLocalizedHubTitle(hub, locale) {
  if (!hub || typeof hub !== "object") return "";
  if (locale === "ja") return hub.titleJa || hub.titleEn || "";
  if (locale === "en") return hub.titleEn || hub.titleJa || "";
  if (locale === "zh-Hans") return hub.titleZh || hub.titleEn || hub.titleJa || "";
  const cap = locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
  return hub[`title${cap}`] || hub.titleEn || hub.titleJa || "";
}

/**
 * キーワード・人物オブジェクトからロケールに応じた表示名を解決する
 */
export function getLocalizedEntityName(entity, locale) {
  if (!entity || typeof entity !== "object") return "";
  if (locale === "ja") return entity.name || entity.id || "";
  return (
    getLocalizedField(entity, "name", locale) ||
    entity.nameen ||
    entity.id ||
    entity.name ||
    ""
  );
}

const TYPE_LABELS = {
  emaki: {
    ja: "絵巻",
    en: "Picture Scroll (Emaki)",
    "zh-Hans": "绘卷",
    fr: "Rouleau narratif (Emaki)",
    es: "Rollo narrativo (Emaki)",
    ko: "에마키 (두루마리 그림)",
  },
  byobu: {
    ja: "屏風",
    en: "Folding Screen",
    "zh-Hans": "屏风",
    fr: "Paravent",
    es: "Biombo",
    ko: "병풍",
  },
  handscroll: {
    ja: "長巻",
    en: "Handscroll",
    "zh-Hans": "长卷",
    fr: "Rouleau horizontal",
    es: "Rollo horizontal",
    ko: "장권",
  },
  tapestry: {
    ja: "タペストリー",
    en: "Tapestry",
    "zh-Hans": "挂毯",
    fr: "Tapisserie",
    es: "Tapiz",
    ko: "태피스트리",
  },
  birdseye: {
    ja: "鳥瞰図",
    en: "Bird's-eye View",
    "zh-Hans": "鸟瞰图",
    fr: "Vue à vol d'oiseau",
    es: "Vista aérea",
    ko: "조감도",
  },
  papyrus_scroll: {
    ja: "パピルス絵巻",
    en: "Papyrus Scroll",
    "zh-Hans": "纸草画卷",
    fr: "Rouleau de papyrus",
    es: "Rollo de papiro",
    ko: "파피루스 두루마리",
  },
  "papyrus-scroll": {
    ja: "パピルス絵巻",
    en: "Papyrus Scroll",
    "zh-Hans": "纸草画卷",
    fr: "Rouleau de papyrus",
    es: "Rollo de papiro",
    ko: "파피루스 두루마리",
  },
  screenfold_codex: {
    ja: "蛇腹絵文書（コデックス）",
    en: "Screenfold Codex",
    "zh-Hans": "折屏式抄本",
    fr: "Codex en accordéon",
    es: "Códice en biombo",
    ko: "병풍식 그림문서 (코덱스)",
  },
  "screenfold-codex": {
    ja: "蛇腹絵文書（コデックス）",
    en: "Screenfold Codex",
    "zh-Hans": "折屏式抄本",
    fr: "Codex en accordéon",
    es: "Códice en biombo",
    ko: "병풍식 그림문서 (코덱스)",
  },
};

const COUNTRY_LABELS = {
  japan: { ja: "日本", en: "Japan", "zh-Hans": "日本", fr: "Japon", es: "Japón", ko: "일본" },
  china: { ja: "中国", en: "China", "zh-Hans": "中国", fr: "Chine", es: "China", ko: "중국" },
  france: { ja: "フランス", en: "France", "zh-Hans": "法国", fr: "France", es: "Francia", ko: "프랑스" },
  egypt: { ja: "古代エジプト", en: "Ancient Egypt", "zh-Hans": "古埃及", fr: "Égypte antique", es: "Antiguo Egipto", ko: "고대 이집트" },
  mesoamerica: { ja: "メソアメリカ", en: "Mesoamerica", "zh-Hans": "中美洲", fr: "Mésoamérique", es: "Mesoamérica", ko: "메소아메리카" },
};

export function formatCountryLabel(rawCountry, locale = "en") {
  const key = String(rawCountry || "").trim().toLowerCase();
  const entry = COUNTRY_LABELS[key];
  if (entry) return entry[locale] || entry.en;
  return rawCountry || "";
}

const ERA_LABELS = {
  heiann: { ja: "平安時代", en: "Heian", "zh-Hans": "平安时代", fr: "Époque de Heian", es: "Período Heian", ko: "헤이안 시대" },
  heian: { ja: "平安時代", en: "Heian", "zh-Hans": "平安时代", fr: "Époque de Heian", es: "Período Heian", ko: "헤이안 시대" },
  kamakura: { ja: "鎌倉時代", en: "Kamakura", "zh-Hans": "镰仓时代", fr: "Époque de Kamakura", es: "Período Kamakura", ko: "가마쿠라 시대" },
  muromachi: { ja: "室町時代", en: "Muromachi", "zh-Hans": "室町时代", fr: "Époque de Muromachi", es: "Período Muromachi", ko: "무로마치 시대" },
  aduchimomoyama: { ja: "安土桃山時代", en: "Azuchi-Momoyama", "zh-Hans": "安土桃山时代", fr: "Époque Azuchi-Momoyama", es: "Período Azuchi-Momoyama", ko: "아즈치모모야마 시대" },
  "azuchi-momoyama": { ja: "安土桃山時代", en: "Azuchi-Momoyama", "zh-Hans": "安土桃山时代", fr: "Époque Azuchi-Momoyama", es: "Período Azuchi-Momoyama", ko: "아즈치모모야마 시대" },
  "azuchi-momoyama-edo": { ja: "安土桃山〜江戸時代", en: "Azuchi-Momoyama – Edo", "zh-Hans": "安土桃山至江户时代", fr: "Azuchi-Momoyama – Edo", es: "Azuchi-Momoyama – Edo", ko: "아즈치모모야마~에도 시대" },
  edo: { ja: "江戸時代", en: "Edo", "zh-Hans": "江户时代", fr: "Époque d'Edo", es: "Período Edo", ko: "에도 시대" },
  meiji: { ja: "明治時代", en: "Meiji", "zh-Hans": "明治时代", fr: "Ère Meiji", es: "Era Meiji", ko: "메이지 시대" },
  showa: { ja: "昭和時代", en: "Shōwa", "zh-Hans": "昭和时代", fr: "Ère Shōwa", es: "Era Shōwa", ko: "쇼와 시대" },
  "northern-song": { ja: "北宋時代", en: "Northern Song", "zh-Hans": "北宋", fr: "Song du Nord", es: "Song del Norte", ko: "북송 시대" },
  medieval: { ja: "中世（11世紀）", en: "Medieval (11th c.)", "zh-Hans": "中世纪（11世纪）", fr: "Moyen Âge (XIe s.)", es: "Medieval (s. XI)", ko: "중세 (11세기)" },
  "ancient-egypt": { ja: "古代エジプト新王国時代（第19王朝）", en: "Ancient Egypt (19th Dynasty)", "zh-Hans": "古埃及新王国时期（第十九王朝）", fr: "Nouvel Empire (XIXe dynastie)", es: "Imperio Nuevo (Dinastía XIX)", ko: "고대 이집트 신왕국 (제19왕조)" },
  mesoamerica: { ja: "先コロンブス期・後古典期メソアメリカ（16世紀）", en: "Postclassic Mesoamerica (16th c.)", "zh-Hans": "前哥伦布时期·后古典期中美洲（16世纪）", fr: "Mésoamérique postclassique (XVIe s.)", es: "Mesoamérica posclásica (s. XVI)", ko: "선콜럼버스기·후고전기 메소아메리카 (16세기)" },
  "classical-greece": { ja: "古代ギリシャ", en: "Classical Greece", "zh-Hans": "古希腊", fr: "Grèce antique", es: "Antigua Grecia", ko: "고대 그리스" },
  renaissance: { ja: "ルネサンス", en: "Renaissance", "zh-Hans": "文艺复兴", fr: "Renaissance", es: "Renacimiento", ko: "르네상스" },
  "14th-century": { ja: "14世紀", en: "14th Century", "zh-Hans": "14世纪", fr: "XIVe siècle", es: "Siglo XIV", ko: "14세기" },
  modern: { ja: "現代", en: "Modern", "zh-Hans": "现代", fr: "Époque moderne", es: "Época moderna", ko: "현대" },
};

export function formatTypeLabel(rawType, locale = "en") {
  const key = String(rawType || "").trim().toLowerCase();
  const entry = TYPE_LABELS[key];
  if (entry) return entry[locale] || entry.en;
  return rawType || "";
}

export function formatEraLabel(rawEra, locale = "en") {
  const key = String(rawEra || "").trim().toLowerCase();
  const entry = ERA_LABELS[key];
  if (entry) return entry[locale] || entry.en;
  return rawEra || "";
}

/**
 * 日本語の時代バッジ用ラベル。語尾の「時代」二重連結を防ぐ。
 * 例: eraen=ancient-egypt → 「古代エジプト新王国時代（第19王朝）時代」にならない
 */
export function formatEraBadgeLabel(rawEra, rawEraen) {
  const key = String(rawEraen || "").trim().toLowerCase();
  const base = ERA_LABELS[key]?.ja || rawEra || rawEraen || "";
  if (!base) return "";
  if (/時代|[（(]$/.test(base)) return base;
  return `${base}時代`;
}
