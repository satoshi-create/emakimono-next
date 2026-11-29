import QUIZ_STATS from "@/data/quiz/quizStats";

/** マスター＋エイリアスから集計用 canonical キーを解決 */
export function resolveCanonicalQuizStatKey(quizId, slug) {
  const quizzes = QUIZ_STATS?.quizzes ?? {};
  const aliases = QUIZ_STATS?.canonicalQuizStatKeys ?? {};
  const candidates = [quizId, slug].filter(Boolean);
  for (const key of candidates) {
    if (quizzes[key]) return key;
  }
  for (const key of candidates) {
    if (aliases[key]) return aliases[key];
  }
  return quizId || slug || "unknown";
}

function masterCorrectCount(qStat) {
  if (!qStat || typeof qStat.attempts !== "number") return 0;
  const rate = typeof qStat.correctRate === "number" ? qStat.correctRate : 0;
  return Math.round((qStat.attempts * rate) / 100);
}

function mergeScoreDistribution(a = {}, b = {}) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const out = {};
  for (const k of keys) {
    out[k] = (Number(a[k]) || 0) + (Number(b[k]) || 0);
  }
  return out;
}

function averageFromDistribution(dist, totalCompletions) {
  if (!totalCompletions) return null;
  let sum = 0;
  for (const [scoreKey, count] of Object.entries(dist)) {
    sum += Number(scoreKey) * (Number(count) || 0);
  }
  return Math.round((sum / totalCompletions) * 10) / 10;
}

/** QUIZ_STATS と live-stats.json を canonical キー単位で合算 */
export function mergeQuizAnalyticsMasterAndLive(liveStats = {}) {
  const masterQuizzes = QUIZ_STATS?.quizzes ?? {};
  const liveQuizzes = liveStats?.quizzes ?? {};
  const allKeys = new Set([
    ...Object.keys(masterQuizzes),
    ...Object.keys(liveQuizzes),
  ]);

  const merged = {};
  for (const key of allKeys) {
    const master = masterQuizzes[key];
    const live = liveQuizzes[key];
    const masterSummary = master?.summary ?? {
      totalCompletions: 0,
      scoreDistribution: {},
    };
    const liveSummary = live?.summary ?? {
      totalCompletions: 0,
      scoreDistribution: {},
    };
    const totalCompletions =
      (masterSummary.totalCompletions || 0) +
      (liveSummary.totalCompletions || 0);
    const scoreDistribution = mergeScoreDistribution(
      masterSummary.scoreDistribution,
      liveSummary.scoreDistribution
    );

    const questionIds = new Set([
      ...Object.keys(master?.questions ?? {}),
      ...Object.keys(live?.questions ?? {}),
    ]);
    const questions = {};
    for (const qid of questionIds) {
      const mq = master?.questions?.[qid];
      const lq = live?.questions?.[qid];
      const attempts = (mq?.attempts || 0) + (lq?.attempts || 0);
      const correctCount =
        masterCorrectCount(mq) + (lq?.correctCount || 0);
      const correctRate =
        attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0;
      questions[qid] = { attempts, correctCount, correctRate, hard: correctRate < 40 };
    }

    merged[key] = {
      summary: {
        totalCompletions,
        scoreDistribution,
        averageScore: averageFromDistribution(scoreDistribution, totalCompletions),
      },
      questions,
    };
  }

  return merged;
}