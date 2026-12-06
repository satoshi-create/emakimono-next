import type { HubPageConfig } from "@/types/hub";

/**
 * =============================================================================
 * 1. ハブページ定義マスターデータ (HUB_PAGES)
 * -----------------------------------------------------------------------------
 * 振る舞い不変の原則に基づき、旧 hubPages.json と完全同一のデータを保持する。
 * =============================================================================
 */
export const HUB_PAGES: HubPageConfig[] = [
  {
    slug: "chouju-giga",
    path: "/hub/chouju-giga",
    isBuiltin: true,
    titleJa: "鳥獣人物戯画",
    titleEn: "Chōjū-jinbutsu-giga",
    titleZh: "鸟兽人物戏画",
    titleFr: "Chōjū-jinbutsu-giga",
    titleEs: "Chōjū-jinbutsu-giga",
    descriptionJa:
      "平安〜鎌倉時代に描かれた全4巻からなる戯画絵巻。擬人化されたウサギやカエル、サルが躍動する名場面を横スクロールで鑑賞できます。",
    descriptionEn:
      "A four-scroll satirical masterpiece from the Heian–Kamakura period featuring frolicking rabbits, frogs, and monkeys. Browse all four scrolls horizontally.",
    descriptionZh:
      "平安至镰仓时代绘制的全四卷讽刺绘卷。横向滚动欣赏拟人化的兔、蛙、猴等名场面。",
    descriptionFr:
      "Chef-d’œuvre satirique en quatre rouleaux de l’époque Heian–Kamakura : lapins, grenouilles et singes en mouvement. Parcourez les quatre rouleaux en défilement horizontal.",
    descriptionEs:
      "Obra maestra satírica en cuatro rollos de los períodos Heian y Kamakura protagonizada por conejos, ranas y monos antropomorfos. Explora los cuatro rollos en desplazamiento horizontal.",
    descriptionKo: "헤이안~가마쿠라 시대에 그려진 전 4권의 풍자 그림 두루마리입니다. 의인화된 토끼와 개구리, 원숭이가 생동감 넘치게 노니는 명장면을 가로 스크롤로 감상할 수 있습니다.",
    titleKo: "조수인물희화",
    keywords: ["鳥獣戯画", "鳥獣人物戯画", "高山寺"],
    typeen: [],
    scrollIds: [],
    linkedBoardId: "",
    showInNav: true,
    navOrder: 10,
  },
  {
    slug: "kusouzu",
    path: "/hub/kusouzu",
    isBuiltin: true,
    titleJa: "九相図",
    titleEn: "Kusōzu (Nine Stages of Decay)",
    titleZh: "九相图",
    titleFr: "Kusōzu (les neuf stades de la décomposition)",
    titleEs: "Kusōzu (las nueve etapas de la descomposición)",
    descriptionJa:
      "生前の姿から九つの死体の変相まで、全十場面を通して無常観を伝える仏教絵画。時代や作者の異なる諸本を比較しながら横スクロールで鑑賞できます。",
    descriptionEn:
      "Buddhist art depicting nine stages of bodily decomposition alongside the living form to convey impermanence. Compare historical versions side by side in horizontal scroll.",
    descriptionZh:
      "从生者姿态到九种尸相变貌，以十幅画面传达无常观的佛教绘画。横向滚动比较各时代、各作者的传本。",
    descriptionFr:
      "Art bouddhiste montrant neuf stades de décomposition du corps aux côtés du vivant, pour évoquer l’impermanence. Comparez les versions historiques en défilement horizontal.",
    descriptionEs:
      "Arte budista que representa nueve etapas de descomposición corporal junto a la figura en vida para transmitir la impermanencia. Compara versiones históricas en desplazamiento horizontal.",
    descriptionKo: "생전의 아름다운 모습부터 사후 육신이 변화해 가는 아홉 단계까지 총 열 장면을 통해 무상관(無常観)을 전하는 불교 회화입니다. 시대와 화가가 다른 여러 판본을 가로 스크롤로 비교 감상할 수 있습니다.",
    titleKo: "구상도 (九相図)",
    keywords: ["九相図", "九相詩", "小野小町"],
    typeen: [],
    scrollIds: [],
    linkedBoardId: "",
    showInNav: true,
    navOrder: 20,
  },
  {
    slug: "hyakki",
    path: "/hub/hyakki",
    isBuiltin: true,
    titleJa: "百鬼夜行と付喪神",
    titleEn: "Hyakki Yagyō & Tsukumogami",
    titleZh: "百鬼夜行与付丧神",
    titleFr: "Hyakki Yagyō et Tsukumogami",
    titleEs: "Hyakki Yagyō y Tsukumogami",
    descriptionJa:
      "夜の行列に異形が連なる百鬼夜行絵巻と、古道具が妖怪となる付喪神絵巻。伝本ごとの多彩な妖怪や図像を横スクロールで鑑賞できます。",
    descriptionEn:
      "Picture scrolls depicting the Night Parade of One Hundred Demons and discarded household tools turned spirits. Compare classic versions side by side in horizontal scroll.",
    descriptionZh:
      "夜行列队中异形的百鬼夜行绘卷，以及古道具化为妖怪的付丧神绘卷。横向滚动比较各传本中的妖怪图像。",
    descriptionFr:
      "Rouleaux du défilé nocturne des cent démons et des esprits des objets usagés. Comparez les versions classiques en défilement horizontal.",
    descriptionEs:
      "Rollos ilustrados que retratan el Desfile Nocturno de los Cien Demonios y los utensilios domésticos cobrados vida como espíritus. Compara versiones clásicas en desplazamiento horizontal.",
    descriptionKo: "한밤중에 행진하는 요괴들의 무리(백귀야행)와 오래된 생활 도구가 정령이 되어 소동을 벌이는 츠쿠모가미를 그린 그림 두루마리입니다. 주요 판본들을 가로 스크롤로 비교해 보세요.",
    titleKo: "백귀야행과 츠쿠모가미",
    keywords: ["百鬼夜行", "付喪神", "妖怪", "鬼"],
    typeen: [],
    scrollIds: [],
    linkedBoardId: "",
    showInNav: true,
    navOrder: 30,
  },
  {
    slug: "rakuchu-rakugai",
    path: "/hub/rakuchu-rakugai",
    isBuiltin: true,
    titleJa: "洛中洛外図屏風",
    titleEn: "Rakuchū-rakugai-zu Folding Screens",
    titleZh: "洛中洛外图屏风",
    titleFr: "Paravents Rakuchū-rakugai-zu",
    titleEs: "Biombos Rakuchū-rakugai-zu",
    descriptionJa:
      "戦国から江戸の京都の街並み、祭礼、人々の暮らしを俯瞰で描いた洛中洛外図屏風。名品3伝本の構図や名所を比較しながら横スクロールで鑑賞できます。",
    descriptionEn:
      "Panoramic folding screens capturing Kyoto's cityscape, seasonal festivals, and vibrantdaily life from the Sengoku to Edo periods. Compare three masterpieces in horizontal scroll.",
    descriptionZh:
      "俯瞰战国至江户的京都街景、祭礼与市井生活。横向滚动比较三幅名品传本的构图与名胜。",
    descriptionFr:
      "Paravents panoramiques : Kyoto, fêtes et vie quotidienne du Sengoku à l’époque d’Edo. Comparez trois chefs-d’œuvre en défilement horizontal.",
    descriptionEs:
      "Biombos panorámicos que capturan el paisaje urbano de Kioto, sus festivales estacionales y la vida cotidiana desde el período Sengoku hasta Edo. Compara tres obras maestras en desplazamiento horizontal.",
    descriptionKo: "센고쿠 시대부터 에도 시대에 걸쳐 교토의 시가지와 사계절 축제, 활기찬 서민의 일상을 파노라마로 담아낸 대형 병풍화입니다. 3대 명작을 가로 스크롤로 비교 감상할 수 있습니다.",
    titleKo: "낙중낙외도 병풍",
    keywords: ["洛中洛外図", "洛中洛外", "京都", "祇園祭"],
    typeen: [],
    scrollIds: [],
    linkedBoardId: "",
    showInNav: true,
    navOrder: 40,
  },
  {
    slug: "genji-world",
    path: "/hub/genji-world",
    isBuiltin: false,
    titleJa: "源氏物語の世界",
    titleEn: "World of The Tale of Genji",
    titleZh: "源氏物语的世界",
    titleFr: "L’univers du Dit du Genji",
    titleEs: "El mundo de La historia de Genji",
    descriptionJa:
      "平安宮廷の雅と人間模様を描いた『源氏物語』関連の絵巻群。現存する国宝絵巻や各帖の場面を横スクロールで鑑賞できます。",
    descriptionEn:
      "Illustrated picture scrolls capturing the courtly elegance and human drama of The Taleof Genji. Explore surviving masterpieces and individual chapters in horizontal scroll.",
    descriptionZh:
      "描绘平安宫廷雅趣与人情纠葛的《源氏物语》相关绘卷群。横向滚动欣赏现存国宝绘卷与各帖场面。",
    descriptionFr:
      "Rouleaux illustrés liés au Dit du Genji : élégance de la cour Heian et passions humaines. Explorez les chefs-d’œuvre conservés en défilement horizontal.",
    descriptionEs:
      "Rollos ilustrados que retratan la elegancia cortesana y los dramas humanos de La historia de Genji. Explora las obras maestras conservadas y cada capítulo en desplazamiento horizontal.",
    descriptionKo: "《겐지모노가타리》의 우아한 궁중 미학과 인간 드라마를 담아낸 그림 두루마리 컬렉션입니다. 현존하는 국보 명작과 각 첩의 장면을 가로 스크롤로 탐색해 보세요.",
    titleKo: "겐지모노가타리의 세계",
    keywords: ["源氏物語"],
    typeen: [],
    scrollIds: [],
    linkedBoardId: "",
    showInNav: true,
    navOrder: 70,
  },
];

export default HUB_PAGES;