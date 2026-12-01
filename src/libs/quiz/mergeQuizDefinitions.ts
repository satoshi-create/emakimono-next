import type { QuizDefinition, QuizPublishStatus } from "@/types/quiz";

export function resolveQuizStatus(
  quiz: QuizDefinition | Partial<QuizDefinition>,
): QuizPublishStatus {
  return (quiz.status as QuizPublishStatus | undefined) ?? "published";
}

export function isQuizVisibleInProduction(
  quiz: QuizDefinition,
  now: Date = new Date(),
): boolean {
  const status = resolveQuizStatus(quiz);
  if (status === "draft") return false;
  if (status === "published") return true;
  if (status === "scheduled") {
    if (!quiz.publishAt) return false;
    const at = new Date(quiz.publishAt);
    if (Number.isNaN(at.getTime())) return false;
    return at.getTime() <= now.getTime();
  }
  return true;
}

export function mergeQuizOverride(
  base: QuizDefinition,
  override: Partial<QuizDefinition>,
): QuizDefinition {
  const { questions: overrideQuestions, ...restOverride } = override;
  const merged: QuizDefinition = {
    ...base,
    ...restOverride,
    id: base.id,
    titleen: override.titleen ?? base.titleen,
    questions: [...base.questions],
  };

  if (Array.isArray(overrideQuestions) && overrideQuestions.length > 0) {
    const byId = new Map(merged.questions.map((q) => [q.id, { ...q }]));
    for (const oq of overrideQuestions) {
      if (!oq?.id) continue;
      const prev = byId.get(oq.id);
      byId.set(oq.id, prev ? { ...prev, ...oq } : { ...oq });
    }
    merged.questions = Array.from(byId.values());
  }

  return merged;
}