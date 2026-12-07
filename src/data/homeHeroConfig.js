export const HOME_HERO_CONFIG = {
  ja: {
    slugs: ["Chōjū-jinbutsu-giga_first", "genjimonogatari-emaki-tokugawa", "rakuchu_rakugai_funaki"],
    eyebrow: "絵巻・屏風を横スクロールで体験するデジタルアーカイブ",
    title: "絵巻物・屏風を横スクロールで鑑賞",
    desc: "絵巻物や屏風は、本来「読むもの」ではなく「繰り展げて追うもの」。\n鳥獣戯画や源氏物語絵巻、洛中洛外図屏風まで、\n横スクロールで全シーンを追いかけられます。",
    ctaPrimary: "この作品を鑑賞する",
    ctaPrimaryByType: {
      emaki: "この絵巻を鑑賞する",
      byobu: "この屏風を鑑賞する",
      birdseye: "この鳥瞰図を鑑賞する",
      tapestry: "このタペストリーを鑑賞する",
    },
    ctaSecondary: "テーマから探す",
  },
  en: {
    slugs: ["hyakki_utokyo", "Chōjū-jinbutsu-giga_first", "genjimonogatari-emaki-tokugawa"],
    eyebrow: "Interactive Digital Archive of Panoramic Scrolls & Folding Screens",
    title: "Unroll History Through Horizontal Scrolling",
    desc: "Handscrolls and folding screens were meant to be unrolled scene by scene, not flipped like pages. Experience Japanese masterpieces—from Chōjū-giga and The Tale of Genji to the Night Parade of One Hundred Demons—in seamless horizontal motion.",
    ctaPrimary: "Explore This Work",
    ctaPrimaryByType: {
      emaki: "Explore This Scroll",
      byobu: "Explore This Folding Screen",
      birdseye: "Explore This Bird's-Eye View",
      tapestry: "Explore This Tapestry",
    },
    ctaSecondary: "Browse Themes",
  },
  "zh-Hans": {
    slugs: ["along_the_river_during_the_qingming_festival", "genjimonogatari-emaki-tokugawa", "Chōjū-jinbutsu-giga_first"],
    eyebrow: "沉浸式横向卷轴与屏风艺术数字档案馆",
    title: "横向展开，赏析世界传世长卷与屏风画作",
    desc: "无论是传统长卷还是屏风画作，真正的魅力在于“边展边看”的时间流动。从传世名作《清明上河图》到日本国宝《鸟兽人物戏画》《源氏物语绘卷》，一镜到底横向纵览全卷细节。",
    ctaPrimary: "立即赏析此作",
    ctaPrimaryByType: {
      emaki: "立即赏析此绘卷",
      byobu: "立即赏析此屏风",
      birdseye: "立即赏析此鸟瞰图",
      tapestry: "立即赏析此挂毯",
    },
    ctaSecondary: "按主题探索",
  },
  fr: {
    slugs: ["bayeux_tapestry", "Chōjū-jinbutsu-giga_first", "genjimonogatari-emaki-tokugawa"],
    eyebrow: "Archive Numérique Interactive de Rouleaux Narratifs et Paravents",
    title: "Déroulez les récits visuels du monde entier",
    desc: "Les rouleaux peints, paravents et tapisseries narratives sont faits pour être déroulés scène après scène. De la Tapisserie de Bayeux aux chefs-d'œuvre japonais Chōjū-giga et Le Dit du Genji, explorez chaque détail par défilement horizontal.",
    ctaPrimary: "Explorer cette œuvre",
    ctaPrimaryByType: {
      emaki: "Explorer ce rouleau",
      byobu: "Explorer ce paravent",
      birdseye: "Explorer cette vue aérienne",
      tapestry: "Explorer cette tapisserie",
    },
    ctaSecondary: "Parcourir les thèmes",
  },
  es: {
    slugs: ["hyakki_utokyo", "jigokusoushi_anzyuin", "Chōjū-jinbutsu-giga_first"],
    eyebrow: "Archivo Digital Interactivo de Pergaminos y Biombos",
    title: "Desenrolla grandes relatos visuales en desplazamiento horizontal",
    desc: "Los pergaminos ilustrados y biombos japoneses fueron creados para desplegarse escena por escena. Desde Chōjū-giga y El desfile nocturno de los cien demonios hasta Los pergaminos del infierno, recorre cada obra de principio a fin.",
    ctaPrimary: "Explorar esta obra",
    ctaPrimaryByType: {
      emaki: "Explorar este pergamino",
      byobu: "Explorar este biombo",
      birdseye: "Explorar esta vista aérea",
      tapestry: "Explorar este tapiz",
    },
    ctaSecondary: "Explorar temas",
  },
  ko: {
    slugs: ["genjimonogatari-emaki-tokugawa", "Chōjū-jinbutsu-giga_first", "rakuchu_rakugai_funaki"],
    eyebrow: "두루마리 회화와 병풍화를 가로 스크롤로 체험하는 디지털 아카이브",
    title: "두루마리 명화와 병풍화를 가로 스크롤로 감상하다",
    desc: "두루마리 회화와 병풍화는 책처럼 넘기는 것이 아니라 ‘펼치며 따라가는’ 예술입니다. 조수인물희화와 겐지모노가타리 에마키, 낙중낙외도 병풍까지 전 장면을 가로 스크롤로 감상하세요.",
    ctaPrimary: "이 작품 감상하기",
    ctaPrimaryByType: {
      emaki: "이 두루마리 감상하기",
      byobu: "이 병풍 감상하기",
      birdseye: "이 조감도 감상하기",
      tapestry: "이 태피스트리 감상하기",
    },
    ctaSecondary: "테마별 둘러보기",
  },
};

export function getHomeHeroConfig(locale) {
  return HOME_HERO_CONFIG[locale] || HOME_HERO_CONFIG.en;
}

export function resolveHeroPrimaryCta(config, work) {
  const map = config?.ctaPrimaryByType || {};
  const rawType = [work?.type, work?.typeen, work?.title].filter(Boolean).join(" ").toLowerCase();
  if (rawType.includes("屏風") || rawType.includes("byobu") || rawType.includes("folding screen")) {
    return map.byobu || config.ctaPrimary;
  }
  if (rawType.includes("鳥瞰") || rawType.includes("鳥観") || rawType.includes("bird")) {
    return map.birdseye || config.ctaPrimary;
  }
  if (rawType.includes("タペストリー") || rawType.includes("tapestry")) {
    return map.tapestry || config.ctaPrimary;
  }
  if (rawType.includes("絵巻") || rawType.includes("emaki") || rawType.includes("scroll") || rawType.includes("巻")) {
    return map.emaki || config.ctaPrimary;
  }
  return config.ctaPrimary;
}

// 作品ごとのヒーロー開始シーン指定（有効シーン画像の0始まりインデックス）
// 未指定の作品は 0（巻頭）から開始します
export const HERO_START_SCENE_BY_SLUG = {
  "Chōjū-jinbutsu-giga_first": 0,
  "genjimonogatari-emaki-tokugawa": 0,
  "hyakki_utokyo": 0,
  "bayeux_tapestry": 0,
};
