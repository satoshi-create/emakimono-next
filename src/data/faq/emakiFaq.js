const LOCALES = ["ja", "en", "zh-Hans", "fr", "es", "ko"];

const meta = {
  ja: {
    pagetitle: "絵巻物ガイド｜絵巻物ビューアー",
    pageDesc:
      "絵巻物とは何か、有名な代表作、右から左へ読み進める鑑賞方法、四大絵巻物や詞書の読み方、屏風との違いまで。テーマ別特集ハブと横スクロールビューアーへつなぐ総合ガイドです。",
    breadcrumb: "絵巻物ガイド",
    heroTitle: "絵巻物ガイド",
    heroLead:
      "絵巻物の基礎、有名作品、テーマ別ハブ、関連コンテンツとよくある質問を一ページにまとめました。",
    tocLabel: "クイック目次",
    tocToggleLabel: "目次（タップで開閉）",
    tocOpenLabel: "目次を開く",
    guideHeading: "絵巻物の基礎知識・有名作品・鑑賞方法",
    hubsHeading: "テーマ・作品群から探す",
    relatedHeading: "もっと深く知る（関連コンテンツ）",
    hubsCtaLabel: "すべての特集ハブを見る",
    hubsCtaHref: "/hub",
    faqHeading: "よくある質問（FAQ）",
    ctaLabel: "全作品を鑑賞数順・時代別で見る",
    ctaHref: "/type/emaki?sort=views",
  },
  en: {
    pagetitle: "Emakimono guide | Emakimono Viewer",
    pageDesc:
      "What emakimono are, famous works, how to view them in scroll order, kotobagaki captions, and how they differ from byōbu — with links to theme hubs and the horizontal viewer.",
    breadcrumb: "Emaki guide & FAQ",
    heroTitle: "Emakimono guide",
    heroLead:
      "Basics of handscrolls, famous masterpieces, viewing from the emaki direction, and themed hubs — a concise starting point for first-time visitors.",
    tocLabel: "On this page",
    tocToggleLabel: "Contents (tap to expand)",
    tocOpenLabel: "Open table of contents",
    guideHeading: "Basics, famous works & how to view",
    hubsHeading: "Explore by theme",
    relatedHeading: "Go deeper (related content)",
    hubsCtaLabel: "View all theme hubs",
    hubsCtaHref: "/hub",
    faqHeading: "Frequently asked questions (FAQ)",
    ctaLabel: "Browse all works by views or era",
    ctaHref: "/type/emaki?sort=views",
  },
  "zh-Hans": {
    pagetitle: "绘卷物指南｜绘卷物浏览器",
    pageDesc:
      "什么是绘卷物、名作有哪些、如何按卷轴展开顺序鉴赏、四大绘卷与词书（题记）的阅读方法，以及绘卷与屏风的区别——并链接至主题特集与横向滚动浏览器。",
    breadcrumb: "绘卷物指南",
    heroTitle: "绘卷物指南",
    heroLead:
      "汇辑绘卷物基础知识、名作、按主题浏览的特集，以及常见问题，一页入门。",
    tocLabel: "本页目录",
    tocToggleLabel: "目录（点击展开/收起）",
    tocOpenLabel: "打开目录",
    guideHeading: "绘卷物基础知识、名作与鉴赏方法",
    hubsHeading: "按主题与作品群探索",
    relatedHeading: "深入了解（相关内容）",
    hubsCtaLabel: "查看全部特集",
    hubsCtaHref: "/hub",
    faqHeading: "常见问题（FAQ）",
    ctaLabel: "按浏览量与时代查看全部作品",
    ctaHref: "/type/emaki?sort=views",
  },
  fr: {
    pagetitle: "Guide des emakimono | Emakimono Viewer",
    pageDesc:
      "Qu’est-ce qu’un emakimono, les œuvres célèbres, l’ordre de déroulement, les kotobagaki (légendes) et la différence avec les byōbu — avec des liens vers les pages thématiques et le lecteur horizontal.",
    breadcrumb: "Guide des emakimono",
    heroTitle: "Guide des emakimono",
    heroLead:
      "Les fondamentaux des rouleaux peints, les chefs-d’œuvre, le sens du défilement et les pages thématiques — une porte d’entrée concise pour les nouveaux visiteurs.",
    tocLabel: "Sur cette page",
    tocToggleLabel: "Sommaire (appuyer pour ouvrir)",
    tocOpenLabel: "Ouvrir le sommaire",
    guideHeading: "Bases, œuvres célèbres et manière de regarder",
    hubsHeading: "Explorer par thème",
    relatedHeading: "Aller plus loin (contenus connexes)",
    hubsCtaLabel: "Voir toutes les pages thématiques",
    hubsCtaHref: "/hub",
    faqHeading: "Questions fréquentes (FAQ)",
    ctaLabel: "Parcourir toutes les œuvres par vues ou par époque",
    ctaHref: "/type/emaki?sort=views",
  },

  es: {
    pagetitle: "Guía de emakimono | Visor de Emakimono",
    pageDesc:
      "Qué son los emakimono, obras célebres, cómo verlos en el sentido del rollo, las inscripciones kotobagaki y en qué se diferencian de los biombos byōbu, con enlaces a ejes temáticos y al visor horizontal.",
    breadcrumb: "Guía de emaki y preguntas frecuentes",
    heroTitle: "Guía de emakimono",
    heroLead:
      "Fundamentos de los rollos ilustrados, obras maestras, lectura en el sentido del emaki y ejes temáticos: un punto de partida claro para quienes nos visitan por primera vez.",
    tocLabel: "En esta página",
    tocToggleLabel: "Contenido (toca para desplegar)",
    tocOpenLabel: "Abrir índice",
    guideHeading: "Fundamentos, obras célebres y cómo verlos",
    hubsHeading: "Explorar por tema",
    relatedHeading: "Profundizar (contenido relacionado)",
    hubsCtaLabel: "Ver todos los ejes temáticos",
    hubsCtaHref: "/hub",
    faqHeading: "Preguntas frecuentes (FAQ)",
    ctaLabel: "Explorar todas las obras por visitas o época",
    ctaHref: "/type/emaki?sort=views",
  },

  ko: {
    pagetitle: "Emakimono guide | Emakimono Viewer",
    pageDesc:
      "What emakimono are, famous works, how to view them in scroll order, kotobagaki captions, and how they differ from byōbu — with links to theme hubs and the horizontal viewer.",
    breadcrumb: "Emaki guide & FAQ",
    heroTitle: "Emakimono guide",
    heroLead:
      "Basics of handscrolls, famous masterpieces, viewing from the emaki direction, and themed hubs — a concise starting point for first-time visitors.",
    tocLabel: "On this page",
    tocToggleLabel: "Contents (tap to expand)",
    tocOpenLabel: "Open table of contents",
    guideHeading: "Basics, famous works & how to view",
    hubsHeading: "Explore by theme",
    relatedHeading: "Go deeper (related content)",
    hubsCtaLabel: "View all theme hubs",
    hubsCtaHref: "/hub",
    faqHeading: "Frequently asked questions (FAQ)",
    ctaLabel: "Browse all works by views or era",
    ctaHref: "/type/emaki?sort=views",
  },

  ko: {
    "pagetitle": "에마키모노 가이드 | 에마키모노 뷰어",
    "pageDesc": "그림 두루마리(에마키)의 개념, 대표 명작, 감상 방향, 사서(코토바가키)와 병풍화의 차이점, 테마별 허브와 가로 스크롤 뷰어 이용법을 안내합니다.",
    "breadcrumb": "에마키 가이드 & FAQ",
    "heroTitle": "에마키모노 가이드",
    "heroLead": "그림 두루마리의 기초 지식, 대표 명작, 본연의 감상 방향과 테마별 허브까지 처음 방문하시는 분들을 위한 핵심 입문 가이드입니다.",
    "tocLabel": "페이지 목차",
    "tocToggleLabel": "목차 (탭하여 펼치기)",
    "tocOpenLabel": "목차 열기",
    "guideHeading": "기초 지식·대표 작품·감상 방법",
    "hubsHeading": "테마별로 둘러보기",
    "relatedHeading": "더 깊이 알아보기 (관련 콘텐츠)",
    "hubsCtaLabel": "전체 테마 허브 보기",
    "hubsCtaHref": "/hub",
    "faqHeading": "자주 묻는 질문 (FAQ)",
    "ctaLabel": "인기순·시대순으로 전체 작품 보기",
    "ctaHref": "/type/emaki?sort=views"
  },
};

