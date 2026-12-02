import type { QuizDefinition, QuizId } from "@/types/quiz";
import { isQuizVisibleInProduction } from "@/libs/quiz/mergeQuizDefinitions";
import { ESHI_NO_SOSHI_TOHAKU_QUIZ } from "./eshiNoSoshiTohakuQuiz";
import { JIGOKUSOUSHI_ANZYUIN_QUIZ } from "./jigokusoushiAnzyuinQuiz";
import { CHOJU_GIGA_KOU_QUIZ } from "./choujuGigaKouQuiz";
import { CHOJU_GIGA_OTSU_QUIZ } from "./choujuGigaOtsuQuiz";
import { CHOJU_GIGA_HEI_QUIZ } from "./choujuGigaHeiQuiz";
import { CHOJU_GIGA_TEI_QUIZ } from "./choujuGigaTeiQuiz";
import { HYAKKI_YAGYO_QUIZ } from "./hyakkiUtokyoQuiz";
import { HYAKKI_KOKKAI_A_QUIZ } from "./hyakkiKokkaiAQuiz";
import { HYAKKI_NO_ZU_NICHIBUN_QUIZ } from "./hyakkiNoZuNichibunQuiz";
import { KUSOUZUMAKI_QUIZ } from "./kusouzumakiQuiz";
import { KUSOUZU_KOBAYASIEIEITAKU_QUIZ } from "./kusouzuKobayasieieitakuQuiz";
import { GENJI_MONOGATARI_TOKUGAWA_QUIZ } from "./genjiMonogatariTokugawaQuiz";
import { TSUKUMOGAMI_QUIZ } from "./tsukumogamiQuiz";
import { RAKUCHU_RAKUGAI_FUNAKI_QUIZ } from "./rakuchuRakugaiFunakiQuiz";
import { RAKUCHU_RAKUGAI_FUKUOKA_QUIZ } from "./rakuchuRakugaiFukuokaQuiz";
import { RAKUCHU_RAKUGAI_MET_QUIZ } from "./rakuchuRakugaiMetQuiz";

import { GAKISOUSHI_KAWAMOTO_QUIZ } from "./gakisoushiKawamotoQuiz";
import { NAOMOTO_MOUSHIBUMI_EKOTOBA_QUIZ } from "./naomotoMoushibumiEkotobaQuiz";
import { JIGOKUSOUSHI_MASUDA_KOU_QUIZ } from "./jigokusoushiMasudaKouQuiz";
import { KUSOUZU_WELLCOME_NOBLE_LADY_QUIZ } from "./kusouzuWellcomeNobleLadyQuiz";
export { getQuizRank } from "./choujuGigaKouQuiz";

export { getQuizNavigation } from "./recommendation";

// 各巻にシリーズメタデータを注入
CHOJU_GIGA_KOU_QUIZ.seriesId = "choju-giga";
CHOJU_GIGA_KOU_QUIZ.seriesTitleJa = "鳥獣戯画シリーズ";
CHOJU_GIGA_KOU_QUIZ.seriesTitleEn = "Chōjū-giga Series";
CHOJU_GIGA_KOU_QUIZ.seriesOrder = 1;
CHOJU_GIGA_KOU_QUIZ.shortTitleJa = "甲巻";
CHOJU_GIGA_KOU_QUIZ.shortTitleEn = "Scroll I";

CHOJU_GIGA_OTSU_QUIZ.seriesId = "choju-giga";
CHOJU_GIGA_OTSU_QUIZ.seriesTitleJa = "鳥獣戯画シリーズ";
CHOJU_GIGA_OTSU_QUIZ.seriesTitleEn = "Chōjū-giga Series";
CHOJU_GIGA_OTSU_QUIZ.seriesOrder = 2;
CHOJU_GIGA_OTSU_QUIZ.shortTitleJa = "乙巻";
CHOJU_GIGA_OTSU_QUIZ.shortTitleEn = "Scroll II";

CHOJU_GIGA_HEI_QUIZ.seriesId = "choju-giga";
CHOJU_GIGA_HEI_QUIZ.seriesTitleJa = "鳥獣戯画シリーズ";
CHOJU_GIGA_HEI_QUIZ.seriesTitleEn = "Chōjū-giga Series";
CHOJU_GIGA_HEI_QUIZ.seriesOrder = 3;
CHOJU_GIGA_HEI_QUIZ.shortTitleJa = "丙巻";
CHOJU_GIGA_HEI_QUIZ.shortTitleEn = "Scroll III";

