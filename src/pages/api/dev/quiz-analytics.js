import { getAllQuizzesForDev } from "@/data/quiz";
import { devQuizApiMessage, pickLocale } from "@/libs/dev/devApiMessages";
import {
  mergeQuizAnalyticsMasterAndLive,
  readQuizLiveStatsFile,
  resolveCanonicalQuizStatKey,
} from "@/libs/quiz/quizAnalyticsStats";

export default function handler(req, res) {
  const locale = pickLocale(req);
  if (process.env.NODE_ENV !== "development") {
    return res
      .status(403)
      .json({ error: devQuizApiMessage(locale, "developmentOnly") });
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const live = readQuizLiveStatsFile();
  const mergedByKey = mergeQuizAnalyticsMasterAndLive(live);
  const catalog = getAllQuizzesForDev();

  const byQuizId = {};
  for (const quiz of catalog) {
    if (!quiz?.id || byQuizId[quiz.id]) continue;
    const canonicalKey = resolveCanonicalQuizStatKey(
      quiz.id,
      quiz.emakiId || quiz.slug || quiz.titleen
    );
    const merged = mergedByKey[canonicalKey];
    byQuizId[quiz.id] = {
      quizId: quiz.id,
      canonicalKey,
      titleJa: quiz.titleJa || quiz.shortTitleJa || quiz.id,
      titleEn: quiz.titleEn || quiz.shortTitleEn || quiz.id,
      titleen: quiz.titleen,
      summary: merged?.summary ?? {
        totalCompletions: 0,
        scoreDistribution: {},
        averageScore: null,
      },
      questions: merged?.questions ?? {},
    };
  }

  const orphanKeys = Object.keys(mergedByKey).filter(
    (key) => !Object.values(byQuizId).some((e) => e.canonicalKey === key)
  );
  for (const key of orphanKeys) {
    byQuizId[`__orphan__:${key}`] = {
      quizId: key,
      canonicalKey: key,
      titleJa: key,
      titleEn: key,
      titleen: null,
      summary: mergedByKey[key].summary,
      questions: mergedByKey[key].questions,
    };
  }

  res.setHeader("Cache-Control", "no-store, max-age=0");
  return res.status(200).json({
    ok: true,
    liveUpdatedAt: live?.updatedAt ?? null,
    quizzes: Object.values(byQuizId).sort((a, b) =>
      (a.titleJa || "").localeCompare(b.titleJa || "", "ja")
    ),
  });
}