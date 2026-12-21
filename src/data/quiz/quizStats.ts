import type { QuizStatsMaster } from "@/types/quiz";

/**
 * =============================================================================
 * 1. クイズ設問別統計マスターデータ (QUIZ_STATS)
 * -----------------------------------------------------------------------------
 * GA4 週次レポート (2026-12-21 / ) から自動同期
 * =============================================================================
 */
export const QUIZ_STATS: QuizStatsMaster = {
  _comment: "GA4週次レポート (2026-12-21) 同期済み統計データ",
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
            "totalCompletions": 9,
            "scoreDistribution": {
                "0": 0,
                "1": 1,
                "2": 1,
                "3": 3,
                "4": 2,
                "5": 2
            }
        },
        "questions": {
            "q1": {
                "attempts": 16,
                "correctRate": 44
            },
            "q2": {
                "attempts": 12,
                "correctRate": 100
            },
            "q3": {
                "attempts": 12,
                "correctRate": 67
            },
            "q4": {
                "attempts": 10,
                "correctRate": 50
            },
            "q5": {
                "attempts": 9,
                "correctRate": 78
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 5,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 1,
                "3": 2,
                "4": 1,
                "5": 1
            }
        },
        "questions": {
            "q1": {
                "attempts": 5,
                "correctRate": 80
            },
            "q2": {
                "attempts": 5,
                "correctRate": 60
            },
            "q3": {
                "attempts": 5,
                "correctRate": 80
            },
            "q4": {
                "attempts": 5,
                "correctRate": 80
            },
            "q5": {
                "attempts": 5,
                "correctRate": 80
            }
        }
    },
    "choju-giga-tei": {
        "summary": {
            "totalCompletions": 3,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 0,
                "3": 1,
                "4": 1,
                "5": 1
            }
        },
        "questions": {
            "q1": {
                "attempts": 3,
                "correctRate": 33
            },
            "q2": {
                "attempts": 3,
                "correctRate": 33
            },
            "q3": {
                "attempts": 3,
                "correctRate": 0
            },
            "q4": {
                "attempts": 3,
                "correctRate": 0
            },
            "q5": {
                "attempts": 3,
                "correctRate": 0
            }
        }
    },
    "choju-giga-hei": {
        "summary": {
            "totalCompletions": 3,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 0,
                "3": 1,
                "4": 1,
                "5": 1
            }
        },
        "questions": {
            "q1": {
                "attempts": 4,
                "correctRate": 100
            },
            "q2": {
                "attempts": 4,
                "correctRate": 75
            },
            "q3": {
                "attempts": 3,
                "correctRate": 67
            },
            "q4": {
                "attempts": 3,
                "correctRate": 67
            },
            "q5": {
                "attempts": 3,
                "correctRate": 0
            }
        }
    }
},
};

export default QUIZ_STATS;
