import { getAllQuizzesForDev, getQuizByIdForDev } from "@/data/quiz";
import {
  deleteQuizRecord,
  getQuizRecordStorage,
  readQuizRecord,
  resolveQuizId,
  writeQuizRecord,
} from "@/libs/quiz/quizJsonStore";
import { devQuizApiMessage, pickLocale } from "@/libs/dev/devApiMessages";

const DEBUG_QUIZ_JSON = true;

function debugQuizJson(stage, detail, level = "warn") {
  if (!DEBUG_QUIZ_JSON) return;
  const fn = level === "error" ? console.error : console.warn;
  fn(`[quiz-json-api:${stage}]`, detail);
}

function devGuard(req, res) {
  const locale = pickLocale(req);
  if (process.env.NODE_ENV !== "development") {
    res.status(403).json({ error: devQuizApiMessage(locale, "developmentOnly") });
    return null;
  }
  return locale;
}

function validateQuizPayload(body) {
  const details = [];
  const quiz = body?.quiz ?? body;
  if (!quiz || typeof quiz !== "object") {
    details.push("リクエストに quiz オブジェクトがありません");
    return { quiz: null, details };
  }
  const id = resolveQuizId(quiz.id);
  if (!id) details.push("quiz.id が未指定またはファイル名に使えない文字を含みます");
  if (typeof quiz.titleen !== "string" || !quiz.titleen.trim()) {
    details.push("quiz.titleen が未指定です");
  }
  if (!Array.isArray(quiz.questions)) {
    details.push("quiz.questions が配列ではありません");
  } else if (quiz.questions.length === 0) {
    details.push("quiz.questions が空です");
  } else {
    quiz.questions.forEach((q, i) => {
      const label = `questions[${i}]`;
      if (!q || typeof q !== "object") {
        details.push(`${label}: オブジェクトである必要があります`);
        return;
      }
      const row = /** @type {Record<string, unknown>} */ (q);
      const promptJa = row.promptJa ?? row.questionJa;
      const promptEn = row.promptEn ?? row.questionEn;
      if (!String(promptJa ?? "").trim() && !String(promptEn ?? "").trim()) {
        details.push(`${label}: promptJa / promptEn のいずれかが必要です`);
      }
      const choices = row.choices ?? row.options;
      if (!Array.isArray(choices) || choices.length < 2) {
        details.push(`${label}: choices / options が2件以上必要です`);
      }
    });
  }
  if (details.length > 0) {
    debugQuizJson("validate", { details }, "error");
    return { quiz: null, details };
  }
  return { quiz: { ...quiz, id }, details: [] };
}

export default function handler(req, res) {
  const locale = devGuard(req, res);
  if (!locale) return;

  if (req.method === "GET") {
    const quizId = resolveQuizId(req.query?.quizId ?? req.query?.id);
    if (quizId) {
      const merged = getQuizByIdForDev(quizId);
      const managed = readQuizRecord(quizId);
      if (!merged && !managed) {
        return res.status(404).json({
          error: devQuizApiMessage(locale, "notFound"),
        });
      }
      const storage = getQuizRecordStorage(quizId);
      return res.status(200).json({
        ok: true,
        quiz: merged,
        managed,
        storage,
        isCustom: storage === "custom",
      });
    }
    return res.status(200).json({
      ok: true,
      quizzes: getAllQuizzesForDev(),
    });
  }

  if (req.method === "POST") {
    const { quiz: payload, details } = validateQuizPayload(req.body);
    if (!payload) {
      return res.status(400).json({
        error: devQuizApiMessage(locale, "invalidPayload"),
        details,
      });
    }

    const isCustom = req.body?.custom === true;
    const write = writeQuizRecord(payload.id, payload, { custom: isCustom });
    if (!write.ok) {
      debugQuizJson("write", { code: write.error, quizId: payload.id }, "error");
      return res.status(400).json({
        error: devQuizApiMessage(locale, "saveFailed"),
        code: write.error,
        details: [
          write.error === "invalid_quiz_id"
            ? "quiz.id がファイル名として保存できません"
            : String(write.error),
        ],
      });
    }
    debugQuizJson("write", { quizId: write.id, path: write.path, custom: isCustom });

    const savedRecord = readQuizRecord(write.id) ?? getQuizByIdForDev(write.id);
    return res.status(200).json({
      ok: true,
      quizId: write.id,
      quiz: savedRecord,
      storage: getQuizRecordStorage(write.id),
    });
  }

  if (req.method === "DELETE") {
    const quizId = resolveQuizId(
      req.body?.quizId ?? req.body?.id ?? req.query?.quizId ?? req.query?.id,
    );
    if (!quizId) {
      return res.status(400).json({
        error: devQuizApiMessage(locale, "invalidQuizId"),
      });
    }

    const removed = deleteQuizRecord(quizId);
    if (!removed.ok) {
      const status = removed.error === "not_found" ? 404 : 400;
      const key = removed.error === "not_found" ? "notFound" : "deleteFailed";
      return res.status(status).json({
        error: devQuizApiMessage(locale, key),
        code: removed.error,
      });
    }

    return res.status(200).json({ ok: true, quizId: removed.id });
  }

  return res.status(405).json({
    error: devQuizApiMessage(locale, "methodNotAllowed"),
  });
}