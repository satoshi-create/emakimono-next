import {
  mergeQuizAnalyticsMasterAndLive,
  readQuizLiveStatsFile,
  resolveCanonicalQuizStatKey,
} from "@/libs/quiz/quizAnalyticsStats";

export default function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store, max-age=0");

  const live = readQuizLiveStatsFile();
  const mergedByKey = mergeQuizAnalyticsMasterAndLive(live);

  const quizId = typeof req.query.quizId === "string" ? req.query.quizId.trim() : "";
  const slug = typeof req.query.slug === "string" ? req.query.slug.trim() : "";

  if (quizId || slug) {
    const canonicalKey = resolveCanonicalQuizStatKey(quizId, slug);
    return res.status(200).json({
      ok: true,
      updatedAt: live.updatedAt ?? null,
      canonicalKey,
      stats: mergedByKey[canonicalKey] ?? {
        summary: {
          totalCompletions: 0,
          scoreDistribution: {},
          averageScore: null,
        },
        questions: {},
      },
    });
  }

  return res.status(200).json({
    ok: true,
    updatedAt: live.updatedAt ?? null,
    quizzes: mergedByKey,
  });
}