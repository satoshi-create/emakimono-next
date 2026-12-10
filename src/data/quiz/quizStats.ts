import type { QuizStatsMaster } from "@/types/quiz";

/**
 * =============================================================================
 * 1. クイズ設問別統計マスターデータ (QUIZ_STATS)
 * -----------------------------------------------------------------------------
 * GA4 全期間累計データ (2024-01-01 .. yesterday) から自動同期
 * =============================================================================
 */
export const QUIZ_STATS: QuizStatsMaster = {
  _comment: "GA4全期間累計 (2024-01-01 .. yesterday) 同期済み統計データ",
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
            "totalCompletions": 2893,
            "scoreDistribution": {
                "0": 87,
                "1": 203,
                "2": 463,
                "3": 867,
                "4": 752,
                "5": 521
            }
        },
        "questions": {
            "q2": {
                "attempts": 3201,
                "correctRate": 79
            },
            "q1": {
                "attempts": 3401,
                "correctRate": 74
            },
            "q3": {
                "attempts": 3120,
                "correctRate": 79
            },
            "q4": {
                "attempts": 3044,
                "correctRate": 72
            },
            "q5": {
                "attempts": 2986,
                "correctRate": 67
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 398,
            "scoreDistribution": {
                "0": 12,
                "1": 28,
                "2": 64,
                "3": 119,
                "4": 103,
                "5": 72
            }
        },
        "questions": {
            "q1": {
                "attempts": 461,
                "correctRate": 62
            },
            "q4": {
                "attempts": 392,
                "correctRate": 64
            },
            "q2": {
                "attempts": 416,
                "correctRate": 60
            },
            "q5": {
                "attempts": 389,
                "correctRate": 59
            },
            "q3": {
                "attempts": 399,
                "correctRate": 55
            }
        }
    },
    "choju-giga-hei": {
        "summary": {
            "totalCompletions": 144,
            "scoreDistribution": {
                "0": 4,
                "1": 10,
                "2": 23,
                "3": 44,
                "4": 37,
                "5": 26
            }
        },
        "questions": {
            "q1": {
                "attempts": 183,
                "correctRate": 80
            },
            "q2": {
                "attempts": 168,
                "correctRate": 64
            },
            "q3": {
                "attempts": 158,
                "correctRate": 68
            },
            "q4": {
                "attempts": 153,
                "correctRate": 64
            },
            "q5": {
                "attempts": 149,
                "correctRate": 58
            }
        }
    },
    "choju-giga-tei": {
        "summary": {
            "totalCompletions": 131,
            "scoreDistribution": {
                "0": 4,
                "1": 9,
                "2": 21,
                "3": 39,
                "4": 34,
                "5": 24
            }
        },
        "questions": {
            "q1": {
                "attempts": 153,
                "correctRate": 63
            },
            "q3": {
                "attempts": 139,
                "correctRate": 58
            },
            "q2": {
                "attempts": 142,
                "correctRate": 56
            },
            "q5": {
                "attempts": 136,
                "correctRate": 56
            },
            "q4": {
                "attempts": 139,
                "correctRate": 52
            }
        }
    },
    "genjimonogatari-emaki-tokugawa": {
        "summary": {
            "totalCompletions": 69,
            "scoreDistribution": {
                "0": 2,
                "1": 5,
                "2": 11,
                "3": 21,
                "4": 18,
                "5": 12
            }
        },
        "questions": {
            "q1": {
                "attempts": 86,
                "correctRate": 48
            },
            "q2": {
                "attempts": 83,
                "correctRate": 54
            },
            "q4": {
                "attempts": 73,
                "correctRate": 40
            },
            "q6": {
                "attempts": 63,
                "correctRate": 33
            },
            "q7": {
                "attempts": 63,
                "correctRate": 35
            },
            "q5": {
                "attempts": 72,
                "correctRate": 44
            },
            "q3": {
                "attempts": 77,
                "correctRate": 49
            },
            "q8": {
                "attempts": 60,
                "correctRate": 35
            },
            "q9": {
                "attempts": 60,
                "correctRate": 42
            },
            "q10": {
                "attempts": 60,
                "correctRate": 45
            }
        }
    },
    "hyakki_utokyo": {
        "summary": {
            "totalCompletions": 42,
            "scoreDistribution": {
                "0": 1,
                "1": 3,
                "2": 7,
                "3": 12,
                "4": 11,
                "5": 8
            }
        },
        "questions": {
            "q1": {
                "attempts": 57,
                "correctRate": 61
            },
            "q3": {
                "attempts": 50,
                "correctRate": 34
            },
            "q2": {
                "attempts": 56,
                "correctRate": 45
            },
            "q5": {
                "attempts": 44,
                "correctRate": 39
            },
            "q4": {
                "attempts": 46,
                "correctRate": 43
            }
        }
    },
    "kusouzumaki": {
        "summary": {
            "totalCompletions": 26,
            "scoreDistribution": {
                "0": 1,
                "1": 2,
                "2": 4,
                "3": 7,
                "4": 7,
                "5": 5
            }
        },
        "questions": {
            "q2": {
                "attempts": 30,
                "correctRate": 63
            },
            "q1": {
                "attempts": 32,
                "correctRate": 56
            },
            "q4": {
                "attempts": 26,
                "correctRate": 62
            },
            "q3": {
                "attempts": 28,
                "correctRate": 54
            },
            "q5": {
                "attempts": 26,
                "correctRate": 54
            }
        }
    },
    "hyakki_no_zu_nichibun": {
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
                "correctRate": 64
            },
            "q2": {
                "attempts": 23,
                "correctRate": 65
            },
            "q3": {
                "attempts": 22,
                "correctRate": 45
            },
            "q4": {
                "attempts": 22,
                "correctRate": 45
            },
            "q5": {
                "attempts": 21,
                "correctRate": 48
            }
        }
    },
    "hyakki_kokkai_a": {
        "summary": {
            "totalCompletions": 17,
            "scoreDistribution": {
                "0": 1,
                "1": 1,
                "2": 3,
                "3": 5,
                "4": 4,
                "5": 3
            }
        },
        "questions": {
            "q1": {
                "attempts": 22,
                "correctRate": 64
            },
            "q2": {
                "attempts": 19,
                "correctRate": 68
            },
            "q3": {
                "attempts": 19,
                "correctRate": 58
            },
            "q5": {
                "attempts": 18,
                "correctRate": 56
            },
            "q4": {
                "attempts": 18,
                "correctRate": 50
            }
        }
    },
    "kusouzu_kobayasieieitaku": {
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
                "attempts": 14,
                "correctRate": 100
            },
            "q2": {
                "attempts": 13,
                "correctRate": 100
            },
            "q4": {
                "attempts": 12,
                "correctRate": 92
            },
            "q5": {
                "attempts": 12,
                "correctRate": 92
            },
            "q3": {
                "attempts": 13,
                "correctRate": 69
            }
        }
    },
    "tsukumogami": {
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
            "q3": {
                "attempts": 4,
                "correctRate": 75
            },
            "q4": {
                "attempts": 4,
                "correctRate": 25
            },
            "q5": {
                "attempts": 4,
                "correctRate": 25
            },
            "q1": {
                "attempts": 4,
                "correctRate": 50
            },
            "q2": {
                "attempts": 4,
                "correctRate": 50
            }
        }
    },
    "jigokusoushi_anzyuin": {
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
    },
    "rakuchu_rakugai_funaki": {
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
                "correctRate": 0
            },
            "q3": {
                "attempts": 1,
                "correctRate": 0
            }
        }
    },
    "rakuchu_rakugai_met": {
        "summary": {
            "totalCompletions": 0,
            "scoreDistribution": {}
        },
        "questions": {
            "met-q1": {
                "attempts": 1,
                "correctRate": 100
            },
            "met-q2": {
                "attempts": 1,
                "correctRate": 100
            },
            "met-q3": {
                "attempts": 1,
                "correctRate": 100
            }
        }
    }
},
};

export default QUIZ_STATS;
