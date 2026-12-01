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

const QUIZ_PUBLISH_STATUSES = new Set(["draft", "scheduled", "published"]);

/** QuizDefinition ヘッダー（questions: より前）だけを切り出す */
function splitQuizDefinitionHeader(source) {
  const questionsIdx = source.search(/\n\s*questions:\s*\[/);
  if (questionsIdx < 0) {
    return { header: source, tail: "" };
  }
  return {
    header: source.slice(0, questionsIdx),
    tail: source.slice(questionsIdx),
  };
}

/**
 * @param {string} quizId
 * @param {{ status: string, publishAt?: string }} metadata
 */
export function applyQuizMetadataUpdatesToTypescript(quizId, metadata) {
  const fileName = QUIZ_TYPESCRIPT_SOURCE_FILE[quizId];
  if (!fileName) {
    return { ok: false, error: "typescript_source_not_found" };
  }

  const status = String(metadata?.status ?? "").trim();
  if (!QUIZ_PUBLISH_STATUSES.has(status)) {
    return { ok: false, error: "invalid_status" };
  }

  const publishAt =
    metadata?.publishAt != null && String(metadata.publishAt).trim()
      ? String(metadata.publishAt).trim()
      : undefined;

  if (status === "scheduled" && !publishAt) {
    return { ok: false, error: "publish_at_required" };
  }

  const filePath = path.join(QUIZ_DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: "typescript_file_missing" };
  }

  let source = fs.readFileSync(filePath, "utf8");
  const { header: headerBefore, tail } = splitQuizDefinitionHeader(source);

  const statusRe =
    /(\n)([ \t]*)status:\s*(["'])(?:draft|scheduled|published)\3,?/;
  const statusMatch = statusRe.exec(headerBefore);
  if (!statusMatch) {
    return { ok: false, error: "status_field_not_found" };
  }

  const indent = statusMatch[2];
  const quote = statusMatch[3];
  const newStatusLine = `\n${indent}status: ${quote}${status}${quote},`;

  let header =
    headerBefore.slice(0, statusMatch.index) +
    newStatusLine +
    headerBefore.slice(statusMatch.index + statusMatch[0].length);

  const publishAtRe = /(\n)([ \t]*)publishAt:\s*(["'])[^"']*\3,?/;
  const publishAtMatch = publishAtRe.exec(header);

  if (status === "scheduled" && publishAt) {
    const newPublishLine = `\n${indent}publishAt: ${quote}${publishAt}${quote},`;
    if (publishAtMatch) {
      header =
        header.slice(0, publishAtMatch.index) +
        newPublishLine +
        header.slice(publishAtMatch.index + publishAtMatch[0].length);
    } else {
      const statusAfter = statusRe.exec(header);
      if (!statusAfter) {
        return { ok: false, error: "status_field_not_found" };
      }
      const insertAt = statusAfter.index + statusAfter[0].length;
      header = header.slice(0, insertAt) + newPublishLine + header.slice(insertAt);
    }
  } else if (publishAtMatch) {
    header =
      header.slice(0, publishAtMatch.index) +
      header.slice(publishAtMatch.index + publishAtMatch[0].length);
  }

  source = header + tail;
  fs.writeFileSync(filePath, source, "utf8");
  return { ok: true, id: quizId, path: filePath, status, publishAt: publishAt ?? null };
}