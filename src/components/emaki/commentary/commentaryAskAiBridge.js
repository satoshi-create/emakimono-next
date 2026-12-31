/**
 * コメンタリーバー／ズーム層共通の Ask AI 送信ブリッジ。
 */
import {
  buildAskAiUserPrompt,
  buildStructuredAskAiContext,
} from "@/components/emaki/commentary/sceneCommentaryAskContext";

export const COMMENTARY_ASK_AI_REQUEST = "emaki:zoom-ask-ai-request";

export function dispatchCommentaryAskAiRequest({
  prompt,
  sceneIndex = null,
  fromPortrait = false,
} = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(COMMENTARY_ASK_AI_REQUEST, {
      detail: {
        prompt: String(prompt || ""),
        sceneIndex,
        fromPortrait: Boolean(fromPortrait),
      },
    })
  );
}

export async function copyAskAiPromptFallback(prompt) {
  const text = String(prompt || "").trim();
  if (!text) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/**
 * 構造化コンテキストを組み立て、共有／クリップボード経路へ渡す。
 */
export function runCommentaryAskAi({
  locale,
  workTitle,
  sceneTitle,
  byobu,
  emaki,
  spotDisplay,
  data,
  activeSliceNumber,
  isZoomed = false,
  sceneIndex = null,
}) {
  const structuredContext = buildStructuredAskAiContext({
    locale,
    workTitle,
    sceneTitle,
    byobu,
    emaki,
    spotDisplay,
    data,
    activeSliceNumber,
  });
  const prompt = buildAskAiUserPrompt({
    locale,
    workTitle,
    sceneHeading: sceneTitle,
    structuredContext,
  });
  if (!String(prompt || "").trim()) return;

  dispatchCommentaryAskAiRequest({
    prompt,
    sceneIndex,
    fromPortrait: !isZoomed,
  });
}