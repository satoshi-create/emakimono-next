import fs from "fs";
import path from "path";
import { QUIZ_TYPESCRIPT_SOURCE_FILE } from "@/data/quiz/quizSourceRegistry";

const QUIZ_DATA_DIR = path.join(process.cwd(), "src/data/quiz");

function formatTargetLine(target, indent) {
  const { x, y, w, h, scale } = target;
  return `${indent}target: { x: ${x}, y: ${y}, w: ${w}, h: ${h}, scale: ${scale} },`;
}

/** @returns {{ start: number, end: number } | null} */
function findQuestionObjectBounds(source, questionId) {
  const idPattern = new RegExp(`\\bid:\\s*["']${escapeRegExp(questionId)}["']`);
  const match = idPattern.exec(source);
  if (!match) return null;

  let openBrace = source.lastIndexOf("{", match.index);
  if (openBrace < 0) return null;

  let depth = 0;
  let end = -1;
  for (let i = openBrace; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) return null;
  return { start: openBrace, end };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectIndentBeforeLine(block, indexInBlock) {
  const lineStart = block.lastIndexOf("\n", indexInBlock) + 1;
  const line = block.slice(lineStart, indexInBlock);
  const m = line.match(/^(\s*)/);
  return m ? m[1] : "      ";
}

function patchQuestionBlock(block, { clearTarget, target }) {
  const targetRe = /\n(\s*)target:\s*\{[\s\S]*?\},?/;
  const targetMatch = targetRe.exec(block);

  if (clearTarget) {
    if (!targetMatch) return { block, changed: false };
    const next = block.slice(0, targetMatch.index) + block.slice(targetMatch.index + targetMatch[0].length);
    return { block: next, changed: true };
  }

  if (!target || typeof target !== "object") {
    return { block, changed: false };
  }

  const indent = targetMatch
    ? targetMatch[1]
    : (() => {
        const ci = block.search(/\n\s*correctIndex:/);
        if (ci >= 0) return detectIndentBeforeLine(block, ci + 1);
        const close = block.lastIndexOf("}");
        return detectIndentBeforeLine(block, close);
      })();

  const line = formatTargetLine(target, indent);

  if (targetMatch) {
    const next =
      block.slice(0, targetMatch.index) +
      `\n${line}` +
      block.slice(targetMatch.index + targetMatch[0].length);
    return { block: next, changed: true };
  }

  const insertBefore = block.search(/\n\s*correctIndex:/);
  if (insertBefore >= 0) {
    const next =
      block.slice(0, insertBefore) + `\n${line}` + block.slice(insertBefore);
    return { block: next, changed: true };
  }

  const closing = block.lastIndexOf("}");
  if (closing < 0) return { block, changed: false };
  const next = `${block.slice(0, closing)}\n${line}\n${block.slice(closing)}`;
  return { block: next, changed: true };
}

/**
 * @param {string} quizId
 * @param {Array<{ questionId: string, target?: object, clearTarget?: boolean }>} updates
 */
export function applyQuestionTargetUpdatesToTypescript(quizId, updates) {
  const fileName = QUIZ_TYPESCRIPT_SOURCE_FILE[quizId];
  if (!fileName) {
    return { ok: false, error: "typescript_source_not_found", updatedCount: 0 };
  }

  const filePath = path.join(QUIZ_DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: "typescript_file_missing", updatedCount: 0 };
  }

  let source = fs.readFileSync(filePath, "utf8");
  let updatedCount = 0;

  for (const item of updates) {
    const questionId = String(item?.questionId ?? "").trim();
    if (!questionId) continue;

    const bounds = findQuestionObjectBounds(source, questionId);
    if (!bounds) continue;

    const block = source.slice(bounds.start, bounds.end);
    const { block: nextBlock, changed } = patchQuestionBlock(block, {
      clearTarget: item?.clearTarget === true,
      target: item?.target,
    });

    if (!changed) continue;
    source = source.slice(0, bounds.start) + nextBlock + source.slice(bounds.end);
    updatedCount += 1;
  }

  if (updatedCount === 0) {
    return { ok: false, error: "no_updates", updatedCount: 0 };
  }

  fs.writeFileSync(filePath, source, "utf8");
  return { ok: true, id: quizId, path: filePath, updatedCount };
}

export function getTypescriptQuizFilePath(quizId) {
  const fileName = QUIZ_TYPESCRIPT_SOURCE_FILE[quizId];
  if (!fileName) return null;
  return path.join(QUIZ_DATA_DIR, fileName);
}