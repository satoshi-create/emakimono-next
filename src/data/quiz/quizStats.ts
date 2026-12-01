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
            "totalCompletions": 2829,
            "scoreDistribution": {
                "0": 85,
                "1": 198,
                "2": 453,
                "3": 848,
                "4": 736,
                "5": 509
            }
        },
        "questions": {
            "q2": {
                "attempts": 3132,
                "correctRate": 79
            },
            "q1": {
                "attempts": 3328,
                "correctRate": 74
            },
            "q3": {
                "attempts": 3051,
                "correctRate": 79
            },
            "q4": {
                "attempts": 2977,
                "correctRate": 72
            },
            "q5": {
                "attempts": 2919,
                "correctRate": 67
            }
        }
    },
    "choju-giga-otsu": {
        "summary": {
            "totalCompletions": 379,
            "scoreDistribution": {
                "0": 11,
                "1": 27,
                "2": 61,
                "3": 113,
                "4": 99,
                "5": 68
            }
        },
        "questions": {
            "q1": {
                "attempts": 439,
                "correctRate": 62
            },
            "q4": {
                "attempts": 372,
                "correctRate": 64
            },
            "q2": {
                "attempts": 396,
                "correctRate": 60
            },
            "q5": {
                "attempts": 369,
                "correctRate": 59
            },
            "q3": {
                "attempts": 379,
                "correctRate": 55
            }
        }
    },
    "choju-giga-hei": {
        "summary": {
            "totalCompletions": 135,
            "scoreDistribution": {
                "0": 4,
                "1": 9,
                "2": 22,
                "3": 41,
                "4": 35,
                "5": 24
            }
        },
        "questions": {
            "q1": {
                "attempts": 173,
                "correctRate": 79
            },
            "q3": {
                "attempts": 149,
                "correctRate": 68
            },
            "q2": {
                "attempts": 158,
                "correctRate": 62
            },
            "q4": {
                "attempts": 144,
                "correctRate": 65
            },
            "q5": {
                "attempts": 140,
                "correctRate": 59
            }
        }
    },
    "choju-giga-tei": {
        "summary": {
            "totalCompletions": 123,
            "scoreDistribution": {
                "0": 4,
                "1": 9,
                "2": 20,
                "3": 36,
                "4": 32,
                "5": 22
            }
        },
        "questions": {
            "q1": {
                "attempts": 143,
                "correctRate": 62
            },
            "q3": {
                "attempts": 131,
                "correctRate": 56
            },
            "q2": {
                "attempts": 132,
                "correctRate": 55
            },
            "q5": {
                "attempts": 128,
                "correctRate": 57
            },
            "q4": {
                "attempts": 131,
                "correctRate": 51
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
            "totalCompletions": 38,
            "scoreDistribution": {
                "0": 1,
                "1": 3,
                "2": 6,
                "3": 11,
                "4": 10,
                "5": 7
            }
        },
        "questions": {
            "q1": {
                "attempts": 53,
                "correctRate": 58
            },
            "q2": {
                "attempts": 52,
                "correctRate": 42
            },
            "q3": {
                "attempts": 46,
                "correctRate": 35
            },
            "q4": {
                "attempts": 42,
                "correctRate": 43
            },
            "q5": {
                "attempts": 40,
                "correctRate": 40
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
            "totalCompletions": 11,
            "scoreDistribution": {
                "0": 0,
                "1": 1,
                "2": 2,
                "3": 3,
                "4": 3,
                "5": 2
            }
        },
        "questions": {
            "q1": {
                "attempts": 13,
                "correctRate": 100
            },
            "q2": {
                "attempts": 12,
                "correctRate": 100
            },
            "q4": {
                "attempts": 11,
                "correctRate": 91
            },
            "q5": {
                "attempts": 11,
                "correctRate": 91
            },
            "q3": {
                "attempts": 12,
                "correctRate": 67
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
