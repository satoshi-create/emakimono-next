export const COMMON_TOP_SECTIONS = [
  "nav", "home", "viewer", "polaroid", "polaroidBoard", "quiz", "guide",
  "ranking", "kusouzuHub", "choujuGigaHub", "hyakkiHub", "rakuchuRakugaiHub",
  "timeline", "about", "copyright", "privacy", "terms",
];

export const MAIN_PAGE_PATHS = [
  { label: "Home", path: "/" },
  { label: "Guide", path: "/guide" },
  { label: "About", path: "/about" },
  { label: "Hub index", path: "/hub" },
  { label: "Ranking", path: "/ranking" },
  { label: "Timeline", path: "/timeline" },
  { label: "Polaroid Boards (Public)", path: "/board/public" },
  { label: "Polaroid Boards (Personal)", path: "/board/personal" },
  { label: "Copyright", path: "/copyright" },
];

const SAME_AS_EN_EXACT = new Set([
  "Handscroll Viewer", "emakimono-next", "EN", "JA", "简体", "FR",
  "Q{{n}}", "ON", "OFF", "NEW", "About", "Contact", "Guide", "Quiz",
  "Ebiki", "Byōbu", "Byobu", "Manga", "Anime", "Kusōzu",
  "Chōjū-jinbutsu-giga", "Hyakki Yagyō & Tsukumogami", "Rakuchū-rakugai-zu",
  "BY", "NC", "ND", "SA", "CC0", "CC BY", "CC BY-SA", "CC BY-NC", "CC BY-ND",
  "Wikimedia Commons", "({{count}})", "#{{order}}", "#{{rank}}",
  "CC0 1.0 Universal", "No", "Attribution", "Sections", "Site",
  "Impermanence", "Culture", "Service", "Kyoto",
  "Question {{current}} / {{total}}", "{{month}} {{year}}", "Phase {{stage}}",
  "◯", "✕", "—", "-",
]);

const SAME_AS_EN_KEY_PATTERNS = [
  /^polaroid\.reactions\[\d+\]\.emoji$/,
  /^polaroid\.chapterDecoration$/,
  /^polaroid\.modePolaroid$/,
  /^polaroid\.themes\.miyabi$/,
  /^polaroid\.footer\.(publicBoard|personalBoard)$/,
  /^polaroid\.shareSheet\.igShareTitle$/,
  /^polaroidBoard\.(publicTab|personalTab|menuAria|countProgress|modeUnique|polaroidCount)$/,
  /En$/,
  /^languageSwitcher\.[^.]+\.(ariaLabel|short)$/,
  /^footer\.copyright$/,
  /^mangaRoots\.hellModern$/,
  /^copyright\.sections\.cc\.conditions\[\d+\]\.code$/,
  /^copyright\.sections\.cc\.rows\[\d+\]\.name$/,
  /^copyright\.sections\.sources\.links\[\d+\]\.name$/,
  /^meta\.(siteTitle|siteType|siteIcon)$/,
];

export function flattenLeafStrings(value, prefix = "") {
  const out = {};
  if (value === null || value === undefined) return out;
  if (typeof value === "string") {
    if (prefix) out[prefix] = value;
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      Object.assign(out, flattenLeafStrings(item, prefix + "[" + index + "]"));
    });
    return out;
  }
  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const next = prefix ? prefix + "." + key : key;
      Object.assign(out, flattenLeafStrings(child, next));
    }
  }
  return out;
}

function isSameAsEnAllowed(value) {
  const s = String(value).trim();
  if (!s) return true;
  if (SAME_AS_EN_EXACT.has(s)) return true;
  if (/^https?:\/\//i.test(s)) return true;
  if (/^[\s\p{P}\p{S}]+$/u.test(s)) return true;
  return false;
}

function isSameAsEnAllowedForKey(locale, key, value) {
  if (isSameAsEnAllowed(value)) return true;
  if (locale === "fr" && (key === "source" || key === "sourceAttribution.labelSource" || key === "sourceAttribution.labelModified")) return true;
  return SAME_AS_EN_KEY_PATTERNS.some((re) => re.test(key));
}

export function classifyCommonLeaf(locale, key, enVal, locVal) {
  if (locVal === undefined) return "missing";
  if (typeof locVal === "string" && locVal.trim() === "") return "empty";
  if (
    locale !== "en" &&
    typeof locVal === "string" &&
    typeof enVal === "string" &&
    locVal.trim() === enVal.trim() &&
    !isSameAsEnAllowedForKey(locale, key, locVal)
  ) {
    return "sameAsEn";
  }
  return "ok";
}
