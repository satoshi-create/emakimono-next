import {
  applyQuestionTargetUpdates,
  getQuizRecordStorage,
  getQuizTargetSourcePath,
  resolveQuizRecordId,
} from "@/libs/quiz/quizJsonStore";
import { getQuizByIdForDev } from "@/data/quiz";
import { devQuizApiMessage, pickLocale } from "@/libs/dev/devApiMessages";

function clampAndRound(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  const clamped = Math.min(100, Math.max(0, n));
  return Math.round(clamped * 10) / 10;
}

function formatScale(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return 4.6;
  return Math.round(n * 10) / 10;
}

function normalizeTarget(raw) {
  const x = clampAndRound(raw?.x);
  const y = clampAndRound(raw?.y);
  if (x === null || y === null) return null;
  const w = raw?.w === undefined || raw?.w === null ? 10 : clampAndRound(raw.w);
  const h = raw?.h === undefined || raw?.h === null ? 50 : clampAndRound(raw.h);
  if (w === null || h === null) return null;
  const scale =
    raw?.scale === undefined || raw?.scale === null
      ? 4.6
      : formatScale(raw.scale);
  return { x, y, w, h, scale };
}

export default function handler(req, res) {
  const locale = pickLocale(req);

  if (process.env.NODE_ENV !== "development") {
    return res.status(403).json({
      error: devQuizApiMessage(locale, "developmentOnly"),
    });
  }

  if (req.method === "GET") {
    const rawSlug = req.query?.slug ?? req.query?.quizId;
    const canonicalId = resolveQuizRecordId(rawSlug);
    if (!canonicalId) {
      return res.status(400).json({
        error: devQuizApiMessage(locale, "invalidQuizId"),
        details: { field: "slug", rawSlug },
      });
    }
    const quiz = getQuizByIdForDev(canonicalId);
    if (!quiz) {
      return res.status(200).json({
        slug: canonicalId,
        storage: getQuizRecordStorage(canonicalId),
        sourcePath: getQuizTargetSourcePath(canonicalId),
        questions: [],
      });
    }
    return res.status(200).json({
      slug: canonicalId,
      storage: getQuizRecordStorage(canonicalId),
      sourcePath: getQuizTargetSourcePath(canonicalId),
      questions: Array.isArray(quiz.questions) ? quiz.questions : [],
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: devQuizApiMessage(locale, "methodNotAllowed"),
    });
  }

  const { quizId, slug, updates, questionId, target, clearTarget } =
    req.body ?? {};
  const rawKey = quizId ?? slug;
  const canonicalId = resolveQuizRecordId(rawKey);
  if (!canonicalId) {
    const payload = {
      error: devQuizApiMessage(locale, "invalidQuizId"),
      details: { field: "quizId", rawKey },
    };
    console.error("[update-quiz-target]", payload);
    return res.status(400).json(payload);
  }

  let items = [];
  if (Array.isArray(updates)) {
    items = updates;
  } else if (questionId) {
    if (clearTarget === true || target === null) {
      items = [{ questionId, clearTarget: true }];
    } else if (target) {
      items = [{ questionId, target }];
    }
  }

  if (items.length === 0) {
    const payload = {
      error: devQuizApiMessage(locale, "noUpdates"),
      details: { field: "updates", reason: "empty_items" },
    };
    console.error("[update-quiz-target]", payload);
    return res.status(400).json(payload);
  }

  const normalizedItems = [];
  const skipped = [];
  for (const item of items) {
    const qid = String(item?.questionId ?? "").trim();
    if (!qid) {
      skipped.push({ item, reason: "missing_questionId" });
      continue;
    }
    if (item?.clearTarget === true || item?.target === null) {
      normalizedItems.push({ questionId: qid, clearTarget: true });
      continue;
    }
    const normalized = normalizeTarget(item?.target);
    if (!normalized) {
      skipped.push({ questionId: qid, reason: "invalid_target" });
      continue;
    }
    normalizedItems.push({ questionId: qid, target: normalized });
  }

  if (normalizedItems.length === 0) {
    const payload = {
      error: devQuizApiMessage(locale, "noValidTargets"),
      details: { skipped, rawItemCount: items.length },
    };
    console.error("[update-quiz-target]", payload);
    return res.status(400).json(payload);
  }

  const result = applyQuestionTargetUpdates(canonicalId, normalizedItems);
  if (!result.ok && result.error === "no_updates") {
    return res.status(200).json({
      ok: true,
      quizId: canonicalId,
      updatedCount: 0,
      storage: getQuizRecordStorage(canonicalId),
      sourcePath: getQuizTargetSourcePath(canonicalId),
    });
  }
  if (!result.ok) {
    const status = result.error === "invalid_quiz_id" ? 400 : 400;
    const key =
      result.error === "no_updates" ? "noMatchingQuestions" : "saveFailed";
    const payload = {
      error: devQuizApiMessage(locale, key),
      code: result.error,
      details: {
        quizId: canonicalId,
        questionIds: normalizedItems.map((i) => i.questionId),
      },
    };
    console.error("[update-quiz-target]", payload);
    return res.status(status).json(payload);
  }

  return res.status(200).json({
    ok: true,
    quizId: result.id,
    updatedCount: result.updatedCount,
    storage: getQuizRecordStorage(result.id),
    sourcePath: getQuizTargetSourcePath(result.id),
  });
}