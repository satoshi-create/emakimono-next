/**
 * Ask AI 用の構造化コンテキスト生成（純粋関数）。
 */
import { getLocalizedField } from "@/utils/emakiDisplayTitle";

function resolveActivePanel(panels, activeSliceNumber) {
  if (!Array.isArray(panels) || panels.length === 0 || activeSliceNumber == null) {
    return null;
  }
  const sliceNum = Number(activeSliceNumber);
  if (!Number.isFinite(sliceNum)) return null;
  const byId = panels.find(
    (p) =>
      p.id === sliceNum ||
      p.panel_id === sliceNum ||
      Number(p.id) === sliceNum ||
      Number(p.panel_id) === sliceNum
  );
  if (byId) return byId;
  return (
    panels.find((p) => {
      const range = p.slice_range;
      if (!Array.isArray(range) || range.length < 2) return false;
      return range[0] <= sliceNum && sliceNum <= range[1];
    }) ?? null
  );
}

function toPlainText(value) {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(toPlainText).join("");
  if (typeof value === "object" && "props" in value) {
    return toPlainText(value.props?.children);
  }
  return "";
}

const stripHtml = (html) =>
  String(html || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();

const FIELD_LABELS = {
  ja: {
    work: "作品名",
    scene: "場面タイトル",
    synopsis: "1行あらすじ",
    characters: "登場人物",
    body: "本文／要約",
  },
  en: {
    work: "Work",
    scene: "Scene title",
    synopsis: "One-line summary",
    characters: "Characters",
    body: "Text / summary",
  },
  zh: {
    work: "作品名",
    scene: "场面标题",
    synopsis: "一行概要",
    characters: "出场人物",
    body: "正文／摘要",
  },
  es: {
    work: "Obra",
    scene: "Título de la escena",
    synopsis: "Resumen en una línea",
    characters: "Personajes",
    body: "Texto / resumen",
  },
  fr: {
    work: "Œuvre",
    scene: "Titre de la scène",
    synopsis: "Résumé en une ligne",
    characters: "Personnages",
    body: "Texte / résumé",
  },
  ko: {
    work: "작품명",
    scene: "장면 제목",
    synopsis: "한 줄 요약",
    characters: "등장 인물",
    body: "본문／요약",
  },
};

/** @returns {"ja"|"en"|"zh"|"es"|"fr"|"ko"} */
export function normalizeAskAiLocale(locale) {
  const raw = String(locale || "ja").trim();
  if (raw === "zh-Hans" || raw === "zh" || raw.startsWith("zh-")) return "zh";
  const code = raw.slice(0, 2);
  if (Object.prototype.hasOwnProperty.call(FIELD_LABELS, code)) return code;
  return "en";
}

function labelsForLocale(locale) {
  return FIELD_LABELS[normalizeAskAiLocale(locale)];
}

function humanizeActorId(id) {
  return String(id || "")
    .trim()
    .replace(/-/g, " ");
}

function resolveChapterTextBody({ byobu, emaki, spotDisplay }) {
  if (byobu?.isByobuSpotMode) {
    return String(spotDisplay?.spotBody || "").trim();
  }
  if (emaki?.contentTab === "structure") {
    return "";
  }
  const mode = emaki?.activeMode;
  const texts = emaki?.chapterTexts || {};
  if (mode === "gendaibun") return String(texts.gendaibun || "").trim();
  if (mode === "kobun") return String(texts.kobun || "").trim();
  if (mode === "tansaku" || mode === "sou") {
    const raw = emaki?.tansakuData?.summary || "";
    return stripHtml(raw);
  }
  return String(texts.desc || "").trim();
}

function panelLocalizedCopy(panel, locale) {
  if (!panel) return { title: "", summary: "", characters: "" };
  const title = getLocalizedField(panel, "title", locale) || "";
  const summaryObj = panel.summary;
  const summary = summaryObj
    ? stripHtml(getLocalizedField(summaryObj, "desc", locale) || "")
    : "";
  const actors = Array.isArray(panel.actors)
    ? panel.actors.map(humanizeActorId).filter(Boolean).join(", ")
    : "";
  return { title: String(title).trim(), summary, characters: actors };
}

export function resolvePanelAskFallback({ data, locale, activeSliceNumber }) {
  const panels = data?.panels;
  if (!Array.isArray(panels) || panels.length === 0) return null;
  const activePanel =
    resolveActivePanel(panels, activeSliceNumber) ?? panels[0];
  if (!activePanel) return null;
  const copy = panelLocalizedCopy(activePanel, locale);
  return {
    sceneTitle: copy.title,
    body: String(copy.summary || "").trim(),
    characters: copy.characters,
    oneLineSynopsis: String(copy.summary || "").trim(),
  };
}

function resolveSpotFallback({ byobu, spotDisplay }) {
  if (!byobu?.isByobuSpotMode && !spotDisplay) return null;
  if (byobu?.isByobuSpotMode) return null;
  const title = String(spotDisplay?.spotTitle || "").trim();
  const body = String(spotDisplay?.spotBody || "").trim();
  if (!title && !body) return null;
  return { sceneTitle: title, body, characters: "", oneLineSynopsis: body };
}

export function resolveScrollSynopsis({ data, locale, emaki }) {
  const fromScroll =
    stripHtml(getLocalizedField(data, "desc", locale)) ||
    stripHtml(data?.descen) ||
    stripHtml(data?.desc);
  if (fromScroll) return fromScroll.split(/\n/)[0].trim();

  const current = emaki?.current;
  if (!current) return "";
  const chapterDesc =
    normalizeAskAiLocale(locale) === "ja"
      ? stripHtml(current.desc)
      : stripHtml(
          getLocalizedField(current, "desc", locale) ||
            current.descen ||
            current.desc
        );
  return chapterDesc.split(/\n/)[0].trim();
}

/**
 * @param {object} params
 * @returns {string}
 */
export function buildStructuredAskAiContext({
  locale = "ja",
  workTitle = "",
  sceneTitle = "",
  byobu,
  emaki,
  spotDisplay,
  data,
  activeSliceNumber,
}) {
  const labels = labelsForLocale(locale);
  let body = resolveChapterTextBody({ byobu, emaki, spotDisplay });
  let sceneTitleResolved = toPlainText(sceneTitle).trim();
  let characters = "";
  let oneLineSynopsis = resolveScrollSynopsis({ data, locale, emaki });

  if (!body || emaki?.contentTab === "panel") {
    const panelFallback = resolvePanelAskFallback({
      data,
      locale,
      activeSliceNumber,
    });
    if (panelFallback) {
      if (!sceneTitleResolved && panelFallback.sceneTitle) {
        sceneTitleResolved = panelFallback.sceneTitle;
      }
      if (!body && panelFallback.body) body = panelFallback.body;
      if (panelFallback.characters) characters = panelFallback.characters;
      if (!oneLineSynopsis && panelFallback.oneLineSynopsis) {
        oneLineSynopsis = panelFallback.oneLineSynopsis;
      }
    }
  }

  if (!body) {
    const spotFallback = resolveSpotFallback({ byobu, spotDisplay });
    if (spotFallback) {
      if (!sceneTitleResolved && spotFallback.sceneTitle) {
        sceneTitleResolved = spotFallback.sceneTitle;
      }
      if (spotFallback.body) body = spotFallback.body;
      if (!oneLineSynopsis && spotFallback.oneLineSynopsis) {
        oneLineSynopsis = spotFallback.oneLineSynopsis;
      }
    }
  }

  if (byobu?.isByobuSpotMode && spotDisplay?.spotTitle && !sceneTitleResolved) {
    sceneTitleResolved = String(spotDisplay.spotTitle).trim();
  }

  const work = String(workTitle || "").trim();
  const lines = [];
  if (work) lines.push(`${labels.work}: ${work}`);
  if (sceneTitleResolved) lines.push(`${labels.scene}: ${sceneTitleResolved}`);
  if (oneLineSynopsis) lines.push(`${labels.synopsis}: ${oneLineSynopsis}`);
  if (characters) lines.push(`${labels.characters}: ${characters}`);
  if (body) lines.push(`${labels.body}: ${body}`);

  return lines.join("\n").trim();
}

const ASK_AI_IMAGE_INTRO = {
  ja: ({ title, headingPart }) =>
    title
      ? `これは『${title}』${headingPart}の一部です。画像に描かれているもの（人物・動物・文字・表現など）について、わかりやすく教えてください。`
      : `これは絵巻物${headingPart}の一部です。画像に描かれているもの（人物・動物・文字・表現など）について、わかりやすく教えてください。`,
  en: ({ title, headingPart }) =>
    title
      ? `This is part of "${title}"${headingPart}. Please explain in an accessible way what is depicted in the image (people, animals, text, expressions, etc.).`
      : `This is part of an emaki scroll${headingPart}. Please explain in an accessible way what is depicted in the image (people, animals, text, expressions, etc.).`,
  zh: ({ title, headingPart }) =>
    title
      ? `这是《${title}》${headingPart}的一部分。请用通俗易懂的方式说明图像中描绘的内容（人物、动物、文字、表现等）。`
      : `这是绘卷${headingPart}的一部分。请用通俗易懂的方式说明图像中描绘的内容（人物、动物、文字、表现等）。`,
  es: ({ title, headingPart }) =>
    title
      ? `Esta es una parte de «${title}»${headingPart}. Explique de forma accesible lo que se representa en la imagen (personas, animales, texto, expresiones, etc.).`
      : `Esta es una parte de un emaki${headingPart}. Explique de forma accesible lo que se representa en la imagen (personas, animales, texto, expresiones, etc.).`,
  fr: ({ title, headingPart }) =>
    title
      ? `Ceci est une partie de « ${title} »${headingPart}. Expliquez de manière accessible ce qui est représenté dans l’image (personnages, animaux, texte, expressions, etc.).`
      : `Ceci est une partie d’un emaki${headingPart}. Expliquez de manière accessible ce qui est représenté dans l’image (personnages, animaux, texte, expressions, etc.).`,
  ko: ({ title, headingPart }) =>
    title
      ? `이것은 『${title}』${headingPart}의 일부입니다. 이미지에 그려진 것(인물, 동물, 글자, 표현 등)을 알기 쉽게 설명해 주세요.`
      : `이것은 emaki(絵巻)${headingPart}의 일부입니다. 이미지에 그려진 것(인물, 동물, 글자, 표현 등)을 알기 쉽게 설명해 주세요.`,
};

function headingPartForAskIntro(lang, heading) {
  if (!heading) return "";
  if (lang === "ja" || lang === "zh" || lang === "ko") return `（${heading}）`;
  return ` (${heading})`;
}

export function buildAskAiImageIntro({ locale, workTitle, sceneHeading }) {
  const lang = normalizeAskAiLocale(locale);
  const title = String(workTitle || "").trim();
  const heading = toPlainText(sceneHeading).trim();
  const headingPart = headingPartForAskIntro(lang, heading);
  return ASK_AI_IMAGE_INTRO[lang]({ title, headingPart });
}

export function buildAskAiUserPrompt({
  locale,
  workTitle,
  sceneHeading,
  structuredContext = "",
}) {
  const intro = buildAskAiImageIntro({ locale, workTitle, sceneHeading });
  const context = String(structuredContext || "").trim();
  if (!context) return intro;
  return `${intro}\n\n---\n${context}`;
}