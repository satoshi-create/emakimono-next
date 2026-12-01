import type { QuizDefinition } from "@/types/quiz";

export const GAKISOUSHI_KAWAMOTO_QUIZ: QuizDefinition = {
  id: "gakisoushi_kawamoto-quiz",
  titleen: "gakisoushi_kawamoto",
  titleJa: "餓鬼草紙（河本家本）",
  status: "published",
  version: 1,
  ranks: [
    {
      id: "master",
      minCorrect: 7,
      maxCorrect: 7,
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
        promptJa: "第1段「欲色餓鬼（よくじきがき）」は、生前にどのような行いをした者の報いとして生まれ変わった存在とされていますか？",
        promptEn: "In Chapter 1, 'Yokujiki Gaki' (Lustful Hungry Ghost), what misdeeds in a past life caused a person to be reborn as this ghost?",
        choices: [
          {
            id: "A",
            labelJa: "体を売って金を得たり、人を色欲へと誘惑したりした者",
            labelEn: "Those who sold their bodies for money or lured others into lust",
          },
          {
            id: "B",
            labelJa: "戒律を破り、村から村へ渡り歩いて人をだまして金品を得た僧侶",
            labelEn: "Monks who broke their vows and wandered villages deceiving people for money",
          },
          {
            id: "C",
            labelJa: "生きているときに物惜しみをして施しをせず、僧侶に汚い食べ物を差し出した者",
            labelEn: "Miserly people who gave no alms and offered unclean food to monks",
          },
          {
            id: "D",
            labelJa: "山道で強盗を働き、木を切り倒したり水源を壊したりして旅人の荷物を奪った者",
            labelEn: "Bandits who robbed travelers and destroyed trees and water sources",
          },
        ],
target: { x: 85.1, y: 38.9, w: 5.9, h: 77.9, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "欲色餓鬼は、生前に体を売って金を得たり、人を色欲へと誘惑したりした者の報いとされ、思いのままに姿を変えながら遊女や貴族の宴会のそばに目に見えない姿で紛れ込んでいます。",
        explanationEn: "The lustful hungry ghost is retribution for selling one's body or luring others into lust; able to change form at will, it lurks unseen beside a biwa-playing courtesan and a noble banquet.",
      },
      {
        id: "q2",
        order: 2,
        promptJa: "第2段「伺嬰児便餓鬼（しえいじべんがき）」が、出産の場をこっそりうかがっている理由は何ですか？",
        promptEn: "In Chapter 2, 'Shieijiben Kiga,' why does this hungry ghost secretly watch over childbirth?",
        choices: [
          {
            id: "A",
            labelJa: "産室に供えられた食べ物や飲み物を奪うため",
            labelEn: "To steal the food and drink offered in the birthing room",
          },
          {
            id: "B",
            labelJa: "生まれたばかりの赤ちゃんの命を奪って復讐するため",
            labelEn: "To take the life of the newborn baby in revenge",
          },
          {
            id: "C",
            labelJa: "出産に立ち会う僧侶の読経を聞いて成仏するため",
            labelEn: "To attain salvation by listening to the monk's sutras",
          },
          {
            id: "D",
            labelJa: "赤ちゃんの母親に憑依して炎を吐かせるため",
            labelEn: "To possess the mother and make her breathe fire",
          },
        ],
target: { x: 74.2, y: 49.6, w: 4.3, h: 98.9, scale: 4.6 },
        correctIndex: 1,
        explanationJa: "伺嬰児便餓鬼は、生前に赤ちゃんを殺された母親が「来世では夜叉となって復讐する」と誓ったことで餓鬼に生まれ変わった存在で、産褥の場をうかがい新生児の命を奪おうとします。",
        explanationEn: "Born from a mother whose child was killed and who swore to become a yaksha to exact revenge, this ghost watches over the birthing room waiting to take a newborn's life.",
      },
      {
        id: "q3",
        order: 3,
        promptJa: "第3段「伺便餓鬼（しべんがき）」の身体には、欲に焼かれた生き方を象徴するどのような特徴が描かれていますか？",
        promptEn: "In Chapter 3, 'Shiben Kiga,' what physical trait symbolizes a life consumed by craving?",
        choices: [
          {
            id: "A",
            labelJa: "全身の毛穴から炎が吹き出し、自分の体を焼いている",
            labelEn: "Flames burst from every pore of its body, burning itself",
          },
          {
            id: "B",
            labelJa: "口から無数の虫がわき出し、骨の髄まで食べられている",
            labelEn: "Countless worms emerge from its mouth and devour its bones",
          },
          {
            id: "C",
            labelJa: "頭が巨大で首が針のように細く、水を飲もうとすると喉が焼ける",
            labelEn: "It has a huge head and a needle-thin throat that burns when drinking",
          },
          {
            id: "D",
            labelJa: "背中から大きな鳥の翼が生え、空を飛び続けている",
            labelEn: "Large bird wings grow from its back, keeping it endlessly airborne",
          },
        ],
target: { x: 65.7, y: 48.6, w: 5.1, h: 98.1, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "生前に人をだまして財産を奪い、すきをうかがって盗みを働いた報いである伺便餓鬼は、全身の毛穴から炎を出して自らを焼きながら、道端の排泄物を求めてさまよいます。",
        explanationEn: "Reborn as retribution for fraud and theft, Shiben Kiga prowls near latrines seeking human waste while flames burst from all its pores, burning its own body.",
      },
      {
        id: "q4",
        order: 4,
        promptJa: "第4段「疾行餓鬼（しっこうがき）」に与えられた特徴と、その苦しみはどのようなものですか？",
        promptEn: "In Chapter 4, 'Shikko Kiga,' what ability and torment characterize this hungry ghost?",
        choices: [
          {
            id: "A",
            labelJa: "一瞬で遠い場所へ移動できるほど足が速いが、いくら走っても飢えが満たされない",
            labelEn: "It can run vast distances in an instant, yet no distance ever satisfies its hunger",
          },
          {
            id: "B",
            labelJa: "自由自在に姿を変えられるが、人に見られると石に変わってしまう",
            labelEn: "It can shapeshift freely, but turns to stone if seen by humans",
          },
          {
            id: "C",
            labelJa: "水の中を自在に泳げるが、陸に上がると息ができなくなる",
            labelEn: "It swims freely in water, but suffocates on dry land",
          },
          {
            id: "D",
            labelJa: "空を飛ぶことができるが、太陽の光に当たると灰になってしまう",
            labelEn: "It can fly through the sky, but turns to ash in sunlight",
          },
        ],
target: { x: 56.6, y: 49.1, w: 4, h: 94.8, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "戒律を破り村々を渡り歩いて人を欺き金品を得た僧侶が生まれ変わった疾行餓鬼は、一念の間に百千由旬を走る速さを与えられながらも、飢えは決して満たされず墓場をうろつきます。",
        explanationEn: "Once a vow-breaking monk who deceived villagers for wealth, Shikko Kiga is given blinding speed yet can never satisfy its hunger, prowling among grave mounds and corpses.",
      },
      {
        id: "q5",
        order: 5,
        promptJa: "第5段「食糞餓鬼（しょくふんがき）」に生まれ変わった原因となった、生前の行いはどれですか？",
        promptEn: "In Chapter 5, 'Shokufun Kiga,' what past behavior caused rebirth as this hungry ghost?",
        choices: [
          {
            id: "A",
            labelJa: "牢獄の囚人を飢えさせ、虐待した",
            labelEn: "Starving and abusing prisoners while serving as a jailer",
          },
          {
            id: "B",
            labelJa: "物惜しみをして人に施しをせず、僧侶に汚い食べ物を差し出した",
            labelEn: "Living miserly without giving alms and offering unclean food to monks",
          },
          {
            id: "C",
            labelJa: "酒に水を混ぜて売り、不当な利益を得た",
            labelEn: "Diluting sake with water to sell for unfair profit",
          },
          {
            id: "D",
            labelJa: "旅人の水源を壊し、荷物を奪い取った",
            labelEn: "Destroying travelers' water sources and robbing their goods",
          },
        ],
target: { x: 42.4, y: 48, w: 5.7, h: 95.8, scale: 4.6 },
        correctIndex: 1,
        explanationJa: "施しの心を持たず物惜しみをして生きたり、僧侶に汚い食べ物を差し出したりした者は、来世で人の排泄物を食べ物として求める食糞餓鬼になると説かれています。",
        explanationEn: "Those who lived miserly lives without giving alms or offered unclean food to monks were condemned to be reborn as Shokufun Kiga, seeking human waste for sustenance.",
      },
      {
        id: "q6",
        order: 6,
        promptJa: "第6段「曠野餓鬼（こうやがき）」が野原で受けている責め苦の描写として正しいものはどれですか？",
        promptEn: "In Chapter 6, 'Koya Kiga,' which description accurately reflects the torment suffered by this ghost in the open field?",
        choices: [
          {
            id: "A",
            labelJa: "水に近づくと消えてしまい、いばらに足を刺され、大きな鳥に目をついばまれる",
            labelEn: "Water vanishes when approached, thorns pierce its feet, and large birds peck its eyes",
          },
          {
            id: "B",
            labelJa: "熱鉄の犬に足を咬まれ、鉄の嘴を持つ鷲に頭蓋骨を砕かれる",
            labelEn: "Red-hot iron dogs bite its legs and iron-beaked vultures crush its skull",
          },
          {
            id: "C",
            labelJa: "熱い血と溶けた銅が混じる河の中を絶えず泳がされる",
            labelEn: "It is forced to swim endlessly in a boiling river of molten copper and blood",
          },
          {
            id: "D",
            labelJa: "墓地で死者を焼いた後の火のついた炭を食べさせられる",
            labelEn: "It is forced to eat burning coals from cremated corpses in a graveyard",
          },
        ],
target: { x: 33, y: 50.2, w: 4.6, h: 94.6, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "山野で強盗を働き木や水源を壊した報いである曠野餓鬼は、水を呼んでも近づくと消え、いばらに足を刺され、倒れた体を大きな鳥に襲われて目をついばまれる苦しみを受けます。",
        explanationEn: "As retribution for destroying trees and water sources while robbing travelers, Koya Kiga sees water vanish upon approach, is pierced by thorns, and has its eyes pecked by large birds.",
      },
      {
        id: "q7",
        order: 7,
        promptJa: "第7段「食火炭餓鬼（しょくかたんがき）」は、生前にどのような立場・行いをしていた者が生まれ変わった姿ですか？",
        promptEn: "In Chapter 7, 'Shokukatan Kiga,' what role and actions in a past life led to rebirth as this ghost?",
        choices: [
          {
            id: "A",
            labelJa: "牢獄を管理する役人で、囚人を飢えさせたり虐待したりした者",
            labelEn: "A prison official who starved and abused the prisoners in their charge",
          },
          {
            id: "B",
            labelJa: "寺の賽銭を盗み、仏像を売り払った僧侶",
            labelEn: "A monk who stole temple offerings and sold Buddhist statues",
          },
          {
            id: "C",
            labelJa: "戦場で味方を裏切り、城に火を放った武将",
            labelEn: "A warlord who betrayed allies and set fire to a castle",
          },
          {
            id: "D",
            labelJa: "飢饉の際に米を買い占めて高値で売りさばいた商人",
            labelEn: "A merchant who hoarded rice during a famine to sell at inflated prices",
          },
        ],
target: { x: 18.3, y: 48.2, w: 4.5, h: 100, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "刑罰を司る立場にありながら囚人を飢えさせ虐待した役人は、死後に墓地へ現れ、死者を焼いた後の火のついた炭を食べて飢えをしのごうとする食火炭餓鬼になるとされています。",
        explanationEn: "Prison officials who starved and abused inmates were condemned after death to appear in graveyards and eat the burning coals of cremated bodies to ease their hunger.",
      },
  ],
  resultLinks: [
    {
      type: "scroll",
      titleen: "gakisoushi_kawamoto",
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
