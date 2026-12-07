import type { QuizStatsMaster } from "@/types/quiz";

/**
 * =============================================================================
 * 1. クイズ設問別統計マスターデータ (QUIZ_STATS)
 * -----------------------------------------------------------------------------
 * GA4 週次レポート (2026-12-07 / ) から自動同期
 * =============================================================================
 */
export const QUIZ_STATS: QuizStatsMaster = {
  _comment: "GA4週次レポート (2026-12-07) 同期済み統計データ",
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
            "totalCompletions": 79,
            "scoreDistribution": {
                "0": 2,
                "1": 6,
                "2": 13,
                "3": 23,
                "4": 21,
                "5": 14
            }
        },
        "questions": {
            "q1": {
                "attempts": 96,
                "correctRate": 73
            },
            "q2": {
                "attempts": 86,
                "correctRate": 74
            },
            "q3": {
                "attempts": 85,
                "correctRate": 91
            },
            "q4": {
                "attempts": 83,
                "correctRate": 75
            },
            "q5": {
                "attempts": 82,
                "correctRate": 73
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 21,
            "scoreDistribution": {
                "0": 1,
                "1": 1,
                "2": 3,
                "3": 7,
                "4": 5,
                "5": 4
            }
        },
        "questions": {
            "q1": {
                "attempts": 25,
                "correctRate": 56
            },
            "q2": {
                "attempts": 22,
                "correctRate": 59
            },
            "q3": {
                "attempts": 22,
                "correctRate": 45
            },
            "q4": {
                "attempts": 22,
                "correctRate": 64
            },
            "q5": {
                "attempts": 22,
                "correctRate": 68
            }
        }
    },
    "choju-giga-hei": {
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
                "attempts": 11,
                "correctRate": 91
            },
            "q2": {
                "attempts": 11,
                "correctRate": 91
            },
            "q3": {
                "attempts": 10,
                "correctRate": 70
            },
            "q4": {
                "attempts": 9,
                "correctRate": 44
            },
            "q5": {
                "attempts": 9,
                "correctRate": 44
            }
        }
    },
    "choju-giga-tei": {
        "summary": {
            "totalCompletions": 8,
            "scoreDistribution": {
                "0": 0,
                "1": 1,
                "2": 1,
                "3": 3,
                "4": 2,
                "5": 1
            }
        },
        "questions": {
            "q1": {
                "attempts": 10,
                "correctRate": 80
            },
            "q2": {
                "attempts": 10,
                "correctRate": 60
            },
            "q3": {
                "attempts": 8,
                "correctRate": 88
            },
            "q4": {
                "attempts": 8,
                "correctRate": 62
            },
            "q5": {
                "attempts": 8,
                "correctRate": 38
            }
        }
    },
    "hyakki_utokyo": {
        "summary": {
            "totalCompletions": 4,
            "scoreDistribution": {
                "0": 0,
                "1": 0,
                "2": 1,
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
                "attempts": 4,
                "correctRate": 25
            },
            "q4": {
                "attempts": 4,
                "correctRate": 50
            },
            "q5": {
                "attempts": 4,
                "correctRate": 25
            }
        }
    },
    "kusouzu_kobayasieieitaku": {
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
                "correctRate": 100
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
    }
},
};

export default QUIZ_STATS;
