/** canonical quiz id → TypeScript definition filename under src/data/quiz/ */
export const QUIZ_TYPESCRIPT_SOURCE_FILE: Record<string, string> = {
  chouju_giga_kou_observe_v1: "choujuGigaKouQuiz.ts",
  "chouju-giga-otsu": "choujuGigaOtsuQuiz.ts",
  "chouju-giga-hei": "choujuGigaHeiQuiz.ts",
  "chouju-giga-tei": "choujuGigaTeiQuiz.ts",
  "hyakki-yagyo-utokyo": "hyakkiUtokyoQuiz.ts",
  "hyakki-kokkai-a": "hyakkiKokkaiAQuiz.ts",
  "hyakki-no-zu-nichibun": "hyakkiNoZuNichibunQuiz.ts",
  tsukumogami: "tsukumogamiQuiz.ts",
  kusouzumaki: "kusouzumakiQuiz.ts",
  "kusouzu-kobayasieieitaku": "kusouzuKobayasieieitakuQuiz.ts",
  "genji-monogatari-tokugawa": "genjiMonogatariTokugawaQuiz.ts",
  "rakuchu-rakugai-funaki": "rakuchuRakugaiFunakiQuiz.ts",
  "rakuchu-rakugai-fukuoka-quiz": "rakuchuRakugaiFukuokaQuiz.ts",
  "rakuchu-rakugai-met-quiz": "rakuchuRakugaiMetQuiz.ts",
  "eshi-no-soshi_tohaku-quiz": "eshiNoSoshiTohakuQuiz.ts",
  "jigokusoushi_anzyuin-quiz": "jigokusoushiAnzyuinQuiz.ts",
  "gakisoushi_kawamoto-quiz": "gakisoushiKawamotoQuiz.ts",
  "naomoto_moushibumi_ekotoba-quiz": "naomotoMoushibumiEkotobaQuiz.ts",
  "jigokusoushi_masuda_kou-quiz": "jigokusoushiMasudaKouQuiz.ts",
  "kusouzu_wellcome_noble_lady-quiz": "kusouzuWellcomeNobleLadyQuiz.ts",
};

export function isTypescriptQuizId(quizId: string): boolean {
  return Object.prototype.hasOwnProperty.call(
    QUIZ_TYPESCRIPT_SOURCE_FILE,
    quizId,
  );
}

export function quizTypescriptRelativePath(quizId: string): string | null {
  const file = QUIZ_TYPESCRIPT_SOURCE_FILE[quizId];
  return file ? `src/data/quiz/${file}` : null;
}