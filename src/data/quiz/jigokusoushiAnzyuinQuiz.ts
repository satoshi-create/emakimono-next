import type { QuizDefinition } from "@/types/quiz";

export const JIGOKUSOUSHI_ANZYUIN_QUIZ: QuizDefinition = {
  id: "jigokusoushi_anzyuin-quiz",
  titleen: "jigokusoushi_anzyuin",
  titleJa: "地獄草紙（安住院本）",
  titleEn: "Jigoku Sōshi (An-ju-in Version)",
  status: "published",
  version: 1,
  ranks: [
    {
      id: "master",
      minCorrect: 4,
      maxCorrect: 4,
      labelJa: "地獄草紙マスター",
      labelEn: "Jigoku Sōshi Master",
    },
    {
      id: "observer",
      minCorrect: 2,
      maxCorrect: 3,
      labelJa: "業苦の観察者",
      labelEn: "Observer of Karmic Torment",
    },
    {
      id: "beginner",
      minCorrect: 0,
      maxCorrect: 1,
      labelJa: "見習い行者",
      labelEn: "Novice Practitioner",
    },
  ],
  questions: [
    {
      id: "q1",
      order: 1,
      promptJa:
        "第1段「叫喚地獄第三別所・髪火流」では、どのような罪を犯した者がこの地獄に落ちると説かれていますか？",
      promptEn:
        "In Chapter 1, 'Kyokan Hell - 3rd Bessho: Hatsukaru,' what sin causes a person to fall into this hell?",
      choices: [
        {
          id: "c1",
          labelJa: "五戒を守っている人に言葉巧みに酒を飲ませた者",
          labelEn:
            "Those who cleverly persuaded people keeping the five precepts to drink alcohol",
        },
        {
          id: "c2",
          labelJa: "酒に水を混ぜて売り、不当な巨利を得た者",
          labelEn:
            "Those who diluted sake with water and sold it for huge profits",
        },
        {
          id: "c3",
          labelJa: "旅人に酒を飲ませて酔わせ、所持品を奪って殺めた者",
          labelEn:
            "Those who got travelers drunk, robbed their belongings, and murdered them",
        },
        {
          id: "c4",
          labelJa: "五戒を守る人に酒を飲ませて酔わせ、もてあそんで喜んだ者",
          labelEn:
            "Those who got precept-keepers drunk and toyed with them for amusement",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "詞書によると、生前に殺生・偸盗・邪淫・妄語を行い、さらに五戒を守っている人に言葉巧みに酒の功徳を説いて飲ませた者が髪火流（はつかる）に落ち、熱鉄の犬や鉄の嘴を持つ鷲に襲われるとされています。",
      explanationEn:
        "According to the text, those who committed killing, stealing, lust, and lies, and cleverly praised alcohol to make precept-keepers drink, fall into Hatsukaru, where they are attacked by red-hot iron dogs and iron-beaked vultures.",
      target: { x: 82.2, y: 53.2, w: 7.5, h: 85.8, scale: 4.6 },
      jump: { type: "chapter", chapter: 1 },
      jumpLabelJa: "関連シーン（第1段）を見る",
      jumpLabelEn: "View Related Scene (Chapter 1)",
    },
    {
      id: "q2",
      order: 2,
      promptJa:
        "第2段「叫喚地獄第四別所・火末虫」において、酒に水増しをして売り巨利を得た者が受ける責め苦はどれですか？",
      promptEn:
        "In Chapter 2, 'Kyokan Hell - 4th Bessho: Kamatsumushi,' what torment awaits those who profited by diluting sake with water?",
      choices: [
        {
          id: "c1",
          labelJa: "熱鉄の犬に足を咬まれ、鷲に頭蓋骨の脳髄を飲まれる",
          labelEn:
            "Having their legs bitten by iron dogs and their marrow drunk by vultures",
        },
        {
          id: "c2",
          labelJa: "自らの身体から無数の虫がわき、肉や骨の髄まで食いさいなまれる",
          labelEn:
            "Countless worms emerge from their own bodies, devouring their flesh and bone marrow",
        },
        {
          id: "c3",
          labelJa: "厚さ二百肘の業火に投げ込まれ、焼け切れては蘇ることを繰り返す",
          labelEn:
            "Being thrown into karmic fire 200 cubits thick, burning away and reviving endlessly",
        },
        {
          id: "c4",
          labelJa: "溶けた銅や血が混じった熱沸河の中を絶えず泳がされる",
          labelEn:
            "Being forced to swim endlessly in a boiling river of molten copper and blood",
        },
      ],
      correctIndex: 1,
      explanationJa:
        "火末虫（かまつむし）では、酒の中に水増しをして売った罪の応報として、自らの身体から数多（あまた）の虫がわき出し、肉体や骨の髄までも食いさいなまれる苦しみを受けます。",
      explanationEn:
        "In Kamatsumushi, as karmic retribution for diluting sake to profit, countless worms spring from the sinners' own bodies and devour their flesh down to the bone marrow.",
      target: { x: 61.2, y: 47.9, w: 9.3, h: 91.7, scale: 4.6 },
      jump: { type: "chapter", chapter: 2 },
      jumpLabelJa: "関連シーン（第2段）を見る",
      jumpLabelEn: "View Related Scene (Chapter 2)",
    },
    {
      id: "q3",
      order: 3,
      promptJa:
        "第3段「叫喚地獄第十五別所・雲火霧」で描かれている、罪人が受ける苦しみの特徴は何ですか？",
      promptEn:
        "What characterizes the torment endured by sinners in Chapter 3, 'Kyokan Hell - 15th Bessho: Unkamu'?",
      choices: [
        {
          id: "c1",
          labelJa:
            "獄卒に業火へ投げ込まれ、足の先から頭の先まで焼け切れては蘇り、再び焼かれる",
          labelEn:
            "Warders throw them into karmic fire where they burn completely, revive, and are burned again",
        },
        {
          id: "c2",
          labelJa: "天から降り注ぐ焼け石に打たれながら、熱湯の河を泳ぎ続ける",
          labelEn:
            "Being struck by raining burning stones while swimming in a boiling river",
        },
        {
          id: "c3",
          labelJa: "鉄の嘴を持った鷲に頭蓋骨に穴を開けられる",
          labelEn: "Having their skulls pierced by vultures with iron beaks",
        },
        {
          id: "c4",
          labelJa: "体内からわき出た虫に骨の髄まで食い尽くされる",
          labelEn: "Having their bone marrow devoured by worms emerging from within",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "五戒を守る人に酒を飲ませて酔わせ、もてあそんで喜んだ者が落ちる雲火霧（うんかむ）では、厚さ二百肘もの業火に投げ込まれ、「焼け切って消え失せてはまた蘇り、蘇ればまた焼かれる」という終わりのない苦しみが繰り返されます。",
      explanationEn:
        "In Unkamu, where those who intoxicated and toyed with precept-keepers fall, sinners are cast into fire 200 cubits thick, burning away completely only to revive and be burned again in an endless cycle.",
      target: { x: 37.7, y: 48.4, w: 10, h: 92.9, scale: 4.6 },
      jump: { type: "chapter", chapter: 3 },
      jumpLabelJa: "関連シーン（第3段）を見る",
      jumpLabelEn: "View Related Scene (Chapter 3)",
    },
    {
      id: "q4",
      order: 4,
      promptJa:
        "第4段「叫喚地獄第六別所・雨炎火石」で、旅人を酔わせて財物を奪い殺めた者が泳がされる熱い河の名は何ですか？",
      promptEn:
        "In Chapter 4, 'Kyokan Hell - 6th Bessho: Uenkaseki,' what is the name of the boiling river in which those who drugged, robbed, and murdered travelers must swim?",
      choices: [
        { id: "c1", labelJa: "三途河（さんずがわ）", labelEn: "Sanzu River" },
        { id: "c2", labelJa: "髪火流（はつかる）", labelEn: "Hatsukaru River" },
        {
          id: "c3",
          labelJa: "熱沸河（ねっぷつか）",
          labelEn: "Nepputsu River",
        },
        { id: "c4", labelJa: "雲火霧（うんかむ）", labelEn: "Unkamu River" },
      ],
      correctIndex: 2,
      explanationJa:
        "雨炎火石（うえんかせき）では、天から炎を帯びた焼け石が降り注ぐとともに、銅（あかがね）の湯・白鑞（びゃくろう）の湯・熱い血が混じって流れる「熱沸河（ねっぷつか）」の中を絶えず泳がされる苦しみを受けます。",
      explanationEn:
        "In Uenkaseki, flaming stones rain from the sky while sinners are forced to swim endlessly in the Nepputsu River, a boiling mixture of molten copper, molten tin, and hot blood.",
      target: { x: 9.2, y: 45.6, w: 10.7, h: 91, scale: 4.6 },
      jump: { type: "chapter", chapter: 4 },
      jumpLabelJa: "関連シーン（第4段）を見る",
      jumpLabelEn: "View Related Scene (Chapter 4)",
    },
  ],
  resultLinks: [
    {
      type: "scroll",
      titleen: "jigokusoushi_anzyuin",
      labelJa: "もう一度絵巻を見る",
      labelEn: "View Scroll Again",
    },
    {
      type: "path",
      path: "/catalog",
      labelJa: "絵巻一覧に戻る",
      labelEn: "Back to List",
    },
  ],
};