CHOJU_GIGA_TEI_QUIZ.seriesId = "choju-giga";
CHOJU_GIGA_TEI_QUIZ.seriesTitleJa = "鳥獣戯画シリーズ";
CHOJU_GIGA_TEI_QUIZ.seriesTitleEn = "Chōjū-giga Series";
CHOJU_GIGA_TEI_QUIZ.seriesOrder = 4;
CHOJU_GIGA_TEI_QUIZ.shortTitleJa = "丁巻";
CHOJU_GIGA_TEI_QUIZ.shortTitleEn = "Scroll IV";

HYAKKI_YAGYO_QUIZ.seriesId = "hyakki-yagyo";
HYAKKI_YAGYO_QUIZ.seriesTitleJa = "百鬼夜行絵巻シリーズ";
HYAKKI_YAGYO_QUIZ.seriesTitleEn = "Hyakki Yagyo Series";
HYAKKI_YAGYO_QUIZ.seriesOrder = 1;
HYAKKI_YAGYO_QUIZ.shortTitleJa = "東大本";
HYAKKI_YAGYO_QUIZ.shortTitleEn = "UTokyo";

const BASE_ALL_QUIZZES: QuizDefinition[] = [
  CHOJU_GIGA_KOU_QUIZ,
  CHOJU_GIGA_OTSU_QUIZ,
  CHOJU_GIGA_HEI_QUIZ,
  CHOJU_GIGA_TEI_QUIZ,
  {
    ...HYAKKI_YAGYO_QUIZ,
    seriesId: "hyakki-yagyo",
    seriesOrder: 1,
    shortTitleJa: "東大本",
    shortTitleEn: "UTokyo",
    seriesTitleJa: "百鬼夜行絵巻シリーズ",
    seriesTitleEn: "Hyakki Yagyo Series",
  },
  {
    ...HYAKKI_KOKKAI_A_QUIZ,
    seriesId: "hyakki-yagyo",
    seriesOrder: 2,
    shortTitleJa: "国会A本",
    shortTitleEn: "Kokkai A",
    seriesTitleJa: "百鬼夜行絵巻シリーズ",
    seriesTitleEn: "Hyakki Yagyo Series",
  },
  {
    ...HYAKKI_NO_ZU_NICHIBUN_QUIZ,
    seriesId: "hyakki-yagyo",
    seriesOrder: 3,
    shortTitleJa: "日文研本",
    shortTitleEn: "Nichibunken",
    seriesTitleJa: "百鬼夜行絵巻シリーズ",
    seriesTitleEn: "Hyakki Yagyo Series",
  },
  {
    ...TSUKUMOGAMI_QUIZ,
    seriesId: "hyakki-yagyo",
    seriesOrder: 4,
    shortTitleJa: "付喪神絵巻",
    shortTitleEn: "Tsukumogami",
    seriesTitleJa: "百鬼夜行絵巻シリーズ",
    seriesTitleEn: "Hyakki Yagyo Series",
  },
  {
    ...KUSOUZUMAKI_QUIZ,
    seriesId: "kusouzu",
    seriesOrder: 1,
    shortTitleJa: "九相図巻",
    shortTitleEn: "Kusouzumaki",
    seriesTitleJa: "九相図シリーズ",
    seriesTitleEn: "Kusouzu Series",
  },
  {
    ...KUSOUZU_KOBAYASIEIEITAKU_QUIZ,
    seriesId: "kusouzu",
    seriesOrder: 2,
    shortTitleJa: "小林永濯筆",
    shortTitleEn: "Kobayashi Eitaku",
    seriesTitleJa: "九相図シリーズ",
    seriesTitleEn: "Kusouzu Series",
  },
  {
    ...GENJI_MONOGATARI_TOKUGAWA_QUIZ,
    seriesId: "genji-monogatari",
    seriesOrder: 1,
    shortTitleJa: "徳川本",
    shortTitleEn: "Tokugawa",
    seriesTitleJa: "源氏物語絵巻シリーズ",
    seriesTitleEn: "The Tale of Genji Scroll Series",
  },
  RAKUCHU_RAKUGAI_FUNAKI_QUIZ,
  RAKUCHU_RAKUGAI_FUKUOKA_QUIZ,
  RAKUCHU_RAKUGAI_MET_QUIZ,
  ESHI_NO_SOSHI_TOHAKU_QUIZ,
  JIGOKUSOUSHI_ANZYUIN_QUIZ,
  GAKISOUSHI_KAWAMOTO_QUIZ,
  NAOMOTO_MOUSHIBUMI_EKOTOBA_QUIZ,
  JIGOKUSOUSHI_MASUDA_KOU_QUIZ,
  KUSOUZU_WELLCOME_NOBLE_LADY_QUIZ,
];

