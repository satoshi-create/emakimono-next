import type { QuizDefinition } from "@/types/quiz";

export const ESHI_NO_SOSHI_TOHAKU_QUIZ: QuizDefinition = {
  id: "eshi-no-soshi_tohaku-quiz",
  titleen: "eshi-no-soshi_tohaku",
  titleJa: "絵師草紙",
  titleEn: "Eshi Sōshi (Illustrated Tale of a Painter)",
  status: "published",
  version: 1,
  questions: [
    {
      id: "q1",
      order: 1,
      promptJa:
        "第1段で、朝廷から領地（知行）を与える宣旨を受けた絵師の一家が大はしゃぎで祝宴を開いた際、酔った使者はどのような失敗をしてしまいましたか？",
      promptEn:
        "In Section 1, when the painter's household threw a celebratory party after receiving an imperial decree granting a fief, what mishap befell the drunk messenger?",
      choices: [
        {
          id: "A",
          labelJa: "縁側の破れに足を入れて転び、祝いの酒をこぼした",
          labelEn:
            "He caught his foot in a broken veranda, fell, and spilled the celebratory sake",
        },
        {
          id: "B",
          labelJa: "朝廷からの大切な宣旨を誤って火鉢に落とした",
          labelEn: "He accidentally dropped the imperial decree into a brazier",
        },
        {
          id: "C",
          labelJa: "酔いつぶれて年貢の帳簿を破り捨ててしまった",
          labelEn: "He got completely drunk and tore up the land tax ledgers",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "縁の破れに足を入れて倒れた使者は酒をこぼしてしまい、仕方なく水を加えて薄めた酒を出しましたが、皆酔っていたため気づかず朝から飲み続けたと描かれています。",
      explanationEn:
        "After tripping on a broken spot on the veranda and spilling the sake, the messenger diluted the remaining wine with water, though everyone was too drunk to notice.",
      target: { x: 66.8, y: 47.8, w: 1.5, h: 75.9, scale: 4.6 },
    },
    {
      id: "q2",
      order: 2,
      promptJa:
        "第2段で、絵師が与えられた領地へ使いを出したところ、戻ってきた手紙にはどのような現実が書かれていましたか？",
      promptEn:
        "In Section 2, when the painter sent a messenger to inspect the newly granted fief, what reality was reported in the returning letter?",
      choices: [
        {
          id: "A",
          labelJa: "年貢がまったく納められない荒れ地であった",
          labelEn: "It was a wasteland that yielded no annual tribute at all",
        },
        {
          id: "B",
          labelJa: "豊作すぎて倉庫に米が入りきらないほどであった",
          labelEn: "The harvest was so abundant that the storehouses overflowed",
        },
        {
          id: "C",
          labelJa: "すでに別の貴族の別荘が建てられていた",
          labelEn: "Another nobleman's villa had already been built there",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "手紙には現地の土民が威勢を張り年貢がまったくないことだけが記されており、一家の喜びが「ぬか喜び」だったことが判明します。",
      explanationEn:
        "The letter stated solely that the local peasantry yielded no annual tribute, revealing that the family's celebration had been hollow.",
      target: { x: 52.6, y: 29.5, w: 2.2, h: 57.7, scale: 4.6 },
    },
    {
      id: "q3",
      order: 3,
      promptJa:
        "第3段で、困窮した絵師が都へ戻り嘆願した際、家には「古い絵本と旧記」のほかに何もないと訴えましたか？",
      promptEn:
        "In Section 3, when the impoverished painter returned to the capital to petition for help, what did he claim was all he possessed at home besides old picture books and records?",
      choices: [
        {
          id: "A",
          labelJa: "針を立てるほどの私有地（知行）すらない",
          labelEn: "Not even private land the size of a single needle",
        },
        {
          id: "B",
          labelJa: "高価な唐物の絵具と金の屏風だけがある",
          labelEn: "Only expensive imported pigments and gold folding screens",
        },
        {
          id: "C",
          labelJa: "大勢の弟子を養うための広い屋敷だけがある",
          labelEn: "Only a spacious mansion to house his many apprentices",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "絵師は「針を立つる所も知行なし」と訴え、中国の故事（顔淵の一箪の食・原憲の百結の衣）を引いて極貧の暮らしぶりを嘆願しました。",
      explanationEn:
        "He pleaded that he held not even land the size of a needle, citing Chinese parables of extreme poverty to appeal to the courtier.",
      target: { x: 22, y: 49.7, w: 3.8, h: 87.4, scale: 4.6 },
    },
    {
      id: "q4",
      order: 4,
      promptJa:
        "第4段で、絵師の涙ながらの訴えに対し、朝廷からは「もとの伊州（いしゅう）の地を返す」との勅答がありましたが、絵師はどう反応しましたか？",
      promptEn:
        "In Section 4, in response to the painter's tearful plea, the court promised to restore his original land in Ishu. How did the painter react?",
      choices: [
        {
          id: "A",
          labelJa: "あまりに遠すぎて通えないため、重ねて願い出た",
          labelEn:
            "He petitioned again because it was far too remote to travel and serve from",
        },
        {
          id: "B",
          labelJa: "大喜びして即座に伊州へ移住する準備を始めた",
          labelEn: "He rejoiced and immediately prepared to move to Ishu",
        },
        {
          id: "C",
          labelJa: "絵師の仕事を辞めて伊州で農業を始めると宣言した",
          labelEn: "He declared he would quit painting and take up farming in Ishu",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "もとの伊州の地は都からあまりに遠く、旅費や開発の元手もないため都での奉公が続けられないとして、絵師は重ねて陳情を行いました。",
      explanationEn:
        "Because Ishu was too distant and he lacked the means to develop it while serving in the capital, the painter submitted a further appeal.",
      target: { x: 15, y: 46, w: 3.2, h: 73.2, scale: 4.6 },
    },
    {
      id: "q5",
      order: 5,
      promptJa:
        "第5段で、願いの返事が延びて春半ばになり「盛者必衰」を悟った絵師は、わが子をどこへ遣わしましたか？",
      promptEn:
        "In Section 5, when the reply dragged on into mid-spring and the painter realized that all prosperity must decline, where did he send his son?",
      choices: [
        {
          id: "A",
          labelJa: "真言修行の霊場（山寺）",
          labelEn: "A sacred mountain site for Shingon Buddhist practice",
        },
        {
          id: "B",
          labelJa: "鎌倉幕府の将軍のもと",
          labelEn: "The court of the Shogun in Kamakura",
        },
        {
          id: "C",
          labelJa: "宋（中国）へ渡る貿易船",
          labelEn: "A merchant ship bound for Song China",
        },
      ],
      correctIndex: 0,
      explanationJa:
        "妻子や財宝への執着を断ち切った絵師は、一人の子を真言修行の霊場へ送り出し、自らは絵師としての真の姿を後世に書き残す決意を記しています。",
      explanationEn:
        "Cutting his attachments to family and possessions, he sent his only son to a Shingon practice site and resolved to record the true state of his craft for posterity.",
      target: { x: 6.4, y: 49.5, w: 5.2, h: 81.7, scale: 4.6 },
    },
  ],
};