import type { QuizStatsMaster } from "@/types/quiz";

/**
 * =============================================================================
 * 1. クイズ設問別統計マスターデータ (QUIZ_STATS)
 * -----------------------------------------------------------------------------
 * GA4 週次レポート (2026-12-14 / ) から自動同期
 * =============================================================================
 */
export const QUIZ_STATS: QuizStatsMaster = {
  _comment: "GA4週次レポート (2026-12-14) 同期済み統計データ",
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
            "totalCompletions": 46,
            "scoreDistribution": {
                "0": 1,
                "1": 3,
                "2": 7,
                "3": 15,
                "4": 12,
                "5": 8
            }
        },
        "questions": {
            "q1": {
                "attempts": 53,
                "correctRate": 75
            },
            "q2": {
                "attempts": 47,
                "correctRate": 87
            },
            "q3": {
                "attempts": 47,
                "correctRate": 77
            },
            "q4": {
                "attempts": 47,
                "correctRate": 72
            },
            "q5": {
                "attempts": 46,
                "correctRate": 70
            }
        }
    },
    "choju-giga-tei": {
        "summary": {
            "totalCompletions": 12,
            "scoreDistribution": {
                "0": 0,
                "1": 1,
                "2": 2,
                "3": 4,
                "4": 3,
                "5": 2
            }
        },
        "questions": {
            "q1": {
                "attempts": 13,
                "correctRate": 54
            },
            "q2": {
                "attempts": 12,
                "correctRate": 50
            },
            "q3": {
                "attempts": 12,
                "correctRate": 58
            },
            "q4": {
                "attempts": 12,
                "correctRate": 50
            },
            "q5": {
                "attempts": 12,
                "correctRate": 50
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 12,
            "scoreDistribution": {
                "0": 0,
                "1": 1,
                "2": 2,
                "3": 4,
                "4": 3,
                "5": 2
            }
        },
        "questions": {
            "q1": {
                "attempts": 16,
                "correctRate": 69
            },
            "q2": {
                "attempts": 14,
                "correctRate": 57
            },
            "q3": {
                "attempts": 13,
                "correctRate": 69
            },
            "q4": {
                "attempts": 13,
                "correctRate": 77
            },
            "q5": {
                "attempts": 13,
                "correctRate": 54
            }
        }
    },
    "choju-giga-hei": {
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
                "correctRate": 90
            },
            "q2": {
                "attempts": 9,
                "correctRate": 78
            },
            "q3": {
                "attempts": 9,
                "correctRate": 67
            },
            "q4": {
                "attempts": 9,
                "correctRate": 78
            },
            "q5": {
                "attempts": 8,
                "correctRate": 75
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
                "attempts": 5,
                "correctRate": 60
            },
            "q2": {
                "attempts": 5,
                "correctRate": 60
            },
            "q3": {
                "attempts": 5,
                "correctRate": 40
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
    "genjimonogatari-emaki-tokugawa": {
        "summary": {
            "totalCompletions": 1,
            "scoreDistribution": {
                "0": 1,
                "1": 0,
                "2": 0,
                "3": 0,
                "4": 0,
                "5": 0
            }
        },
        "questions": {
            "q1": {
                "attempts": 1,
                "correctRate": 0
            },
            "q10": {
                "attempts": 1,
                "correctRate": 0
            },
            "q2": {
                "attempts": 1,
                "correctRate": 0
            },
            "q3": {
                "attempts": 1,
                "correctRate": 0
            },
            "q4": {
                "attempts": 1,
                "correctRate": 0
            },
            "q5": {
                "attempts": 1,
                "correctRate": 100
            },
            "q6": {
                "attempts": 1,
                "correctRate": 100
            },
            "q7": {
                "attempts": 1,
                "correctRate": 0
            },
            "q8": {
                "attempts": 1,
                "correctRate": 0
            },
            "q9": {
                "attempts": 1,
                "correctRate": 0
            }
        }
    },
    "kusouzu_kobayasieieitaku": {
        "summary": {
            "totalCompletions": 1,
            "scoreDistribution": {
                "0": 1,
                "1": 0,
                "2": 0,
                "3": 0,
                "4": 0,
                "5": 0
            }
        },
        "questions": {
            "q1": {
                "attempts": 1,
                "correctRate": 100
            },
            "q2": {
                "attempts": 1,
                "correctRate": 100
            },
            "q3": {
                "attempts": 1,
                "correctRate": 100
            },
            "q4": {
                "attempts": 1,
                "correctRate": 100
            },
            "q5": {
                "attempts": 1,
                "correctRate": 100
            }
        }
    },
    "kusouzu_wellcome_noble_lady": {
        "summary": {
            "totalCompletions": 1,
            "scoreDistribution": {
                "0": 1,
                "1": 0,
                "2": 0,
                "3": 0,
                "4": 0,
                "5": 0
            }
        },
        "questions": {
            "q1": {
                "attempts": 1,
                "correctRate": 100
            },
            "q2": {
                "attempts": 1,
                "correctRate": 0
            },
            "q3": {
                "attempts": 1,
                "correctRate": 0
            },
            "q4": {
                "attempts": 1,
                "correctRate": 0
            },
            "q5": {
                "attempts": 1,
                "correctRate": 0
            }
        }
    },
    "eshi-no-soshi_tohaku": {
        "summary": {
            "totalCompletions": 0,
            "scoreDistribution": {}
        },
        "questions": {
            "q1": {
                "attempts": 1,
                "correctRate": 0
            },
            "q2": {
                "attempts": 1,
                "correctRate": 0
            },
            "q3": {
                "attempts": 1,
                "correctRate": 0
            }
        }
    }
},
};

export default QUIZ_STATS;