function buildMergedQuizzes(includeUnpublished: boolean): QuizDefinition[] {
  if (includeUnpublished) return BASE_ALL_QUIZZES;
  return BASE_ALL_QUIZZES.filter((quiz) => isQuizVisibleInProduction(quiz));
}

const PRODUCTION_QUIZZES = buildMergedQuizzes(false);
const ALL_QUIZZES_FOR_DEV = buildMergedQuizzes(true);

export const ALL_QUIZZES: QuizDefinition[] = PRODUCTION_QUIZZES;

export function getAllQuizzesForDev(): QuizDefinition[] {
  return ALL_QUIZZES_FOR_DEV;
}

export const QUIZ_BY_ID: Record<QuizId, QuizDefinition> = {
  "chouju_giga_kou_observe_v1": CHOJU_GIGA_KOU_QUIZ,
  "chouju-giga-otsu": CHOJU_GIGA_OTSU_QUIZ,
  "chouju-giga-hei": CHOJU_GIGA_HEI_QUIZ,
  "chouju-giga-tei": CHOJU_GIGA_TEI_QUIZ,
  "hyakki-yagyo-utokyo": HYAKKI_YAGYO_QUIZ,
  "hyakki-kokkai-a": HYAKKI_KOKKAI_A_QUIZ,
  "hyakki-no-zu-nichibun": HYAKKI_NO_ZU_NICHIBUN_QUIZ,
  tsukumogami: TSUKUMOGAMI_QUIZ,
  kusouzumaki: KUSOUZUMAKI_QUIZ,
  "kusouzu-kobayasieieitaku": KUSOUZU_KOBAYASIEIEITAKU_QUIZ,
  "genji-monogatari-tokugawa": GENJI_MONOGATARI_TOKUGAWA_QUIZ,
  "rakuchu-rakugai-funaki": RAKUCHU_RAKUGAI_FUNAKI_QUIZ,
  "rakuchu-rakugai-fukuoka-quiz": RAKUCHU_RAKUGAI_FUKUOKA_QUIZ,
  "rakuchu-rakugai-met-quiz": RAKUCHU_RAKUGAI_MET_QUIZ,
  "eshi-no-soshi_tohaku-quiz": ESHI_NO_SOSHI_TOHAKU_QUIZ,
  "jigokusoushi_anzyuin-quiz": JIGOKUSOUSHI_ANZYUIN_QUIZ,
  "gakisoushi_kawamoto-quiz": GAKISOUSHI_KAWAMOTO_QUIZ,
  "naomoto_moushibumi_ekotoba-quiz": NAOMOTO_MOUSHIBUMI_EKOTOBA_QUIZ,
  "jigokusoushi_masuda_kou-quiz": JIGOKUSOUSHI_MASUDA_KOU_QUIZ,
  "kusouzu_wellcome_noble_lady-quiz": KUSOUZU_WELLCOME_NOBLE_LADY_QUIZ,
};

