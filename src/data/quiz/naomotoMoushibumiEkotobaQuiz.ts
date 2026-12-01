import type { QuizDefinition } from "@/types/quiz";

export const NAOMOTO_MOUSHIBUMI_EKOTOBA_QUIZ: QuizDefinition = {
  id: "naomoto_moushibumi_ekotoba-quiz",
  titleen: "naomoto_moushibumi_ekotoba",
  titleJa: "直幹申文絵詞",
  status: "published",
  version: 1,
  ranks: [
    {
      id: "master",
      minCorrect: 4,
      maxCorrect: 4,
      labelJa: "マスター",
      labelEn: "Master",
    },
    {
      id: "observer",
      minCorrect: 4,
      maxCorrect: 6,
      labelJa: "観察者",
      labelEn: "Observer",
    },
    {
      id: "beginner",
      minCorrect: 0,
      maxCorrect: 3,
      labelJa: "見習い行者",
      labelEn: "Novice Practitioner",
    },
  ],
  questions: [
      {
        id: "q1",
        order: 1,
        promptJa: "文章博士・橘直幹がみずから申文を書いて「民部大輔（みんぶのたいふ）」の兼官を願い出た直接の動機として、第1段の絵と詞書から読み取れるものはどれですか？",
        promptEn: "What is the direct motive for Doctor of Letters Tachibana no Naomoto writing a petition for concurrent office as Minbu no Taifu, as shown in the painting and text of Chapter 1?",
        choices: [
          {
            id: "A",
            labelJa: "才学にすぐれながら家は雨漏りするほど貧しく、子だくさんの暮らしを支えるため",
            labelEn: "Despite his learning, his house leaked from poverty and he needed to support his large household",
          },
          {
            id: "B",
            labelJa: "病に倒れた父・長盛の治療費を工面するため",
            labelEn: "To pay for the medical expenses of his ailing father, Nagamori",
          },
          {
            id: "C",
            labelJa: "戦乱で焼失した自邸の庭園を再建するため",
            labelEn: "To rebuild his garden destroyed in warfare",
          },
          {
            id: "D",
            labelJa: "唐へ渡航して新たな経典を収集する資金を得るため",
            labelEn: "To fund a voyage to Tang China to collect new scriptures",
          },
        ],
        correctIndex: 0,
        explanationJa: "第1段の詞書では顔淵や原憲の故事に喩えて才学と貧困の落差が語られ、絵でも子らが遊ぶ室内や雨漏りじみた家屋が描かれており、窮乏と家族の多さが申文を書く動機として視覚化されています。",
        explanationEn: "The text of Chapter 1 likens Naomoto's hardship to classical exemplars of scholarly poverty, and the painting depicts children playing indoors and a worn, leaky house, visualizing the poverty and large family driving his petition.",
        target: { x: 88.6, y: 49.9, w: 3.1, h: 95.9, scale: 4.6 },
      },
      {
        id: "q2",
        order: 2,
        promptJa: "第2段において、直幹が小野道風に清書させて奏聞した申文を村上天皇がみずから開いて読んだ際、帝が機嫌を損ねるきっかけとなった文言はどれですか？",
        promptEn: "In Chapter 2, which phrase in the petition fair-copied by Ono no Michikaze offended Emperor Murakami when he opened and read it himself?",
        choices: [
          {
            id: "A",
            labelJa: "「人によりて事異なり」",
            labelEn: "“Things differ by the person”",
          },
          {
            id: "B",
            labelJa: "「世はいまだうせざりけり」",
            labelEn: "“The realm is not yet lost”",
          },
          {
            id: "C",
            labelJa: "「百王をまぶりたてまつらむ」",
            labelEn: "“To protect a hundred sovereigns”",
          },
          {
            id: "D",
            labelJa: "「風月に巧みなりけれども」",
            labelEn: "“Though skilled in poetry”",
          },
        ],
target: { x: 75.7, y: 49.8, w: 1.7, h: 98.8, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "兼官の格差への不満を率直に述べた「人に依りて事異なり」という文言に至って帝の機嫌が損なわれ、申文を差し置かれたことで周囲の廷臣たちも恐れおののきました。",
        explanationEn: "When the Emperor reached the blunt line “things differ depending on the person”—complaining about unequal favor in concurrent offices—his mood darkened and the courtiers grew fearful.",
      },
      {
        id: "q3",
        order: 3,
        promptJa: "第3段に引用された申文の中で、直幹が「7年も一職のみを守ってきた自身の不遇」と対比して引き合いに出した人物と先例はどれですか？",
        promptEn: "In the petition quoted in Chapter 3, whom did Naomoto cite as a contrasting precedent to his own hardship of holding a single post for seven years?",
        choices: [
          {
            id: "A",
            labelJa: "三統元夏（みむねのもとなつ）が儒職に任じられた際、式部少輔を止められず「兼」の字を賜ったこと",
            labelEn: "Mimune no Motonatsu retained his post as Junior Assistant of Ceremonial and received a concurrent appointment when named to a Confucian office",
          },
          {
            id: "B",
            labelJa: "小野道風が清書の功により即座に大臣へ昇進したこと",
            labelEn: "Ono no Michikaze was immediately promoted to Minister for his calligraphy",
          },
          {
            id: "C",
            labelJa: "藤原実頼が内裏炎上の功で摂政に任じられたこと",
            labelEn: "Fujiwara no Saneyori was appointed Regent for his service during the palace fire",
          },
          {
            id: "D",
            labelJa: "父・長盛が文章博士と国司を三代続けて兼任したこと",
            labelEn: "His father Nagamori held Doctor of Letters and provincial governor concurrently for three generations",
          },
        ],
target: { x: 60.9, y: 50.8, w: 2.9, h: 100, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "直幹は天暦2年に大学頭・大内記の両官を止められた前例のない処遇と、天暦4年に三統元夏が式部少輔を兼ねたまま任官した例を対比し、天に代わって官を授けるはずが「人によりて事異なり」と愁訴の情を書き連ねました。",
        explanationEn: "Naomoto contrasted his unprecedented loss of both prior posts in Tenryaku 2 with Mimune no Motonatsu keeping his assistantship concurrently in Tenryaku 4, pleading the hardship of holding a single post for seven years.",
      },
      {
        id: "q4",
        order: 4,
        promptJa: "第4段の天徳4年の内裏炎上の際、避難した中院へ重宝が運び込まれるのを見た村上天皇が安否を尋ねたものはどれですか？",
        promptEn: "During the Tentoku 4 palace fire in Chapter 4, what did Emperor Murakami inquire after once he moved to the Chūin and saw royal heirlooms carried out?",
        choices: [
          {
            id: "A",
            labelJa: "直幹の申文（「直幹が申文は取り出したや」）",
            labelEn: "Naomoto’s petition (“Was Naomoto’s petition brought out?”)",
          },
          {
            id: "B",
            labelJa: "小野道風が清書した屏風",
            labelEn: "A folding screen fair-copied by Ono no Michikaze",
          },
          {
            id: "C",
            labelJa: "民部大輔の新たな辞令書",
            labelEn: "The new appointment order for Minbu no Taifu",
          },
          {
            id: "D",
            labelJa: "直幹の家族が避難する牛車",
            labelEn: "The ox cart carrying Naomoto’s family to safety",
          },
        ],
target: { x: 6.6, y: 49.5, w: 3.4, h: 93.2, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "奏覧時には不快を示していたにもかかわらず、内裏炎上の緊急時に天皇が「直幹が申文はとりいでたや」と安否を尋ねたため、人々はありがたいことだと感嘆しました（また同段では小野宮実頼が紫宸殿の桜の梢に神鏡を見出し袖に受け止めた奇瑞も描かれます）。",
        explanationEn: "Despite his displeasure when the petition was first presented, the Emperor asked during the fire, “Was Naomoto’s petition taken out?”—moving those present to marvel at his concern.",
      },
  ],
  resultLinks: [
    {
      type: "scroll",
      titleen: "naomoto_moushibumi_ekotoba",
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
