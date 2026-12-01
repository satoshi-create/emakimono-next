import type { QuizDefinition } from "@/types/quiz";

export const KUSOUZU_WELLCOME_NOBLE_LADY_QUIZ: QuizDefinition = {
  id: "kusouzu_wellcome_noble_lady-quiz",
  titleen: "kusouzu_wellcome_noble_lady",
  titleJa: "小野小町九相図（Wellcome コレクション）",
  status: "published",
  version: 1,
  ranks: [
    {
      id: "master",
      minCorrect: 5,
      maxCorrect: 5,
      labelJa: "マスター",
      labelEn: "Master",
    },
    {
      id: "observer",
      minCorrect: 3,
      maxCorrect: 4,
      labelJa: "観察者",
      labelEn: "Observer",
    },
    {
      id: "beginner",
      minCorrect: 0,
      maxCorrect: 2,
      labelJa: "見習い行者",
      labelEn: "Novice Practitioner",
    },
  ],
  questions: [
      {
        id: "q1",
        order: 1,
        promptJa: "第1段「生前の貴婦人」において、小野小町とされる貴婦人が朱塗りの机に向かって座り、左手に持っているものは何ですか？",
        promptEn: "In Chapter 1 ('The Noble Lady in Her Lifetime'), what is the court lady identified with Ono no Komachi holding in her left hand as she sits at a red table?",
        choices: [
          {
            id: "A",
            labelJa: "辞世の歌をしたためた和歌の巻物",
            labelEn: "A scroll on which she has written her farewell poem",
          },
          {
            id: "B",
            labelJa: "自分の姿を映す手鏡",
            labelEn: "A hand mirror reflecting her face",
          },
          {
            id: "C",
            labelJa: "仏の教えを記した経典の冊子",
            labelEn: "A booklet of Buddhist scriptures",
          },
          {
            id: "D",
            labelJa: "季節の花を活けた小さな花瓶",
            labelEn: "A small vase with seasonal flowers",
          },
        ],
target: { x: 94.8, y: 55.9, w: 6.7, h: 65.9, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "第1段では、小野小町とされる貴婦人が朱塗りの机に向かい、左手に辞世の歌を書いた和歌の巻物を持って座っています。青白い顔色と沈んだ表情が、迫り来る死を予感させます。",
        explanationEn: "In Chapter 1, the court lady identified with Ono no Komachi sits at a low red table holding a scroll inscribed with her farewell poem in her left hand, her pallid face and preoccupied expression foreshadowing approaching death.",
      },
      {
        id: "q2",
        order: 2,
        promptJa: "第2段で息を引き取った貴婦人の遺体は、第3段「膨張」ではどのような場所に運ばれて描かれていますか？",
        promptEn: "After passing away in Chapter 2, where is the noble lady's body placed in Chapter 3 ('The Body Subject to Distension')?",
        choices: [
          {
            id: "A",
            labelJa: "屋外（野外）に運び出され、ござの上に腰布一枚の姿で横たえられている",
            labelEn: "Out of doors, laid on a mat wearing only a loincloth",
          },
          {
            id: "B",
            labelJa: "寺院の本堂の祭壇に安置され、僧侶たちに囲まれている",
            labelEn: "Enshrined on the main altar of a temple surrounded by monks",
          },
          {
            id: "C",
            labelJa: "宮中の寝殿の帳台（ちょうだい）の中に納められている",
            labelEn: "Placed inside the curtained dais of a palace bedchamber",
          },
          {
            id: "D",
            labelJa: "牛車に乗せられて都の大路を運ばれている",
            labelEn: "Carried along the capital's main avenue in an ox cart",
          },
        ],
target: { x: 72, y: 50.7, w: 10, h: 91.4, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "第2段では室内で布団を掛けられ2人の付き添いに見守られていましたが、第3段では遺体が野外に運ばれ、ござの上に腰布一枚の姿で横たわる様子が描かれます。",
        explanationEn: "While Chapter 2 shows her indoors under a blanket attended by two mourners, in Chapter 3 her body is carried out of doors and laid on a mat wearing only a loincloth.",
      },
      {
        id: "q3",
        order: 3,
        promptJa: "第4段〜第6段にかけて血の滲出と腐敗が進んだ遺体は、第6段「鳥獣に啄ばまれる」でどのような姿として描かれますか？",
        promptEn: "After blood exudation and advanced putrefaction in Chapters 4–5, how is the body depicted in Chapter 6 ('The Body Consumed by Birds and Animals')?",
        choices: [
          {
            id: "A",
            labelJa: "鳥や小動物に啄ばまれる餌となり、肉体の儚さと無常を観ずる姿",
            labelEn: "As carrion being scavenged by birds and small animals, illustrating impermanence",
          },
          {
            id: "B",
            labelJa: "天女たちが舞い降りて花びらで遺体を覆い隠す姿",
            labelEn: "Covered in flower petals by descending celestial maidens",
          },
          {
            id: "C",
            labelJa: "家族の手によって棺に納められ埋葬される姿",
            labelEn: "Placed into a coffin and buried by her family",
          },
          {
            id: "D",
            labelJa: "清らかな泉の水に洗い流されて生前の美しさを取り戻す姿",
            labelEn: "Washed by a pure spring and restored to her former beauty",
          },
        ],
target: { x: 37.6, y: 48.4, w: 8.5, h: 89.8, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "第6段では腐敗した遺体が鳥や小動物に啄ばまれる餌となっており、九相図はこの姿を観ずることで肉体の儚さ・輪廻と無常を思い知ることを目的としています。",
        explanationEn: "In Chapter 6, the putrefying body becomes carrion for scavenging birds and small animals—a stage intended to contemplate bodily transience, rebirth, and impermanence.",
      },
      {
        id: "q4",
        order: 4,
        promptJa: "第7段「白骨化」において、肉が朽ち果てて骨格があらわになった遺体の背景に咲き、生と死の対照を描いている植物は何ですか？",
        promptEn: "In Chapter 7 ('The Body Reduced to a Skeleton'), what flowering plant blooms in the background to contrast life and death?",
        choices: [
          {
            id: "A",
            labelJa: "藤の花",
            labelEn: "Wisteria flowers",
          },
          {
            id: "B",
            labelJa: "蓮の花",
            labelEn: "Lotus flowers",
          },
          {
            id: "C",
            labelJa: "牡丹の花",
            labelEn: "Peony flowers",
          },
          {
            id: "D",
            labelJa: "菊の花",
            labelEn: "Chrysanthemum flowers",
          },
        ],
target: { x: 27, y: 48.3, w: 10.3, h: 91.6, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "第7段では肉がほぼ朽ち果てて白骨化した姿の背景に藤の花が咲いており、朽ちゆく死と咲き誇る生の鮮烈な対照が描かれています。",
        explanationEn: "In Chapter 7, with the flesh almost entirely decayed to reveal the skeleton, wisteria blossoms bloom in the background, creating a vivid contrast between life and death.",
      },
      {
        id: "q5",
        order: 5,
        promptJa: "骨も散乱した第8段を経て、最終段である第9段「墓標」でその地に建てられているものは何ですか？",
        promptEn: "Following the scattered bones of Chapter 8, what remains standing on the site in the final scene, Chapter 9 ('The Memorial Structure')?",
        choices: [
          {
            id: "A",
            labelJa: "戒名が梵字で記された卒塔婆（そとうば）",
            labelEn: "A wooden memorial stupa (sotoba) inscribed with her Buddhist death-name in Sanskrit",
          },
          {
            id: "B",
            labelJa: "生前の姿を刻んだ等身大の石像",
            labelEn: "A life-sized stone statue carved in her likeness",
          },
          {
            id: "C",
            labelJa: "辞世の歌を彫り込んだ銅の鐘",
            labelEn: "A bronze bell engraved with her farewell poem",
          },
          {
            id: "D",
            labelJa: "朱塗りの机と巻物を納めた小さな祠",
            labelEn: "A small shrine housing her red table and scroll",
          },
        ],
target: { x: 4.4, y: 43.8, w: 7.2, h: 84.2, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "第9段では遺体の痕跡が完全に失われ、戒名が梵字で記された卒塔婆だけが建てられており、「すべて無常である」という仏教の教えとともに九相図が結ばれます。",
        explanationEn: "In Chapter 9, all physical remains have vanished and only a memorial structure inscribed with her Buddhist death-name in Sanskrit remains, closing the series with the Buddhist teaching of impermanence.",
      },
  ],
  resultLinks: [
    {
      type: "scroll",
      titleen: "kusouzu_wellcome_noble_lady",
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
