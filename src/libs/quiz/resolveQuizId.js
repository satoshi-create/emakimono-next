/** quizId / slug / titleen の別名 → canonical QuizDefinition.id */
const QUIZ_ID_ALIASES = {
  chouju_giga_kou_observe_v1: "chouju_giga_kou_observe_v1",
  "chouju-giga-otsu": "chouju-giga-otsu",
  "chouju-giga-hei": "chouju-giga-hei",
  "chouju-giga-tei": "chouju-giga-tei",
  "hyakki-yagyo-utokyo": "hyakki-yagyo-utokyo",
  hyakki_utokyo: "hyakki-yagyo-utokyo",
  "hyakki-kokkai-a": "hyakki-kokkai-a",
  hyakki_kokkai_a: "hyakki-kokkai-a",
  "hyakki-no-zu-nichibun": "hyakki-no-zu-nichibun",
  hyakki_no_zu_nichibun: "hyakki-no-zu-nichibun",
  tsukumogami: "tsukumogami",
  kusouzumaki: "kusouzumaki",
  "kusouzu-kobayasieieitaku": "kusouzu-kobayasieieitaku",
  kusouzu_kobayasieieitaku: "kusouzu-kobayasieieitaku",
  "genji-monogatari-tokugawa": "genji-monogatari-tokugawa",
  "genjimonogatari-emaki-tokugawa": "genji-monogatari-tokugawa",
  "rakuchu-rakugai-funaki": "rakuchu-rakugai-funaki",
  "rakuchu-rakugai-funaki-quiz": "rakuchu-rakugai-funaki",
  rakuchu_rakugai_funaki: "rakuchu-rakugai-funaki",
  "rakuchu-rakugai-fukuoka-quiz": "rakuchu-rakugai-fukuoka-quiz",
  rakuchu_rakugai_fukuoka: "rakuchu-rakugai-fukuoka-quiz",
  "rakuchu-rakugai-met-quiz": "rakuchu-rakugai-met-quiz",
  rakuchu_rakugai_met: "rakuchu-rakugai-met-quiz",
  "eshi-no-soshi_tohaku-quiz": "eshi-no-soshi_tohaku-quiz",
  "eshi-no-soshi_tohaku": "eshi-no-soshi_tohaku-quiz",
  eshi_no_soshi_tohaku: "eshi-no-soshi_tohaku-quiz",
  "jigokusoushi_anzyuin-quiz": "jigokusoushi_anzyuin-quiz",
  jigokusoushi_anzyuin: "jigokusoushi_anzyuin-quiz",
  "Chōjū-jinbutsu-giga_first": "chouju_giga_kou_observe_v1",
  "Chōjū-jinbutsu-giga_second": "chouju-giga-otsu",
  "Chōjū-jinbutsu-giga_third": "chouju-giga-hei",
  "Chōjū-jinbutsu-giga_fourth": "chouju-giga-tei",
  "gakisoushi_kawamoto-quiz": "gakisoushi_kawamoto-quiz",
  "gakisoushi_kawamoto": "gakisoushi_kawamoto-quiz",
  "naomoto_moushibumi_ekotoba-quiz": "naomoto_moushibumi_ekotoba-quiz",
  "naomoto_moushibumi_ekotoba": "naomoto_moushibumi_ekotoba-quiz",
  "jigokusoushi_masuda_kou-quiz": "jigokusoushi_masuda_kou-quiz",
  "jigokusoushi_masuda_kou": "jigokusoushi_masuda_kou-quiz",
  "kusouzu_wellcome_noble_lady-quiz": "kusouzu_wellcome_noble_lady-quiz",
  "kusouzu_wellcome_noble_lady": "kusouzu_wellcome_noble_lady-quiz",
};

const NORMALIZED_QUIZ_ID_ALIASES = Object.fromEntries(
  Object.entries(QUIZ_ID_ALIASES).map(([k, v]) => [
    k
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/-/g, "_")
      .toLowerCase(),
    v,
  ])
);

export function resolveQuizId(raw) {
  let key = String(raw ?? "").trim();
  if (!key) return "";
  try {
    key = decodeURIComponent(key).trim();
  } catch {}
  if (QUIZ_ID_ALIASES[key]) return QUIZ_ID_ALIASES[key];
  const underscored = key.replace(/-/g, "_");
  if (QUIZ_ID_ALIASES[underscored]) return QUIZ_ID_ALIASES[underscored];
  const dashed = key.replace(/_/g, "-");
  if (QUIZ_ID_ALIASES[dashed]) return QUIZ_ID_ALIASES[dashed];
  const normalized = key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/-/g, "_")
    .toLowerCase();
  if (NORMALIZED_QUIZ_ID_ALIASES[normalized]) {
    return NORMALIZED_QUIZ_ID_ALIASES[normalized];
  }
  return key;
}