import type { QuizDefinition, QuizPublishStatus } from "@/types/quiz";

export interface QuizManagedBundle {
  version?: number;
  quizzes: Record<string, Partial<QuizDefinition>>;
}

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

function isFullCustomQuiz(partial: Partial<QuizDefinition>): partial is QuizDefinition {
  return (
    typeof partial.id === "string" &&
    typeof partial.titleen === "string" &&
    Array.isArray(partial.questions) &&
    partial.questions.length > 0
  );
}

export function applyManagedQuizzes(
  baseQuizzes: QuizDefinition[],
  bundle: QuizManagedBundle,
): QuizDefinition[] {
  const entries = bundle?.quizzes ?? {};
  const baseById = new Map(baseQuizzes.map((q) => [q.id, q]));
  const merged = baseQuizzes.map((base) => {
    const override = entries[base.id];
    return override ? mergeQuizOverride(base, override) : base;
  });

  for (const [id, override] of Object.entries(entries)) {
    if (baseById.has(id)) continue;
    if (isFullCustomQuiz(override)) {
      merged.push(override);
    }
  }

  return merged;
}