export const QUIZ_BY_TITLEEN: Record<string, QuizDefinition> = {
  "Chōjū-jinbutsu-giga_first": CHOJU_GIGA_KOU_QUIZ,
  "Chōjū-jinbutsu-giga_second": CHOJU_GIGA_OTSU_QUIZ,
  "Chōjū-jinbutsu-giga_third": CHOJU_GIGA_HEI_QUIZ,
  "Chōjū-jinbutsu-giga_fourth": CHOJU_GIGA_TEI_QUIZ,
  hyakki_utokyo: HYAKKI_YAGYO_QUIZ,
  hyakki_kokkai_a: HYAKKI_KOKKAI_A_QUIZ,
  hyakki_no_zu_nichibun: HYAKKI_NO_ZU_NICHIBUN_QUIZ,
  kusouzumaki: KUSOUZUMAKI_QUIZ,
  kusouzu_kobayasieieitaku: KUSOUZU_KOBAYASIEIEITAKU_QUIZ,
  "genjimonogatari-emaki-tokugawa": GENJI_MONOGATARI_TOKUGAWA_QUIZ,
  tsukumogami: TSUKUMOGAMI_QUIZ,
  rakuchu_rakugai_funaki: RAKUCHU_RAKUGAI_FUNAKI_QUIZ,
  [RAKUCHU_RAKUGAI_FUKUOKA_QUIZ.titleen]: RAKUCHU_RAKUGAI_FUKUOKA_QUIZ,
  [RAKUCHU_RAKUGAI_MET_QUIZ.titleen]: RAKUCHU_RAKUGAI_MET_QUIZ,
  eshi_no_soshi_tohaku: ESHI_NO_SOSHI_TOHAKU_QUIZ,
  "eshi-no-soshi_tohaku": ESHI_NO_SOSHI_TOHAKU_QUIZ,
  jigokusoushi_anzyuin: JIGOKUSOUSHI_ANZYUIN_QUIZ,
  "gakisoushi_kawamoto": GAKISOUSHI_KAWAMOTO_QUIZ,
  "naomoto_moushibumi_ekotoba": NAOMOTO_MOUSHIBUMI_EKOTOBA_QUIZ,
  "jigokusoushi_masuda_kou": JIGOKUSOUSHI_MASUDA_KOU_QUIZ,
  "kusouzu_wellcome_noble_lady": KUSOUZU_WELLCOME_NOBLE_LADY_QUIZ,
};

function findProductionQuizByTitleen(titleen: string): QuizDefinition | null {
  return PRODUCTION_QUIZZES.find((q) => q.titleen === titleen) ?? null;
}

function findProductionQuizById(id: string): QuizDefinition | null {
  const direct =
    PRODUCTION_QUIZZES.find((q) => q.id === id) ??
    (QUIZ_BY_ID as Record<string, QuizDefinition>)[id];
  return direct ?? null;
}

export function getQuizForTitleen(
  titleen: string | undefined,
): QuizDefinition | null {
  if (!titleen) return null;
  return findProductionQuizByTitleen(titleen) ?? QUIZ_BY_TITLEEN[titleen] ?? null;
}

export function getQuizById(
  id: QuizId | string | undefined,
): QuizDefinition | null {
  if (!id) return null;
  return findProductionQuizById(String(id));
}

export function getQuizByIdForDev(
  id: QuizId | string | undefined,
): QuizDefinition | null {
  if (!id) return null;
  const key = String(id);
  return (
    ALL_QUIZZES_FOR_DEV.find((q) => q.id === key) ??
    (QUIZ_BY_ID as Record<string, QuizDefinition>)[key] ??
    null
  );
}

function collectScrollQuizLookupKeys(
  scrollKey: string | undefined,
  titleen: string | undefined,
): Set<string> {
  const candidates = new Set<string>();
  for (const raw of [scrollKey, titleen]) {
    if (!raw) continue;
    const s = String(raw).trim();
    if (!s) continue;
    candidates.add(s);
    candidates.add(s.replace(/-/g, "_"));
    candidates.add(s.replace(/_/g, "-"));
    if (!s.endsWith("-quiz")) {
      candidates.add(`${s}-quiz`);
      candidates.add(`${s.replace(/_/g, "-")}-quiz`);
    }
  }
  return candidates;
}

/** scroll_id / titleen / `-quiz` 接尾辞 / ハイフン↔アンダースコアを許容して解決する */
export function findQuizForScrollKey(
  data: { scroll_id?: string; titleen?: string } | undefined,
  quizzes: QuizDefinition[],
): QuizDefinition | null {
  if (!data) return null;
  const scrollKey = data.scroll_id ?? data.titleen;
  const candidates = collectScrollQuizLookupKeys(scrollKey, data.titleen);
  if (!candidates.size) return null;
  return (
    quizzes.find((q) => {
      const qt = q.titleen ?? "";
      const qi = q.id ?? "";
      return (
        candidates.has(qt) ||
        candidates.has(qi) ||
        candidates.has(qt.replace(/-/g, "_")) ||
        candidates.has(qi.replace(/-/g, "_"))
      );
    }) ?? null
  );
}
