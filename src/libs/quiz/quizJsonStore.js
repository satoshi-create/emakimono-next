import { getAllQuizzesForDev } from "@/data/quiz";
import { resolveQuizId } from "@/libs/quiz/resolveQuizId";
import {
  QUIZ_TYPESCRIPT_SOURCE_FILE,
  quizTypescriptRelativePath,
  isTypescriptQuizId,
} from "@/data/quiz/quizSourceRegistry";
import {
  applyQuestionTargetUpdatesToTypescript,
  getTypescriptQuizFilePath,
} from "@/libs/quiz/quizTsTargetPatch";

const DEBUG_QUIZ_JSON = true;

function debugQuizJson(stage, detail, level = "warn") {
  if (!DEBUG_QUIZ_JSON) return;
  const fn = level === "error" ? console.error : console.warn;
  fn(`[quiz-json-store:${stage}]`, detail);
}

function safeQuizFileName(quizId) {
  const id = resolveQuizId(quizId);
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  return id;
}

/** titleen / slug / 別名 → ディスク上のクイズ JSON id */
function safeDecodeUriKey(raw) {
  const str = String(raw ?? "").trim();
  if (!str) return "";
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function normalizeQuizLookupKey(raw) {
  return safeDecodeUriKey(raw)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/-/g, "_")
    .toLowerCase();
}

export function resolveQuizRecordId(rawKey) {
  const decodedKey = safeDecodeUriKey(rawKey);
  const direct = safeQuizFileName(resolveQuizId(decodedKey));
  if (direct && isTypescriptQuizId(direct)) {
    return direct;
  }

  const lookup = normalizeQuizLookupKey(rawKey);
  if (!lookup) return "";

  const quizzes = getAllQuizzesForDev();
  for (const quiz of quizzes) {
    if (typeof quiz?.id !== "string") continue;
    const candidates = [
      quiz.id,
      quiz.titleen,
      `${String(quiz.titleen || "").trim()}-quiz`,
      quiz.id.replace(/-quiz$/i, ""),
    ];
    for (const c of candidates) {
      if (!c) continue;
      if (normalizeQuizLookupKey(c) === lookup) return quiz.id;
    }
  }

  for (const id of Object.keys(QUIZ_TYPESCRIPT_SOURCE_FILE)) {
    const candidates = [id, id.replace(/-/g, "_"), id.replace(/_/g, "-")];
    for (const c of candidates) {
      if (normalizeQuizLookupKey(c) === lookup) return id;
    }
  }

  return direct ?? "";
}

/** @deprecated 全クイズは TypeScript 定義。ディスク上の JSON オーバーライドは廃止。 */
export function readQuizRecord() {
  return null;
}

export function getQuizRecordStorage(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return null;
  if (isTypescriptQuizId(id)) return "typescript";
  return null;
}

/** HUD 表示用のリポジトリ相対パス */
export function getQuizTargetSourcePath(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return "";
  return quizTypescriptRelativePath(id) ?? "";
}

export function writeQuizRecord(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return { ok: false, error: "invalid_quiz_id" };
  if (isTypescriptQuizId(id)) {
    return { ok: false, error: "typescript_source_readonly" };
  }
  return { ok: false, error: "quiz_source_not_found" };
}

export function deleteQuizRecord(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return { ok: false, error: "invalid_quiz_id" };
  return { ok: false, error: "not_found" };
}

export function applyQuestionTargetUpdates(quizId, updates) {
  const id = resolveQuizRecordId(quizId);
  if (!id) return { ok: false, error: "invalid_quiz_id", updatedCount: 0 };

  if (!isTypescriptQuizId(id)) {
    return { ok: false, error: "quiz_source_not_found", updatedCount: 0 };
  }

  const result = applyQuestionTargetUpdatesToTypescript(id, updates);
  if (result.ok) {
    debugQuizJson("write-ts-target", {
      id,
      path: getTypescriptQuizFilePath(id),
      updatedCount: result.updatedCount,
    });
  }
  return result;
}

export { resolveQuizId };