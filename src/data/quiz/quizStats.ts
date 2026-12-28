import type { QuizStatsMaster } from "@/types/quiz";

/**
 * =============================================================================
 * 1. クイズ設問別統計マスターデータ (QUIZ_STATS)
 * -----------------------------------------------------------------------------
 * GA4 週次レポート (2026-12-28 / ) から自動同期
 * =============================================================================
 */
export const QUIZ_STATS: QuizStatsMaster = {
  _comment: "GA4週次レポート (2026-12-28) 同期済み統計データ",
  version: 1,
  canonicalQuizStatKeys: {
    chouju_giga_kou_observe_v1: "choju-giga-ko",
    "Chōjū-jinbutsu-giga_first": "choju-giga-ko",
    chojujinbutsugiga_first: "choju-giga-ko",
    "chojujinbutsugiga-first": "choju-giga-ko",
    "Chōjū-jinbutsu-giga_second": "choju-giga-otsu",
    "Chōjū-jinbutsu-giga_third": "choju-giga-hei",
    "Chōjū-jinbutsu-giga_fourth": "choju-giga-tei",
  },
  quizzes: {
    "choju-giga-ko": {
        "summary": {
            "totalCompletions": 2,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 0,
                "3": 1,
                "4": 1,
                "5": 0
            }
        },
        "questions": {
            "q1": {
                "attempts": 2,
                "correctRate": 50
            },
            "q2": {
                "attempts": 2,
                "correctRate": 100
            },
            "q3": {
                "attempts": 2,
                "correctRate": 100
            },
            "q4": {
                "attempts": 2,
                "correctRate": 50
            },
            "q5": {
                "attempts": 2,
                "correctRate": 50
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 2,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 0,
                "3": 1,
                "4": 1,
                "5": 0
            }
        },
        "questions": {
            "q1": {
                "attempts": 2,
                "correctRate": 100
            },
            "q2": {
                "attempts": 2,
                "correctRate": 100
            },
            "q3": {
                "attempts": 2,
                "correctRate": 50
            },
            "q4": {
                "attempts": 2,
                "correctRate": 100
            },
            "q5": {
                "attempts": 2,
                "correctRate": 100
            }
        }
    },
    "tsukumogami": {
        "summary": {
            "totalCompletions": 0,
            "scoreDistribution": {}
        },
        "questions": {
            "q1": {
                "attempts": 1,
                "correctRate": 100
            },
            "q2": {
                "attempts": 1,
                "correctRate": 100
            }
        }
    }
},
};

export default QUIZ_STATS;