const guideSections = {
  ja: [
    {
      id: "basics",
      title: "絵巻物とは？— 仕組みと鑑賞の基本",
      icon: "scroll",
      paragraphs: [
        "絵巻物は、横長の紙や絹に絵と物語をつなぎ、巻物を少しずつ広げながら鑑賞する日本の伝統的な絵画形式です。右から左へと画面を送りながら、時間の流れや場面の移り変わりを映画のように追えるのが魅力です。",
        "文章で物語を伝える『詞書（ことばがき）』と絵画が交互に現れる作品も多く、『絵師草紙』のように場面ごとに詞書と絵が交互に添えられた名作もあります。絵と文字の両方から物語の世界を味わえます。",
      ],
      targetSlugs: ["絵師草紙"],
    },
    {
      id: "famous",
      title: "有名な絵巻物・日本四大絵巻物と名品",
      icon: "crown",
      paragraphs: [
        "日本の絵巻物を代表する名作として、『源氏物語絵巻』『信貴山縁起絵巻』『伴大納言絵詞』『鳥獣人物戯画』の4作品は『日本四大絵巻物』と呼ばれています。動物たちのユーモラスな姿を描いた戯画から、宮廷の恋物語、仏教の無常観を伝える絵画まで多彩なジャンルがあり、気になる作品を選んで横スクロールで全場面をじっくり鑑賞できます。",
      ],
      targetSlugs: ["鳥獣人物戯画 甲巻"],
    },
    {
      id: "formats",
      title: "絵巻と屏風・その他絵画形式の違い",
      icon: "compare",
      paragraphs: [
        "絵巻物と屏風はどちらも日本を代表する絵画形式ですが、楽しみ方が大きく異なります。手元で少しずつ巻き広げながら時間の経過を追う『絵巻物』に対し、『屏風』は折りたたみの大画面を空間に立てて、京都の街並みや四季の風景などを一望して味わう形式です。",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "日本以外の絵巻物・横長絵画",
      icon: "scroll",
      paragraphs: [
        "物語や都市の風景を横長の画面に連ねて表現する手法は、日本以外の地域にも見られます。中世ヨーロッパでノルマン・コンクエストの物語を長さ約70メートルの布に刺繍した『バイユーのタペストリー』や、北宋の都・開封の賑わいを精密に描いた中国の画巻『清明上河図（せいめいじょうこうず）』なども、横スクロールで場面を追う楽しさを味わえる名品です。",
      ],
      targetSlugs: ["バイユーのタペストリー", "清明上河図"],
    },
  ],
  en: [
    {
      id: "basics",
      title: "What is emakimono? — Unrolling, scroll direction & kotobagaki",
      icon: "scroll",
      paragraphs: [
        "Emakimono are Japanese handscroll paintings: story and image unfold along a long horizontal sheet of paper or silk that you unroll bit by bit. Moving the scene from right to left lets you follow time and setting almost like a film.",
        "Many scrolls alternate kotobagaki (caption text) with pictures — as in the Eshi no Soshi (絵師草紙), where scenes of painters' lives unfold through alternating text and image — so you can enter the narrative through both words and image.",
      ],
      targetSlugs: ["eshi-no-soshi_tohaku"],
    },
    {
      id: "famous",
      title: "Famous emaki — the four great scrolls and highlights",
      icon: "crown",
      paragraphs: [
        "Four landmarks — the Genji emaki, Shigisan Engi emaki, Ban Dainagon emaki, and Chōjū-jinbutsu-giga — are often called the “four great emaki” of Japan. From humorous animal scrolls to court romance and Buddhist reflections on impermanence, you can pick a work that interests you and follow every scene in our horizontal viewer.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko"],
    },
    {
      id: "formats",
      title: "Emaki vs byōbu and other formats",
      icon: "compare",
      paragraphs: [
        "Emaki and byōbu (folding screens) are both defining forms of Japanese painting, but you enjoy them differently. Emaki unfold in your hands as time advances; byōbu stand in a room as a broad panorama — Kyoto streetscapes, seasons, and festivals seen at a glance.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "Narrative Scrolls & Panoramas Beyond Japan",
      icon: "scroll",
      paragraphs: [
        "Laying out stories and cityscapes along a long horizontal surface is not unique to Japan. Medieval Europe's Bayeux Tapestry (~70 meters of embroidery on the Norman Conquest) and Zhang Zeduan's Qingming Scroll (Along the River During the Qingming Festival), with its meticulous view of Kaifeng in the Northern Song, are masterpieces you can enjoy by scrolling through scene after scene.",
      ],
      targetSlugs: ["bayeux_tapestry", "along_the_river_during_the_qingming_festival"],
    },
  ],
  "zh-Hans": [
    {
      id: "basics",
      title: "什么是绘卷物？— 结构与鉴赏基础",
      icon: "scroll",
      paragraphs: [
        "绘卷物是在横向的长纸或绢上连续绘出图画与故事、边卷边展的日文传统绘画形式。从右向左推进画面，如同看电影般追随时间流转与场景更替，是其魅力所在。",
        "许多作品在文字（词书／题记）与图画之间交替展开；《绘师草纸》便是名例——画家生活的场景以词书与画交替呈现，读者可同时从文字与图像进入故事世界。",
      ],
      targetSlugs: ["eshi-no-soshi_tohaku"],
    },
    {
      id: "famous",
      title: "著名绘卷物与日本四大绘卷",
      icon: "crown",
      paragraphs: [
        "《源氏物语绘卷》《信贵山缘起绘卷》《伴大纳言绘词》《鸟兽人物戏画》四部作品常被称为日本「四大绘卷」。从诙谐的动物戏画到宫廷恋物语、传达佛教无常观的绘画，体裁丰富；可选感兴趣的作品，在本站的横向滚动浏览器中逐场追看。",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko"],
    },
    {
      id: "formats",
      title: "绘卷与屏风等其他绘画形式的区别",
      icon: "compare",
      paragraphs: [
        "绘卷与屏风都是日本代表性绘画形式，但欣赏方式截然不同：绘卷在手中逐步展开以追随时间；屏风则以折屏立于空间，一览京都街景、四季风物等全景。",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "日本以外的绘卷与长卷绘画",
      icon: "scroll",
      paragraphs: [
        "将故事与城市风光沿长幅横向串联的手法，不限于日本。中世纪欧洲以约70米刺绣讲述诺曼征服的《贝叶挂毯》，以及北宋张择端描绘开封繁华的《清明上河图》，都是可通过横向滚动逐景欣赏的名作。",
      ],
      targetSlugs: ["bayeux_tapestry", "along_the_river_during_the_qingming_festival"],
    },
  ],
  fr: [
    {
      id: "basics",
      title: "Qu’est-ce qu’un emakimono ? — Déroulement, sens de lecture et kotobagaki",
      icon: "scroll",
      paragraphs: [
        "Les emakimono sont des rouleaux peints japonais : récit et image se déploient sur une longue bande de papier ou de soie que l’on déroule peu à peu. Faire avancer la scène de droite à gauche permet de suivre le temps et le lieu presque comme un film.",
        "De nombreux rouleaux alternent kotobagaki (textes explicatifs) et images — comme l’Eshi no Sōshi (絵師草紙), où la vie des peintres se déroule par alternance de texte et de peinture — si bien que l’on entre dans le récit par les mots comme par l’image.",
      ],
      targetSlugs: ["eshi-no-soshi_tohaku"],
    },
    {
      id: "famous",
      title: "Emaki célèbres — les quatre grands rouleaux et quelques chefs-d’œuvre",
      icon: "crown",
      paragraphs: [
        "Quatre sommets — l’emaki du Genji, l’emaki de Shigisan, l’emaki du Ban Dainagon et les Chōjū-jinbutsu-giga — sont souvent appelés les « quatre grands emaki » du Japon. Des scènes d’animaux espiègles aux romans de cour et aux réflexions bouddhistes sur l’impermanence, vous pouvez choisir une œuvre et suivre chaque scène dans notre lecteur horizontal.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko"],
    },
    {
      id: "formats",
      title: "Emaki et byōbu : d’autres formes de la peinture japonaise",
      icon: "compare",
      paragraphs: [
        "Emaki et byōbu (paravents) comptent parmi les formes majeures de la peinture japonaise, mais on les apprécie différemment. L’emaki se déroule entre les mains au fil du temps ; le byōbu se dresse dans l’espace comme un vaste panorama — rues de Kyoto, saisons et fêtes vues d’un seul regard.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "Rouleaux narratifs et panoramas au-delà du Japon",
      icon: "scroll",
      paragraphs: [
        "Aligner récits et paysages urbains sur une longue surface horizontale n’est pas propre au Japon. La tapisserie de Bayeux (environ 70 mètres de broderie sur la conquête normande) ou le Qingming shanghe tu de Zhang Zeduan, avec sa vue minutieuse de Kaifeng aux Song du Nord, sont des chefs-d’œuvre que l’on peut savourer scène après scène en défilement horizontal.",
      ],
      targetSlugs: ["bayeux_tapestry", "along_the_river_during_the_qingming_festival"],
    },
  ],

  es: [
    {
      id: "basics",
      title: "¿Qué es un emakimono? — Desenrollado, sentido de lectura y kotobagaki",
      icon: "scroll",
      paragraphs: [
        "Los emakimono son rollos pictóricos japoneses: relato e imagen se despliegan a lo largo de una extensa franja horizontal de papel o seda que se va desenrollando poco a poco. Avanzar la escena de derecha a izquierda permite seguir el paso del tiempo y el cambio de escenario casi como en una película.",
        "Muchos rollos alternan kotobagaki (textos narrativos o caligráficos) con ilustraciones —como ocurre en el Eshi no Sōshi (絵師草紙), donde la vida de un pintor se desarrolla alternando texto y pintura—, permitiendo adentrarse en la historia tanto a través de las palabras como de la imagen.",
      ],
      targetSlugs: ["eshi-no-soshi_tohaku"],
    },
    {
      id: "famous",
      title: "Emaki célebres — los cuatro grandes rollos y obras destacadas",
      icon: "crown",
      paragraphs: [
        "Cuatro hitos —el Genji Monogatari Emaki, el Shigisan Engi Emaki, el Ban Dainagon Ekotoba y el Chōjū-jinbutsu-giga— suelen denominarse los «cuatro grandes emaki» de Japón. Desde rollos humorísticos de animales hasta romances cortesanos y reflexiones budistas sobre la impermanencia, puedes elegir una obra de tu interés y recorrer cada escena en nuestro visor horizontal.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko"],
    },
    {
      id: "formats",
      title: "Emaki frente a byōbu y otros formatos pictóricos",
      icon: "compare",
      paragraphs: [
        "Tanto el emaki como el byōbu (biombo plegable) son formas fundamentales de la pintura japonesa, pero se disfrutan de manera distinta. El emaki se desenrolla entre las manos a medida que avanza el tiempo; el byōbu se alza en la estancia como un amplio panorama donde las calles de Kioto, las estaciones y los festivales se contemplan de un solo vistazo.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "Rollos narrativos y panoramas fuera de Japón",
      icon: "scroll",
      paragraphs: [
        "Disponer relatos y paisajes urbanos sobre una larga superficie horizontal no es exclusivo de Japón. El Tapiz de Bayeux de la Europa medieval (unos 70 metros de bordado sobre la conquista normanda) y el Rollo Qingming de Zhang Zeduan (El festival Qingming junto al río), con su minuciosa vista de Kaifeng en la dinastía Song del Norte, son obras maestras que pueden disfrutarse desplazándose escena tras escena.",
      ],
      targetSlugs: ["bayeux_tapestry", "along_the_river_during_the_qingming_festival"],
    },
  ],

  ko: [
    {
      id: "basics",
      title: "What is emakimono? — Unrolling, scroll direction & kotobagaki",
      icon: "scroll",
      paragraphs: [
        "Emakimono are Japanese handscroll paintings: story and image unfold along a long horizontal sheet of paper or silk that you unroll bit by bit. Moving the scene from right to left lets you follow time and setting almost like a film.",
        "Many scrolls alternate kotobagaki (caption text) with pictures — as in the Eshi no Soshi (絵師草紙), where scenes of painters' lives unfold through alternating text and image — so you can enter the narrative through both words and image.",
      ],
      targetSlugs: ["eshi-no-soshi_tohaku"],
    },
    {
      id: "famous",
      title: "Famous emaki — the four great scrolls and highlights",
      icon: "crown",
      paragraphs: [
        "Four landmarks — the Genji emaki, Shigisan Engi emaki, Ban Dainagon emaki, and Chōjū-jinbutsu-giga — are often called the “four great emaki” of Japan. From humorous animal scrolls to court romance and Buddhist reflections on impermanence, you can pick a work that interests you and follow every scene in our horizontal viewer.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko"],
    },
    {
      id: "formats",
      title: "Emaki vs byōbu and other formats",
      icon: "compare",
      paragraphs: [
        "Emaki and byōbu (folding screens) are both defining forms of Japanese painting, but you enjoy them differently. Emaki unfold in your hands as time advances; byōbu stand in a room as a broad panorama — Kyoto streetscapes, seasons, and festivals seen at a glance.",
      ],
      targetSlugs: ["choju_jinbutsu_giga_ko", "rakuchu_rakugai_funaki"],
    },
    {
      id: "overseas-scrolls",
      title: "Narrative Scrolls & Panoramas Beyond Japan",
      icon: "scroll",
      paragraphs: [
        "Laying out stories and cityscapes along a long horizontal surface is not unique to Japan. Medieval Europe's Bayeux Tapestry (~70 meters of embroidery on the Norman Conquest) and Zhang Zeduan's Qingming Scroll (Along the River During the Qingming Festival), with its meticulous view of Kaifeng in the Northern Song, are masterpieces you can enjoy by scrolling through scene after scene.",
      ],
      targetSlugs: ["bayeux_tapestry", "along_the_river_during_the_qingming_festival"],
    },
  ],

  ko: [
    {
      "id": "basics",
      "title": "에마키모노(그림 두루마리)란? — 펼치는 감상 방향과 사서(詞書)",
      "icon": "scroll",
      "paragraphs": [
        "에마키모노는 긴 종이나 비단 두루마리 위에 이야기와 그림을 연속으로 펼쳐 그린 일본의 전통 회화입니다. 오른쪽에서 왼쪽으로 조금씩 펼쳐가며 장면을 따라가면 마치 영화를 보듯 시간의 흐름과 공간을 체험할 수 있습니다.",
        "많은 두루마리는 본문 글인 사서(코토바가키)와 회화가 번갈아 전개됩니다. 예를 들어 《화사의 초지(絵師草紙)》에서는 궁정 화가의 일상이 글과 그림의 교차로 펼쳐져, 서사와 시각 예술을 함께 음미할 수 있습니다."
      ],
      "targetSlugs": [
        "eshi-no-soshi_tohaku"
      ]
    },
    {
      "id": "famous",
      "title": "대표적인 에마키 — 일본 4대 에마키와 주요 명작",
      "icon": "crown",
      "paragraphs": [
        "《겐지모노가타리 에마키》, 《시기산 연기 에마키》, 《반다이나곤 에마키》, 《조수인물희화》는 일본의 ‘4대 에마키’로 불립니다. 유쾌한 동물 풍자화부터 궁중 연애 문학, 불교의 무상관을 그린 구상도까지 관심 있는 작품을 골라 가로 스크롤 뷰어로 모든 장면을 감상해 보세요."
      ],
      "targetSlugs": [
        "choju_jinbutsu_giga_ko"
      ]
    },
    {
      "id": "formats",
      "title": "에마키와 병풍화(뵤부)의 차이점",
      "icon": "compare",
      "paragraphs": [
        "에마키와 병풍화(뵤부)는 모두 일본 회화를 대표하는 형식이지만 감상 방식이 다릅니다. 에마키는 손으로 펼쳐가며 시간의 흐름을 따라가는 예술인 반면, 병풍화는 공간에 세워 교토의 시가지와 사계절 풍물, 축제를 한눈에 파노라마로 조망하는 예술입니다."
      ],
      "targetSlugs": [
        "choju_jinbutsu_giga_ko",
        "rakuchu_rakugai_funaki"
      ]
    },
    {
      "id": "overseas-scrolls",
      "title": "일본 밖의 서사 두루마리와 파노라마 회화",
      "icon": "scroll",
      "paragraphs": [
        "긴 가로 화면에 역사와 도시의 일상을 담아내는 표현은 일본만의 고유한 형식이 아닙니다. 노르만인의 잉글랜드 정복을 약 70m 자수로 기록한 중세 유럽의 《바이외 태피스트리》와 북송 수도 변경(카이펑)의 활기찬 일상을 정밀하게 그린 장택단의 《청명상하도》 역시 가로 스크롤로 한 장면씩 감상할 수 있습니다."
      ],
      "targetSlugs": [
        "bayeux_tapestry",
        "along_the_river_during_the_qingming_festival"
      ]
    }
  ],
};

const linkedHubs = {
  ja: [
    {
      id: "chouju",
      title: "鳥獣人物戯画",
      href: "/hub/chouju-giga",
      volumeNote: "全4巻・4作品収録",
      description:
        "擬人化されたウサギやカエル、サルが躍動する戯画絵巻の代表作",
    },
    {
      id: "genji",
      title: "源氏物語の世界",
      href: "/hub/genji-world",
      volumeNote: "源氏絵巻・絵詞を横断",
      description:
        "平安宮廷の雅と人間模様を描いた国宝絵巻群",
    },
    {
      id: "kusouzu",
      title: "九相図",
      href: "/hub/kusouzu",
      volumeNote: "全4巻・4作品収録",
      description:
        "生前の姿から九つの変相まで無常観を伝える仏教絵画",
    },
    {
      id: "hyakki",
      title: "百鬼夜行と付喪神",
      href: "/hub/hyakki",
      volumeNote: "全5巻・5作品収録",
      description:
        "夜の行列に異形が連なる妖怪絵巻・付喪神絵巻群",
    },
    {
      id: "rakuchu",
      title: "洛中洛外図屏風",
      href: "/hub/rakuchu-rakugai",
      volumeNote: "全4巻・4作品収録",
      description:
        "戦国〜江戸の京都の街並みと祭礼を俯瞰で描いた名品群",
    },
  ],
  en: [
    {
      id: "chouju",
      title: "Chōjū-jinbutsu-giga",
      href: "/hub/chouju-giga",
      volumeNote: "4 scrolls · 4 works",
      description:
        "Anthropomorphic rabbits, frogs, and monkeys in Japan's iconic humorous emaki",
    },
    {
      id: "genji",
      title: "The world of Genji",
      href: "/hub/genji-world",
      volumeNote: "Genji emaki cluster",
      description:
        "National-treasure scrolls of Heian court life and human drama",
    },
    {
      id: "kusouzu",
      title: "Kusōzu",
      href: "/hub/kusouzu",
      volumeNote: "4 scrolls · 4 works",
      description:
        "Buddhist paintings from living form through nine stages of decay",
    },
    {
      id: "hyakki",
      title: "Hyakki Yagyō & tsukumogami",
      href: "/hub/hyakki",
      volumeNote: "5 scrolls · 5 works",
      description:
        "Night parades of demons and tsukumogami scroll clusters",
    },
    {
      id: "rakuchu",
      title: "Rakuchū-Rakugai screens",
      href: "/hub/rakuchu-rakugai",
      volumeNote: "4 works · 4 entries",
      description:
        "Panoramic Kyoto streets and festivals from Sengoku through Edo",
    },
  ],
  "zh-Hans": [
    {
      id: "chouju",
      title: "鸟兽人物戏画",
      href: "/hub/chouju-giga",
      volumeNote: "全4卷·收录4部作品",
      description:
        "拟人化的兔、蛙、猴跃动其中的幽默戏画绘卷代表作",
    },
    {
      id: "genji",
      title: "源氏物语的世界",
      href: "/hub/genji-world",
      volumeNote: "横跨源氏绘卷与绘词",
      description:
        "描绘平安宫廷雅致与人情纠葛的国宝绘卷群",
    },
    {
      id: "kusouzu",
      title: "九相图",
      href: "/hub/kusouzu",
      volumeNote: "全4卷·收录4部作品",
      description:
        "从活体到九相变化、传达无常观的佛教绘画",
    },
    {
      id: "hyakki",
      title: "百鬼夜行与付丧神",
      href: "/hub/hyakki",
      volumeNote: "全5卷·收录5部作品",
      description:
        "夜行列中奇异形态连成的妖怪绘卷与付丧神绘卷群",
    },
    {
      id: "rakuchu",
      title: "洛中洛外图屏风",
      href: "/hub/rakuchu-rakugai",
      volumeNote: "全4卷·收录4部作品",
      description:
        "俯瞰战国至江户京都街景与祭礼的名作群",
    },
  ],
  fr: [
    {
      id: "chouju",
      title: "Chōjū-jinbutsu-giga",
      href: "/hub/chouju-giga",
      volumeNote: "4 rouleaux · 4 œuvres",
      description:
        "Lapins, grenouilles et singes anthropomorphes dans l’emaki humoristique emblématique du Japon",
    },
    {
      id: "genji",
      title: "L’univers du Genji",
      href: "/hub/genji-world",
      volumeNote: "Ensemble des emaki du Genji",
      description:
        "Rouleaux classés trésors nationaux : la cour de Heian, l’élégance et les passions humaines",
    },
    {
      id: "kusouzu",
      title: "Kusōzu",
      href: "/hub/kusouzu",
      volumeNote: "4 rouleaux · 4 œuvres",
      description:
        "Peintures bouddhistes : du corps vivant aux neuf stades de décomposition",
    },
    {
      id: "hyakki",
      title: "Hyakki yagyō et tsukumogami",
      href: "/hub/hyakki",
      volumeNote: "5 rouleaux · 5 œuvres",
      description:
        "Cortèges nocturnes de démons et rouleaux de tsukumogami",
    },
    {
      id: "rakuchu",
      title: "Paravents Rakuchū-Rakugai",
      href: "/hub/rakuchu-rakugai",
      volumeNote: "4 œuvres · 4 entrées",
      description:
        "Panoramas des rues et des fêtes de Kyoto, de l’époque Sengoku à l’Edo",
    },
  ],
};

const relatedContent = {
  ja: [
    {
      id: "manga",
      title: "マンガのルーツ",
      href: "/manga-roots",
      description:
        "絵巻の連続場面と現代マンガの読み方のつながりをたどる特集",
    },
    {
      id: "timeline",
      title: "年表",
      href: "/timeline",
      description: "平安から近世まで、絵巻の代表年代と出来事の流れ",
    },
    {
      id: "guide",
      title: "使い方ガイド",
      href: "/guide",
      description: "横スクロールビューアーの操作と鑑賞のコツ",
    },
  ],
  en: [
    {
      id: "manga",
      title: "Roots of manga",
      href: "/manga-roots",
      description:
        "How sequential emaki scenes connect to modern comics reading",
    },
    {
      id: "timeline",
      title: "Timeline",
      href: "/timeline",
      description: "Major eras and hallmark scrolls from Heian through Edo",
    },
    {
      id: "guide",
      title: "Viewer guide",
      href: "/guide",
      description: "Horizontal scroll controls and viewing tips",
    },
  ],
  "zh-Hans": [
    {
      id: "manga",
      title: "漫画的根源",
      href: "/manga-roots",
      description:
        "追溯绘卷连续场景与现代漫画阅读方式的关联",
    },
    {
      id: "timeline",
      title: "年表",
      href: "/timeline",
      description: "从平安至近世，绘卷代表年代与历史脉络",
    },
    {
      id: "guide",
      title: "使用指南",
      href: "/guide",
      description: "横向滚动浏览器的操作与鉴赏技巧",
    },
  ],
  fr: [
    {
      id: "manga",
      title: "Les racines du manga",
      href: "/manga-roots",
      description:
        "Comment les scènes successives des emaki relient la lecture des bandes dessinées modernes",
    },
    {
      id: "timeline",
      title: "Chronologie",
      href: "/timeline",
      description:
        "Grandes époques et rouleaux emblématiques, de Heian à l’Edo",
    },
    {
      id: "guide",
      title: "Guide du lecteur",
      href: "/guide",
      description:
        "Commandes du défilement horizontal et conseils de regard",
    },
  ],
};

const faqItems = {
  ja: [
    {
      id: "q1",
      question: "絵巻物は右から左と左から右、どちらの方向に読み進めますか？",
      answer:
        "日本の絵巻は軸を中心に画面を展開し、鑑賞では巻の展開に合わせて場面を追います（本ビューアーは横スクロールでその体験に近い操作です）。源氏絵巻のように詞書と絵の左右配置が作品ごとに異なる場合もあるため、各作品の画面上ガイドをあわせて確認するとよいです。",
      relatedLinks: [
        { label: "使い方ガイド", href: "/guide" },
        { label: "絵巻一覧", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question: "詞書（ことばがき）とは何ですか？絵とどう関係しますか？",
      answer:
        "詞書は絵巻に添えられた説明文・歌・序文で、場面の人物や出来事を補います。平安〜室町の絵巻では詞書と絵が交互に配置されることが多く、ビューアーでは場面とあわせて詞書訳を表示できる作品があります。絵だけを見ても、詞書があると物語の筋がはっきりします。",
      relatedLinks: [
        { label: "使い方ガイド", href: "/guide" },
        { label: "源氏物語絵巻", href: "/genjimonogatari-emaki-tokugawa" },
      ],
    },
    {
      id: "q3",
      question: "鳥獣人物戯画の甲巻・乙巻の全体（全場面）をオンラインで見られますか？",
      answer:
        "はい。本サイトでは甲巻・乙巻それぞれを1本の横スクロールとして公開しています。鳥獣人物戯画ハブから巻を選ぶか、甲巻・乙巻のURLに直接アクセスし、場面ナビやスクロールで端から端まで追えます。",
      relatedLinks: [
        { label: "甲巻", href: "/choju_jinbutsu_giga_ko" },
        { label: "乙巻", href: "/choju_jinbutsu_giga_otsu" },
        { label: "鳥獣ハブ", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "九相図とは何ですか？どこで見ることができますか？",
      answer:
        "九相図（くそうず）は、人の肉体が九つの段階で変容し、いのちの無常を示す仏教絵画です。寺社やコレクションに伝わるほか、本サイトの九相図ハブおよび個別ビューアーで横スクロール鑑賞ができます。",
      relatedLinks: [
        { label: "九相図ハブ", href: "/hub/kusouzu" },
        { label: "九相図（絵巻）", href: "/kusouzu_emaki" },
      ],
    },
  ],
  en: [
    {
      id: "q1",
      question: "Do you read emaki right-to-left or left-to-right?",
      answer:
        "Unrolled Japanese emaki progress along the length of the handscroll; our viewer mimics that by horizontal scrolling. Some Genji emaki arrangements differ between text and image — check each work's on-screen guide.",
      relatedLinks: [
        { label: "Viewer guide", href: "/guide" },
        { label: "Emaki gallery", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question: "What is kotobagaki (詞書), and how does it relate to the pictures?",
      answer:
        "Kotobagaki are prose or poem captions that explain who and what appears in each scene. In Heian–Muromachi emaki, text and image blocks often alternate; where available, our viewer shows translations beside the scene.",
      relatedLinks: [
        { label: "Viewer guide", href: "/guide" },
        { label: "Genji emaki (Tokugawa)", href: "/genjimonogatari-emaki-tokugawa" },
      ],
    },
    {
      id: "q3",
      question: "Can I view all scenes of Chōjū-jinbutsu-giga Scrolls A and B online?",
      answer:
        "Yes. Each scroll is published as one continuous horizontal work on this site. Open the Chōjū hub or go directly to Scroll A (Kō) or B (Otsu) and move scene by scene.",
      relatedLinks: [
        { label: "Scroll A", href: "/choju_jinbutsu_giga_ko" },
        { label: "Scroll B", href: "/choju_jinbutsu_giga_otsu" },
        { label: "Chōjū hub", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "What is a Kusōzu, and where can I view one?",
      answer:
        "A Kusōzu depicts nine stages of bodily decay to teach Buddhist impermanence. Originals survive at temples and in collections; on this site use the Kusōzu hub and dedicated scroll viewers in horizontal mode.",
      relatedLinks: [
        { label: "Kusōzu hub", href: "/hub/kusouzu" },
        { label: "Kusōzu emaki", href: "/kusouzu_emaki" },
      ],
    },
  ],
  "zh-Hans": [
    {
      id: "q1",
      question: "绘卷应从右向左还是从左向右阅读？",
      answer:
        "日本绘卷沿卷轴长度逐步展开鉴赏；本站浏览器以横向滚动模拟该体验。部分源氏绘卷中词书与画的左右配置因作品而异——请结合各作品画面上的说明确认。",
      relatedLinks: [
        { label: "使用指南", href: "/guide" },
        { label: "绘卷一览", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question: "词书（题记）是什么？与图画有何关系？",
      answer:
        "词书是附于绘卷的说明文、歌或序文，补充各场景中的人物与情节。平安至室町的绘卷中，词书与画常交替排列；若作品支持，浏览器可在场景旁显示词书译文。仅看画也可欣赏，但有词书时故事线索更清晰。",
      relatedLinks: [
        { label: "使用指南", href: "/guide" },
        { label: "源氏物语绘卷", href: "/genjimonogatari-emaki-tokugawa" },
      ],
    },
    {
      id: "q3",
      question: "能否在线浏览鸟兽人物戏画甲卷、乙卷的全部场景？",
      answer:
        "可以。本站将甲卷、乙卷各以一卷连续横向作品发布。可从鸟兽人物戏画特集选择卷别，或直接访问甲卷、乙卷URL，用场景导航或滚动从一端看到另一端。",
      relatedLinks: [
        { label: "甲卷", href: "/choju_jinbutsu_giga_ko" },
        { label: "乙卷", href: "/choju_jinbutsu_giga_otsu" },
        { label: "鸟兽特集", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "九相图是什么？在哪里可以欣赏？",
      answer:
        "九相图描绘肉身经九个阶段的变化，启示佛教无常观。原作藏于寺院与收藏机构；本站可通过九相图特集与各绘卷的横向浏览器鉴赏。",
      relatedLinks: [
        { label: "九相图特集", href: "/hub/kusouzu" },
        { label: "九相图（绘卷）", href: "/kusouzu_emaki" },
      ],
    },
  ],
  fr: [
    {
      id: "q1",
      question:
        "Lit-on les emaki de droite à gauche ou de gauche à droite ?",
      answer:
        "Déroulés, les emaki japonais avancent le long du rouleau ; notre lecteur imite cela par un défilement horizontal. Certaines dispositions du Genji emaki diffèrent entre texte et image — consultez le guide affiché pour chaque œuvre.",
      relatedLinks: [
        { label: "Guide du lecteur", href: "/guide" },
        { label: "Galerie des emaki", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question:
        "Qu’est-ce que le kotobagaki (詞書) et quel lien avec les images ?",
      answer:
        "Les kotobagaki sont des légendes en prose ou en poème qui expliquent qui et quoi apparaît dans chaque scène. Dans les emaki de Heian à Muromachi, texte et image alternent souvent ; lorsque c’est disponible, notre lecteur affiche des traductions à côté de la scène.",
      relatedLinks: [
        { label: "Guide du lecteur", href: "/guide" },
        {
          label: "Genji emaki (Tokugawa)",
          href: "/genjimonogatari-emaki-tokugawa",
        },
      ],
    },
    {
      id: "q3",
      question:
        "Puis-je voir en ligne toutes les scènes des rouleaux A et B des Chōjū-jinbutsu-giga ?",
      answer:
        "Oui. Chaque rouleau est publié sur ce site comme une œuvre horizontale continue. Ouvrez la page thématique Chōjū ou accédez directement au rouleau A (Kō) ou B (Otsu), puis avancez scène par scène.",
      relatedLinks: [
        { label: "Rouleau A", href: "/choju_jinbutsu_giga_ko" },
        { label: "Rouleau B", href: "/choju_jinbutsu_giga_otsu" },
        { label: "Page Chōjū", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "Qu’est-ce qu’un kusōzu et où peut-on en voir un ?",
      answer:
        "Un kusōzu représente neuf stades de décomposition du corps pour enseigner l’impermanence bouddhiste. Les originaux subsistent dans les temples et les collections ; sur ce site, utilisez la page thématique Kusōzu et les lecteurs dédiés en mode horizontal.",
      relatedLinks: [
        { label: "Page Kusōzu", href: "/hub/kusouzu" },
        { label: "Kusōzu emaki", href: "/kusouzu_emaki" },
      ],
    },
  ],

  es: [
    {
      id: "q1",
      question: "¿Los emaki se leen de derecha a izquierda o de izquierda a derecha?",
      answer:
        "Al desenrollarse, los emaki japoneses avanzan a lo largo del rollo de derecha a izquierda; nuestro visor reproduce esa experiencia mediante el desplazamiento horizontal. En algunos rollos como el Genji Monogatari Emaki la disposición entre texto e imagen varía según la escena, por lo que conviene revisar la guía en pantalla de cada obra.",
      relatedLinks: [
        { label: "Guía del visor", href: "/guide" },
        { label: "Galería de emaki", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question: "¿Qué es el kotobagaki (詞書) y qué relación tiene con las ilustraciones?",
      answer:
        "El kotobagaki es el texto narrativo o poético que presenta a los personajes y explica los acontecimientos de cada escena. En los emaki de los períodos Heian a Muromachi suelen alternarse bloques de texto y pintura; cuando está disponible, nuestro visor muestra la traducción junto a la escena.",
      relatedLinks: [
        { label: "Guía del visor", href: "/guide" },
        { label: "Genji emaki (Tokugawa)", href: "/genjimonogatari-emaki-tokugawa" },
      ],
    },
    {
      id: "q3",
      question: "¿Puedo ver en línea todas las escenas de los rollos A y B del Chōjū-jinbutsu-giga?",
      answer:
        "Sí. Cada rollo está publicado en este sitio como una obra horizontal continua. Abre el eje temático de Chōjū-giga o accede directamente al Rollo A (Kō) o al Rollo B (Otsu) para recorrerlo escena por escena.",
      relatedLinks: [
        { label: "Rollo A (Kō)", href: "/choju_jinbutsu_giga_ko" },
        { label: "Rollo B (Otsu)", href: "/choju_jinbutsu_giga_otsu" },
        { label: "Eje Chōjū-giga", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "¿Qué es un Kusōzu y dónde se puede contemplar?",
      answer:
        "Un Kusōzu representa las nueve etapas de descomposición del cuerpo humano para enseñar la impermanencia budista. Los originales se conservan en templos y colecciones; en este sitio puedes explorarlos desde el eje temático Kusōzu y en sus visores horizontales.",
      relatedLinks: [
        { label: "Eje Kusōzu", href: "/hub/kusouzu" },
        { label: "Kusōzu emaki", href: "/kusouzu_emaki" },
      ],
    },
  ],

  ko: [
    {
      id: "q1",
      question: "Do you read emaki right-to-left or left-to-right?",
      answer:
        "Unrolled Japanese emaki progress along the length of the handscroll; our viewer mimics that by horizontal scrolling. Some Genji emaki arrangements differ between text and image — check each work's on-screen guide.",
      relatedLinks: [
        { label: "Viewer guide", href: "/guide" },
        { label: "Emaki gallery", href: "/type/emaki" },
      ],
    },
    {
      id: "q2",
      question: "What is kotobagaki (詞書), and how does it relate to the pictures?",
      answer:
        "Kotobagaki are prose or poem captions that explain who and what appears in each scene. In Heian–Muromachi emaki, text and image blocks often alternate; where available, our viewer shows translations beside the scene.",
      relatedLinks: [
        { label: "Viewer guide", href: "/guide" },
        { label: "Genji emaki (Tokugawa)", href: "/genjimonogatari-emaki-tokugawa" },
      ],
    },
    {
      id: "q3",
      question: "Can I view all scenes of Chōjū-jinbutsu-giga Scrolls A and B online?",
      answer:
        "Yes. Each scroll is published as one continuous horizontal work on this site. Open the Chōjū hub or go directly to Scroll A (Kō) or B (Otsu) and move scene by scene.",
      relatedLinks: [
        { label: "Scroll A", href: "/choju_jinbutsu_giga_ko" },
        { label: "Scroll B", href: "/choju_jinbutsu_giga_otsu" },
        { label: "Chōjū hub", href: "/hub/chouju-giga" },
      ],
    },
    {
      id: "q4",
      question: "What is a Kusōzu, and where can I view one?",
      answer:
        "A Kusōzu depicts nine stages of bodily decay to teach Buddhist impermanence. Originals survive at temples and in collections; on this site use the Kusōzu hub and dedicated scroll viewers in horizontal mode.",
      relatedLinks: [
        { label: "Kusōzu hub", href: "/hub/kusouzu" },
        { label: "Kusōzu emaki", href: "/kusouzu_emaki" },
      ],
    },
  ],

  ko: [
    {
      "id": "q1",
      "question": "에마키는 오른쪽에서 왼쪽으로 읽나요, 왼쪽에서 오른쪽으로 읽나요?",
      "answer": "전통 일본 에마키는 오른쪽에서 왼쪽으로 두루마리를 펼치며 감상하며, 본 뷰어 역시 이러한 가로 스크롤 방식을 재현하고 있습니다. 《겐지모노가타리 에마키》 등 일부 작품은 글과 그림의 배치가 다를 수 있으므로 각 작품 화면의 안내를 참고해 주세요.",
      "relatedLinks": [
        {
          "label": "감상 가이드",
          "href": "/guide"
        },
        {
          "label": "에마키 목록",
          "href": "/type/emaki"
        }
      ]
    },
    {
      "id": "q2",
      "question": "사서(詞書·코토바가키)란 무엇이며 그림과 어떤 관계가 있나요?",
      "answer": "사서(코토바가키)는 각 장면에 등장하는 인물과 사건을 설명하는 산문이나 시가 텍스트입니다. 헤이안~무로마치 시대의 에마키에서는 사서와 그림이 번갈아 배치되는 경우가 많으며, 번역문이 수록된 작품은 뷰어 하단에서 해설·현대어역·원문을 전환해 볼 수 있습니다.",
      "relatedLinks": [
        {
          "label": "감상 가이드",
          "href": "/guide"
        },
        {
          "label": "국보 겐지모노가타리 에마키",
          "href": "/genjimonogatari-emaki-tokugawa"
        }
      ]
    },
    {
      "id": "q3",
      "question": "조수인물희화 갑권과 을권의 모든 장면을 온라인으로 볼 수 있나요?",
      "answer": "네, 각 권이 하나의 연속된 가로 스크롤 작품으로 공개되어 있습니다. 조수인물희화 허브 페이지나 갑권·을권 개별 페이지로 이동해 장면 단위로 자유롭게 감상해 보세요.",
      "relatedLinks": [
        {
          "label": "갑권 보기",
          "href": "/choju_jinbutsu_giga_ko"
        },
        {
          "label": "을권 보기",
          "href": "/choju_jinbutsu_giga_otsu"
        },
        {
          "label": "조수인물희화 허브",
          "href": "/hub/chouju-giga"
        }
      ]
    },
    {
      "id": "q4",
      "question": "구상도(九相図)란 무엇이며 어디에서 감상할 수 있나요?",
      "answer": "구상도는 불교의 무상관(無常観)을 전하기 위해 사후 육신이 변화해 가는 아홉 단계를 그린 회화입니다. 원본은 사찰과 박물관에 소장되어 있으며, 본 사이트의 구상도 허브와 개별 뷰어에서 시대별 작품을 가로 스크롤로 비교 감상할 수 있습니다.",
      "relatedLinks": [
        {
          "label": "구상도 허브",
          "href": "/hub/kusouzu"
        },
        {
          "label": "구상도권 보기",
          "href": "/kusouzu_emaki"
        }
      ]
    }
  ],
};

export const resolveFaqLocale = (locale) =>
  LOCALES.includes(locale) && meta[locale] ? locale : "en";

export const getFaqMeta = (locale) =>
  meta[resolveFaqLocale(locale)] ?? meta.en;

export const getGuideSections = (locale) =>
  guideSections[resolveFaqLocale(locale)] ?? guideSections.en;

export const getLinkedHubs = (locale) =>
  linkedHubs[resolveFaqLocale(locale)] ?? linkedHubs.en;

export const getRelatedContent = (locale) =>
  relatedContent[resolveFaqLocale(locale)] ?? relatedContent.en;

export const getFaqItems = (locale) =>
  faqItems[resolveFaqLocale(locale)] ?? faqItems.en;

/**
 * FAQPage JSON-LD — question/answer text must match visible HTML.
 */
export const buildFaqJsonLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
});