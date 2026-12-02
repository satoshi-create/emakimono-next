import type { QuizDefinition } from "@/types/quiz";

export const JIGOKUSOUSHI_MASUDA_KOU_QUIZ: QuizDefinition = {
  id: "jigokusoushi_masuda_kou-quiz",
  titleen: "jigokusoushi_masuda_kou",
  titleJa: "地獄草紙（益田家甲本）",
  status: "published",
  version: 1,
  ranks: [
    {
      id: "master",
      minCorrect: 2,
      maxCorrect: 2,
      labelJa: "マスター",
      labelEn: "Master",
    },
    {
      id: "observer",
      minCorrect: 1,
      maxCorrect: 1,
      labelJa: "観察者",
      labelEn: "Observer",
    },
    {
      id: "beginner",
      minCorrect: 0,
      maxCorrect: 0,
      labelJa: "見習い行者",
      labelEn: "Novice Practitioner",
    },
  ],
  questions: [
      {
        id: "q1",
        order: 1,
        promptJa: "第1段の『馬頭羅刹経』に基づく「火象地獄（かぞうじごく）」には、生前にどのような罪を犯した者が堕ちると説かれていますか？",
        promptEn: "According to the Batō-rasha-kyō depicted in Chapter 1, who falls into the Fire Elephant Hell (Kazō Jigoku)?",
        choices: [
          {
            id: "A",
            labelJa: "殺生・偸盗・邪淫・妄語を犯し、また五戒を守る者に酒を飲ませて酔わせた僧侶",
            labelEn: "Monks who broke the precepts through killing, stealing, lust, and lying, or gave alcohol to those keeping the five precepts",
          },
          {
            id: "B",
            labelJa: "年貢を納めずに逃亡し、戦乱で寺社を焼き払った武士",
            labelEn: "Warriors who evaded taxes and burned down temples in battle",
          },
          {
            id: "C",
            labelJa: "親不孝を重ねて家財を散財した裕福な商人",
            labelEn: "Wealthy merchants who squandered family fortunes and neglected their parents",
          },
          {
            id: "D",
            labelJa: "偽りの占いで人々を惑わせた陰陽師",
            labelEn: "Diviners who misled people with false prophecies",
          },
        ],
target: { x: 56, y: 50.4, w: 17.4, h: 98.8, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "『馬頭羅刹経』に説かれる火象地獄は、沙門（僧侶）でありながら戒律を破り、殺生・偸盗・邪淫・妄語を犯したり、五戒を守る者に酒を飲ませたりした者が堕ち、火の象のような猛獣に噛み砕かれる苦しみを受けると記されています。",
        explanationEn: "Described in the Batō-rasha-kyō, the Fire Elephant Hell is where monks who broke their precepts—committing killing, stealing, lust, and lying, or giving alcohol to precept-keepers—are crushed by fiery elephant-like beasts.",
      },
      {
        id: "q2",
        order: 2,
        promptJa: "第2段に描かれる「咩声地獄（めいしょうじごく）」の名称の由来として、解説から読み取れるものはどれですか？",
        promptEn: "According to the commentary for Chapter 2, what is the origin of the name 'Meishō Jigoku' (Sheep's Cry Hell)?",
        choices: [
          {
            id: "A",
            labelJa: "「咩声」とは羊の鳴き声を表す字で、猛火に投げ込まれる罪人が責め苦のうちにあげる叫びをたとえたもの",
            labelEn: "The characters literally denote the bleating of a sheep, likening the shrieks of sinners driven into raging flames to an animal's cry",
          },
          {
            id: "B",
            labelJa: "羊の姿をした獄卒が罪人を角で突き上げる地獄であることから名付けられたもの",
            labelEn: "It was named after sheep-headed jailers who gore sinners with their horns",
          },
          {
            id: "C",
            labelJa: "生前に羊の肉を好んで食べた僧侶だけが堕ちる地獄であることから名付けられたもの",
            labelEn: "It was named because only monks who ate mutton in life fall into this hell",
          },
          {
            id: "D",
            labelJa: "地獄の底から聞こえる読経の声が羊の群れの足音に似ていることから名付けられたもの",
            labelEn: "It was named because the chanting heard from the depths sounds like a flock of sheep",
          },
        ],
target: { x: 9.5, y: 49.4, w: 18.2, h: 95.2, scale: 4.6 },
        correctIndex: 0,
        explanationJa: "「咩声（めいしょう／めこく）」は羊の鳴き声を表す字であり、赤い鬼たちに追い立てられて猛火の中へ投げ込まれる罪人が、逃れる術もなくあげる叫び声をたとえた名称とされています。",
        explanationEn: "The characters for 'Meishō' literally mean the cry of a sheep, likening the helpless screams of sinners driven into raging flames by red demons to an animal's bleat.",
      },
  ],
  resultLinks: [
    {
      type: "scroll",
      titleen: "jigokusoushi_masuda_kou",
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
