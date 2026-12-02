import type { QuizDefinition } from "@/types/quiz";

export type QuizSessionState = {
  quizId: string;
  quizVersion?: number;
  hostTitleen: string;
  index: number;
  selectedIndex: number | null;
  answers: unknown[];
  jumpCount: number;
  done: boolean;
  pendingJump: unknown | null;
};

/**
 * 観察力クイズの進行を sessionStorage に永続化（同一巻最小化・他巻ジャンプ再開用）
 */

export const QUIZ_SESSION_KEY = "emaki_quiz_session_v1";

type QuizSessionFilter = {
  hostTitleen?: string;
  quizId?: string;
};

export function loadQuizSession(
  filter: QuizSessionFilter = {}
): QuizSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(QUIZ_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.quizId !== "string") return null;

    if (filter.hostTitleen && parsed.hostTitleen && parsed.hostTitleen !== filter.hostTitleen) {
      return null;
    }
    if (filter.quizId && parsed.quizId !== filter.quizId) {
      return null;
    }

    return parsed as QuizSessionState;
  } catch {
    return null;
  }
}

export function saveQuizSession(session: QuizSessionState): void {
  if (typeof window === "undefined" || !session) return;
  try {
    window.sessionStorage.setItem(QUIZ_SESSION_KEY, JSON.stringify(session));
  } catch {
    // quota / private mode — ignore
  }
}

export function clearQuizSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(QUIZ_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function createQuizSession(
  quiz: QuizDefinition,
  hostTitleen: string
): QuizSessionState {
  return {
    quizId: quiz.id,
    quizVersion: quiz.version,
    hostTitleen,
    index: 0,
    selectedIndex: null,
    answers: [],
    jumpCount: 0,
    done: false,
    pendingJump: null,
  };
}

export type QuizAnalyticsAnswerPayload = {
  questionId: string;
  isCorrect: boolean;
  selectedIndex: number;
};

export type QuizAnalyticsCompletionPayload = {
  quizId: string;
  slug: string;
  score: number;
  totalQuestions: number;
  answers: QuizAnalyticsAnswerPayload[];
};

/** 本番クイズ完了時の集計送信（失敗しても UI をブロックしない） */
export function sendQuizAnalyticsCompletion(
  payload: QuizAnalyticsCompletionPayload
): void {
  if (typeof window === "undefined") return;
  try {
    void fetch("/api/quiz/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // quota / private mode — ignore
  }
}
