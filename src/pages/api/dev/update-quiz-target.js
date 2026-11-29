import {
  applyQuestionTargetUpdates,
  resolveQuizId,
} from "@/libs/quiz/quizJsonStore";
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
  const w = clampAndRound(raw?.w);
  const h = clampAndRound(raw?.h);
  if (x === null || y === null || w === null || h === null) return null;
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

  if (req.method !== "POST") {
    return res.status(405).json({
      error: devQuizApiMessage(locale, "methodNotAllowed"),
    });
  }

  const { quizId, slug, updates, questionId, target } = req.body ?? {};
  const rawKey = quizId ?? slug;
  const canonicalId = resolveQuizId(rawKey);
  if (!canonicalId) {
    return res.status(400).json({
      error: devQuizApiMessage(locale, "invalidQuizId"),
    });
  }

  const items = Array.isArray(updates)
    ? updates
    : questionId && target
      ? [{ questionId, target }]
      : [];

  if (items.length === 0) {
    return res.status(400).json({
      error: devQuizApiMessage(locale, "noUpdates"),
    });
  }

  const normalizedItems = [];
  for (const item of items) {
    const qid = String(item?.questionId ?? "").trim();
    if (!qid) continue;
    const normalized = normalizeTarget(item?.target);
    if (!normalized) continue;
    normalizedItems.push({ questionId: qid, target: normalized });
  }

  if (normalizedItems.length === 0) {
    return res.status(400).json({
      error: devQuizApiMessage(locale, "noValidTargets"),
    });
  }

  const result = applyQuestionTargetUpdates(canonicalId, normalizedItems);
  if (!result.ok) {
    const status = result.error === "invalid_quiz_id" ? 400 : 400;
    const key =
      result.error === "no_updates" ? "noMatchingQuestions" : "saveFailed";
    return res.status(status).json({
      error: devQuizApiMessage(locale, key),
      code: result.error,
    });
  }

  return res.status(200).json({
    ok: true,
    quizId: result.id,
    updatedCount: result.updatedCount,
  });
}