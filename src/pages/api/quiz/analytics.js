import fs from "fs";
import path from "path";
import { resolveCanonicalQuizStatKey } from "@/libs/quiz/quizAnalyticsStats";

const LIVE_STATS_PATH = path.join(
  process.cwd(),
  "src/data/quiz/analytics/live-stats.json"
);

function readLiveStats() {
  try {
    const raw = fs.readFileSync(LIVE_STATS_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // fall through
  }
  return { version: 1, updatedAt: null, quizzes: {} };
}

function writeLiveStats(data) {
  const dir = path.dirname(LIVE_STATS_PATH);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(LIVE_STATS_PATH, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function validateBody(body) {
  if (!body || typeof body !== "object") return null;
  const quizId = typeof body.quizId === "string" ? body.quizId.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const score = Number(body.score);
  const totalQuestions = Number(body.totalQuestions);
  if (!quizId || !Number.isFinite(score) || !Number.isFinite(totalQuestions)) {
    return null;
  }
  if (score < 0 || totalQuestions < 1 || score > totalQuestions) return null;
  if (!Array.isArray(body.answers) || body.answers.length === 0) return null;

  const answers = [];
  for (const item of body.answers) {
    if (!item || typeof item !== "object") return null;
    const questionId =
      typeof item.questionId === "string" ? item.questionId.trim() : "";
    if (!questionId) return null;
    if (typeof item.isCorrect !== "boolean") return null;
    const selectedIndex = Number(item.selectedIndex);
    answers.push({
      questionId,
      isCorrect: item.isCorrect,
      selectedIndex: Number.isFinite(selectedIndex) ? selectedIndex : -1,
    });
  }

  return { quizId, slug, score, totalQuestions, answers };
}

function ensureQuizBucket(stats, canonicalKey) {
  if (!stats.quizzes[canonicalKey]) {
    stats.quizzes[canonicalKey] = {
      summary: { totalCompletions: 0, scoreDistribution: {} },
      questions: {},
    };
  }
  return stats.quizzes[canonicalKey];
}

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const payload = validateBody(req.body);
  if (!payload) {
    return res.status(400).json({ error: "Invalid payload" });
  }

  try {
    const canonicalKey = resolveCanonicalQuizStatKey(
      payload.quizId,
      payload.slug
    );
    const stats = readLiveStats();
    if (!stats.quizzes || typeof stats.quizzes !== "object") {
      stats.quizzes = {};
    }

    const bucket = ensureQuizBucket(stats, canonicalKey);
    bucket.summary.totalCompletions += 1;
    const scoreKey = String(payload.score);
    bucket.summary.scoreDistribution[scoreKey] =
      (bucket.summary.scoreDistribution[scoreKey] || 0) + 1;

    for (const ans of payload.answers) {
      if (!bucket.questions[ans.questionId]) {
        bucket.questions[ans.questionId] = {
          attempts: 0,
          correctCount: 0,
        };
      }
      const q = bucket.questions[ans.questionId];
      q.attempts += 1;
      if (ans.isCorrect) q.correctCount += 1;
    }

    stats.updatedAt = new Date().toISOString();
    writeLiveStats(stats);

    return res.status(200).json({ ok: true, canonicalKey });
  } catch (err) {
    console.error("POST /api/quiz/analytics failed:", err);
    return res.status(500).json({ error: "Failed to record analytics" });
  }
}