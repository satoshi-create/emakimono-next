const BUILTIN_PUBLIC_BOARDS = {
  b_e8083cc721: {
    jaTitle: "絵巻に描かれた動物たち",
    title: {
      en: "Animals Depicted in Emaki",
      "zh-Hans": "绘卷中描绘的动物们",
      fr: "Animaux représentés dans les emaki",
      es: "Animales representados en los emaki",
    },
    prompt: {
      en: "Clip a single scene of anthropomorphic animals or charming creatures!",
      "zh-Hans": "截取一幕拟人化动物或憨态可掬生灵的精彩瞬间！",
      fr: "Découpez une scène d’animaux anthropomorphes ou de créatures pleines de charme !",
      es: "¡Recorta una escena de animales antropomorfos o criaturas encantadoras!",
    },
    description: {
      en: "Rabbits, frogs, cats, dogs, and mythical beasts! Gather lively animals moving across scrolls to create a collaborative zoo board.",
      "zh-Hans": "兔子、青蛙、猫狗与幻想神兽！收集绘卷中活灵活现的动物们，一起打造热闹的动物园白板吧。",
      fr: "Lapins, grenouilles, chats, chiens et créatures mythiques ! Rassemblez les animaux pleins de vie des rouleaux pour créer un zoo collaboratif.",
      es: "¡Conejos, ranas, gatos, perros y bestias míticas! Reúne a los animales llenos de vida de los rollos para crear un zoológico colaborativo.",
    },
  },
  b_14861a61a5: {
    jaTitle: "思わずツッコミたくなる表情・リアクション集",
    title: {
      en: "Hilarious Faces & Reactions",
      "zh-Hans": "让人忍不住吐槽的表情与反应合集",
      fr: "Expressions et réactions hilarantes",
      es: "Expresiones y reacciones dignas de comentario",
    },
    prompt: {
      en: "Clip the best reaction scenes—shocked faces, drunk naps, or panicked escapes!",
      "zh-Hans": "截取最传神的反应瞬间——惊讶的表情、醉倒大睡或慌张逃跑的画面！",
      fr: "Découpez les meilleures réactions : visages stupéfaits, siestes d’ivrognes ou fuites paniquées !",
      es: "¡Recorta las mejores reacciones: caras de asombro, siestas tras beber o huidas despavoridas!",
    },
    description: {
      en: "Share expressive faces and hilarious moments from emaki scrolls with a witty one-line comment!",
      "zh-Hans": "征集绘卷中令人忍俊不禁的丰富表情与绝妙反应！欢迎附上你的幽默神吐槽一起贴上白板。",
      fr: "Partagez des visages expressifs et des situations cocasses tirés des emaki avec un commentaire plein d’esprit !",
      es: "¡Comparte rostros expresivos y situaciones hilarantes de los emaki junto con un comentario ingenioso!",
    },
  },
  b_5a4fc87480: {
    jaTitle: "洛中洛外図で「ウォーリーを探せ！」",
    title: {
      en: "Where’s Waldo? in Rakuchū-Rakugai-zu",
      "zh-Hans": "在《洛中洛外图》中玩“寻找威利”！",
      fr: "« Où est Charlie ? » dans les paravents de Kyoto",
      es: "«¿Dónde está Wally?» en los biombos de Kioto",
    },
    prompt: {
      en: "Spot and clip intriguing townspeople—brawlers, dancers, or rare artisans!",
      "zh-Hans": "在画面中寻找并截取令人眼前一亮的人物——吵架的人、跳舞的人或罕见手艺人！",
      fr: "Repérez et découpez des personnages captivants : bagarreurs, danseurs ou artisans insolites !",
      es: "¡Encuentra y recorta personajes curiosos: gente peleando, bailando u oficios singulares!",
    },
    description: {
      en: "Explore the bustling streets of Kyoto in Rakuchū-Rakugai-zu folding screens and zoom in on townspeople with dramatic stories!",
      "zh-Hans": "细致描绘京都街市繁华景象的《洛中洛外图屏风》中，藏着无数姿势独特、充满故事感的市民，快来用拍立得放大发现吧！",
      fr: "Explorez l’effervescence de Kyoto dans les paravents Rakuchū-Rakugai-zu et zoomez sur des citadins aux poses pleines de vie !",
      es: "Explora la animada vida de Kioto en los biombos Rakuchū-Rakugai-zu y descubre personajes con poses únicas e historias fascinantes.",
    },
  },
};

const TITLE_INDEX = new Map(
  Object.values(BUILTIN_PUBLIC_BOARDS).map((entry) => [entry.jaTitle, entry])
);

function extractInlineI18n(rawDesc) {
  const text = String(rawDesc || "");
  const m = text.match(/<!--\s*i18n:(\{[\s\S]*?\})\s*-->/i);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

export function stripBoardComments(rawDesc) {
  return String(rawDesc || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\[hubs?:[^\]]*\]/gi, "")
    .replace(/#[^\s#]+/g, "")
    .trim();
}

export function resolvePublicBoardLocale(board, locale = "ja") {
  if (!board) return { title: "", prompt: "", description: "" };
  const rawTitle = String(board.title || "").trim();
  const rawDesc = String(board.description || "");
  const cleanDesc = stripBoardComments(rawDesc);

  let rawPrompt = "";
  const odaiMatch = rawDesc.match(/<!--\s*odai:(\{[\s\S]*?\})\s*-->/i);
  if (odaiMatch) {
    try {
      const parsed = JSON.parse(odaiMatch[1]);
      if (parsed && typeof parsed.prompt === "string") {
        rawPrompt = parsed.prompt.trim();
      }
    } catch {}
  }

  if (!locale || locale === "ja") {
    return {
      title: rawTitle,
      prompt: rawPrompt,
      description: cleanDesc,
    };
  }

  const inline = extractInlineI18n(rawDesc);
  const inlineLoc = inline?.[locale] || inline?.en;
  if (inlineLoc) {
    return {
      title: inlineLoc.title || rawTitle,
      prompt: inlineLoc.prompt || rawPrompt,
      description: inlineLoc.description || cleanDesc,
    };
  }

  const preset =
    (board.id && BUILTIN_PUBLIC_BOARDS[board.id]) ||
    TITLE_INDEX.get(rawTitle) ||
    null;

  if (!preset) {
    return {
      title: rawTitle,
      prompt: rawPrompt,
      description: cleanDesc,
    };
  }

  return {
    title: preset.title?.[locale] || preset.title?.en || rawTitle,
    prompt: preset.prompt?.[locale] || preset.prompt?.en || rawPrompt,
    description:
      preset.description?.[locale] || preset.description?.en || cleanDesc,
  };
}
