/**
 * SceneCommentaryBar — ShareButtons 用 shareTitle 解決（Pure Logic）。
 */
import { getMotifDefinition } from "@/utils/motifNetwork";

export function resolveCommentaryShareTitle({
  baseShareTitle,
  byobu,
  spotDisplay,
  emaki,
  locale,
}) {
  let currentShareTitle = baseShareTitle;
  if (byobu.isByobuSpotMode && spotDisplay?.spotTitle) {
    return spotDisplay.spotTitle;
  }
  if (
    (emaki.activeMode !== "tansaku" && emaki.activeMode !== "sou") ||
    !emaki.tansakuData
  ) {
    return currentShareTitle;
  }

  const activeMotif = getMotifDefinition(emaki.selectedMotifId);
  let prompt = null;
  const isEn = locale === "en";
  if (
    isEn &&
    emaki.souData?.promptsEn &&
    emaki.selectedMotifId &&
    emaki.souData.promptsEn[emaki.selectedMotifId]
  ) {
    prompt = String(emaki.souData.promptsEn[emaki.selectedMotifId]).replace(
      /[\s\.…・]+$/,
      ""
    );
  } else if (
    !isEn &&
    emaki.souData?.prompts &&
    emaki.selectedMotifId &&
    emaki.souData.prompts[emaki.selectedMotifId]
  ) {
    prompt = String(emaki.souData.prompts[emaki.selectedMotifId]).replace(
      /[\s\.…・]+$/,
      ""
    );
  } else if (activeMotif) {
    const motifPrompt = isEn
      ? activeMotif.promptEn || activeMotif.prompt
      : activeMotif.prompt;
    if (motifPrompt) {
      prompt = String(motifPrompt).replace(/[\s\.…・]+$/, "");
    }
  } else if (emaki.souData) {
    const scenePrompt = isEn
      ? emaki.souData.promptEn || emaki.souData.prompt
      : emaki.souData.prompt;
    if (scenePrompt) {
      prompt = String(scenePrompt).replace(/[\s\.…・]+$/, "");
    }
  } else if (activeMotif) {
    const label = isEn
      ? activeMotif.labelEn || activeMotif.label
      : activeMotif.label;
    if (label) {
      prompt = isEn
        ? `What was the artist's intent behind the depiction of "${label}"?`
        : `「${label}」の描写から読み解く、絵師の意図とは？`;
    }
  }

  const tag = activeMotif?.label ? `#${activeMotif.label}` : "";
  const sceneName = emaki.current?.title ? `【${emaki.current.title}】` : "";
  if (prompt) {
    currentShareTitle =
      `💡 ${prompt}${tag ? ` ── ${tag}` : ""}\n${sceneName} ${baseShareTitle}`.trim();
  } else if (tag) {
    currentShareTitle = `${tag}\n${sceneName} ${baseShareTitle}`.trim();
  }
  return currentShareTitle;
}