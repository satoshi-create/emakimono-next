/** @typedef {import("@/types/quiz").QuizDefinition} QuizDefinition */
/** @typedef {import("@/types/quiz").QuizQuestionItem} QuizQuestionItem */

const DEFAULT_OPTION_COUNT = 3;

/** @type {boolean} クイズ JSON 貼り付け・保存フローの観測ログ */
export const DEBUG_QUIZ_JSON = true;

/**
 * @param {string} stage
 * @param {unknown} detail
 * @param {"warn" | "error"} [level]
 */
export function debugQuizJson(stage, detail, level = "warn") {
  if (!DEBUG_QUIZ_JSON) return;
  const fn = level === "error" ? console.error : console.warn;
  fn(`[quiz-json:${stage}]`, detail);
}

function formatPasteFailure(reason, stage) {
  const suffix = stage ? `（段階: ${stage}）` : "";
  return `JSON の検証に失敗しました: ${reason}${suffix}`;
}

export function isoToDatetimeLocal(iso) {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function datetimeLocalToIso(local) {
  const trimmed = String(local ?? "").trim();
  if (!trimmed) return undefined;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function nextQuestionId(questions) {
  const nums = (questions ?? [])
    .map((q) => {
      const m = String(q?.id ?? "").match(/^q(\d+)$/i);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => n > 0);
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return `q${next}`;
}

export function emptyChoice(index) {
  const letter = String.fromCharCode(65 + (index % 26));
  return {
    id: letter,
    labelJa: "",
    labelEn: "",
  };
}

export function normalizeChoices(question) {
  const raw =
    question?.choices ?? question?.options ?? [];
  if (!Array.isArray(raw) || raw.length === 0) {
    return Array.from({ length: DEFAULT_OPTION_COUNT }, (_, i) =>
      emptyChoice(i),
    );
  }
  return raw.map((opt, i) => {
    if (typeof opt === "string") {
      return { id: String.fromCharCode(65 + i), labelJa: opt, labelEn: opt };
    }
    return {
      id: opt?.id ?? String.fromCharCode(65 + i),
      labelJa: opt?.labelJa ?? opt?.textJa ?? "",
      labelEn: opt?.labelEn ?? opt?.textEn ?? "",
    };
  });
}

export function questionToEditorShape(q, orderFallback) {
  const choices = normalizeChoices(q);
  let correctIndex =
    typeof q?.correctIndex === "number"
      ? q.correctIndex
      : typeof q?.answer === "number"
        ? q.answer
        : 0;
  if (correctIndex < 0 || correctIndex >= choices.length) correctIndex = 0;

  return {
    id: q?.id ?? nextQuestionId([]),
    order: q?.order ?? orderFallback,
    promptJa: q?.promptJa ?? q?.questionJa ?? "",
    promptEn: q?.promptEn ?? q?.questionEn ?? "",
    explanationJa: q?.explanationJa ?? "",
    explanationEn: q?.explanationEn ?? "",
    correctIndex,
    choices,
    target: q?.target ?? null,
    jump: q?.jump ?? undefined,
  };
}

export function editorQuestionToPayload(q) {
  return {
    id: q.id,
    order: q.order,
    promptJa: q.promptJa,
    promptEn: q.promptEn,
    choices: q.choices.map((c, i) => ({
      id: c.id || String.fromCharCode(65 + i),
      labelJa: c.labelJa,
      labelEn: c.labelEn,
    })),
    correctIndex: q.correctIndex,
    explanationJa: q.explanationJa,
    explanationEn: q.explanationEn,
    ...(q.target ? { target: q.target } : {}),
    ...(q.jump ? { jump: q.jump } : {}),
  };
}

/**
 * @param {QuizDefinition | null | undefined} quiz
 * @returns {{ quizId: string, titleen: string, titleJa: string, titleEn: string, status: string, publishAtLocal: string, questions: ReturnType<typeof questionToEditorShape>[], isCustom: boolean }}
 */
export function quizToEditorState(quiz) {
  if (!quiz) {
    return {
      quizId: "",
      titleen: "",
      titleJa: "",
      titleEn: "",
      status: "draft",
      publishAtLocal: "",
      questions: [],
      isCustom: false,
    };
  }
  const questions = (quiz.questions ?? []).map((q, i) =>
    questionToEditorShape(q, i + 1),
  );
  return {
    quizId: quiz.id ?? "",
    titleen: quiz.titleen ?? "",
    titleJa: quiz.titleJa ?? "",
    titleEn: quiz.titleEn ?? "",
    status: quiz.status ?? "published",
    publishAtLocal: isoToDatetimeLocal(quiz.publishAt),
    questions,
    isCustom: false,
  };
}

export function createBlankQuizForScroll(slug, titleJa) {
  const safeSlug = String(slug ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const quizId = safeSlug ? `${safeSlug}-quiz` : "new-quiz";
  return {
    quizId,
    titleen: slug ?? "",
    titleJa: titleJa ?? "",
    titleEn: "",
    status: "draft",
    publishAtLocal: "",
    questions: [],
    isCustom: true,
  };
}

export function buildSavePayload(editor) {
  const publishAt = datetimeLocalToIso(editor.publishAtLocal);
  /** @type {QuizDefinition} */
  const quiz = {
    id: editor.quizId.trim(),
    titleen: editor.titleen.trim(),
    titleJa: editor.titleJa,
    titleEn: editor.titleEn,
    status: editor.status,
    questions: editor.questions.map(editorQuestionToPayload),
  };
  if (editor.status === "scheduled" && publishAt) {
    quiz.publishAt = publishAt;
  } else if (editor.status !== "scheduled") {
    delete quiz.publishAt;
  }
  return quiz;
}

export function newEditorQuestion(questions) {
  const id = nextQuestionId(questions);
  const order = (questions?.length ?? 0) + 1;
  return questionToEditorShape(
    {
      id,
      order,
      promptJa: "",
      promptEn: "",
      choices: Array.from({ length: DEFAULT_OPTION_COUNT }, (_, i) =>
        emptyChoice(i),
      ),
      correctIndex: 0,
    },
    order,
  );
}

/** @param {ReturnType<typeof quizToEditorState>} editor */
export function buildQuizJsonExport(editor) {
  return JSON.stringify(buildSavePayload(editor), null, 2);
}

/**
 * @returns {{ data: unknown, error?: string }}
 */
export function parseQuizPasteJson(rawText) {
  const trimmed = String(rawText ?? "").trim();
  if (!trimmed) {
    const error = "JSON が空です。貼り付けてから実行してください。";
    debugQuizJson("JSON.parse", error, "error");
    return { data: null, error: formatPasteFailure(error, "JSON.parse") };
  }
  try {
    const data = JSON.parse(trimmed);
    debugQuizJson("JSON.parse", "ok");
    return { data };
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    const error = `JSON の構文が不正です: ${detail}`;
    debugQuizJson("JSON.parse", error, "error");
    return { data: null, error: formatPasteFailure(error, "JSON.parse") };
  }
}

/**
 * 貼り付け JSON の欠落フィールドをエディタ向けに補完（ranks / target は任意）
 * @param {unknown} data
 * @param {{ scrollSlug?: string }} [opts]
 */
export function normalizeQuizPasteData(data, opts = {}) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const root = /** @type {Record<string, unknown>} */ ({ ...data });
  const scrollSlug = String(opts.scrollSlug ?? "").trim();

  if (
    (!root.titleen || typeof root.titleen !== "string" || !String(root.titleen).trim()) &&
    scrollSlug
  ) {
    root.titleen = scrollSlug;
  }
  if (!root.status || typeof root.status !== "string") {
    root.status = "draft";
  }
  if (
    (!root.id || typeof root.id !== "string" || !String(root.id).trim()) &&
    typeof root.titleen === "string" &&
    root.titleen.trim()
  ) {
    const safe = root.titleen.trim().replace(/[^a-zA-Z0-9_-]+/g, "-");
    root.id = safe ? `${safe}-quiz` : "new-quiz";
  }

  if (Array.isArray(root.questions)) {
    root.questions = root.questions.map((q, i) => {
      if (!q || typeof q !== "object") return q;
      const row = /** @type {Record<string, unknown>} */ ({ ...q });
      if (!row.id || typeof row.id !== "string") {
        row.id = `q${i + 1}`;
      }
      if (typeof row.order !== "number") {
        row.order = i + 1;
      }
      const choices = row.choices ?? row.options;
      if (Array.isArray(choices) && choices.length >= 2) {
        const hasCorrect =
          typeof row.correctIndex === "number" ||
          typeof row.answer === "number" ||
          typeof row.correctAnswer === "number" ||
          typeof row.correctAnswer === "string";
        if (!hasCorrect) {
          row.correctIndex = 0;
        }
      }
      return row;
    });
  }

  debugQuizJson("normalize", {
    titleen: root.titleen,
    id: root.id,
    questionCount: Array.isArray(root.questions) ? root.questions.length : null,
  });
  return root;
}

/**
 * @param {unknown} data
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateQuizPasteStructure(data) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, errors: ["ルートはオブジェクト（クイズ定義）である必要があります。"] };
  }

  const root = /** @type {Record<string, unknown>} */ (data);
  const questions = root.questions;

  if (!Array.isArray(questions)) {
    errors.push("`questions` は配列である必要があります。");
    return { ok: false, errors };
  }
  if (questions.length === 0) {
    errors.push("`questions` に少なくとも 1 件の設問が必要です。");
    return { ok: false, errors };
  }

  questions.forEach((q, i) => {
    const label = `設問 ${i + 1}`;
    if (!q || typeof q !== "object") {
      errors.push(`${label}: オブジェクトである必要があります。`);
      return;
    }
    const row = /** @type {Record<string, unknown>} */ (q);
    const promptJa = row.promptJa ?? row.questionJa;
    const promptEn = row.promptEn ?? row.questionEn;
    if (!String(promptJa ?? "").trim() && !String(promptEn ?? "").trim()) {
      errors.push(
        `${label}: promptJa / questionJa または promptEn / questionEn のいずれかが必要です。`,
      );
    }
    const choices = row.choices ?? row.options;
    if (!Array.isArray(choices) || choices.length < 2) {
      errors.push(`${label}: 選択肢（choices / options）が 2 件以上必要です。`);
    }
  });

  if (root.id !== undefined && typeof root.id !== "string") {
    errors.push("`id` は文字列である必要があります。");
  }
  if (root.titleen !== undefined && typeof root.titleen !== "string") {
    errors.push("`titleen` は文字列である必要があります。");
  }

  return { ok: errors.length === 0, errors };
}

/**
 * @param {ReturnType<typeof quizToEditorState>} editor
 * @param {unknown} data
 * @param {{ scrollSlug?: string }} [opts]
 */
export function mergePastedJsonIntoEditor(editor, data, opts = {}) {
  const root = /** @type {Record<string, unknown>} */ (data);
  const questionsRaw = /** @type {import("@/types/quiz").QuizQuestionItem[]} */ (
    root.questions
  );
  const questions = questionsRaw.map((q, i) => questionToEditorShape(q, i + 1));

  const pastedTitleen =
    typeof root.titleen === "string" ? root.titleen.trim() : "";
  const scrollSlug = opts.scrollSlug ?? editor.titleen;

  const next = {
    ...editor,
    questions,
  };

  if (typeof root.id === "string" && root.id.trim()) {
    next.quizId = root.id.trim();
  }
  if (typeof root.titleJa === "string") next.titleJa = root.titleJa;
  if (typeof root.titleEn === "string") next.titleEn = root.titleEn;
  if (typeof root.status === "string") next.status = root.status;
  if (typeof root.publishAt === "string") {
    next.publishAtLocal = isoToDatetimeLocal(root.publishAt);
  } else if (root.publishAt === null || root.publishAt === undefined) {
    /* keep editor.publishAtLocal */
  }

  if (pastedTitleen) {
    next.titleen = pastedTitleen;
  } else if (!next.titleen && scrollSlug) {
    next.titleen = scrollSlug;
  }

  /** @type {{ ok: true, editor: typeof next, syncedTitleen?: string }} */
  const result = { ok: true, editor: next };
  if (pastedTitleen && scrollSlug && pastedTitleen !== scrollSlug) {
    result.syncedTitleen = pastedTitleen;
    debugQuizJson("merge", {
      syncedTitleen: pastedTitleen,
      previousScroll: scrollSlug,
    });
  }

  return result;
}

/**
 * @param {ReturnType<typeof quizToEditorState>} editor
 * @param {string} rawText
 * @param {{ scrollSlug?: string }} [opts]
 * @returns {{ ok: boolean, editor?: ReturnType<typeof quizToEditorState>, error?: string, stage?: string }}
 */
export function applyQuizPasteJson(editor, rawText, opts = {}) {
  const { data, error } = parseQuizPasteJson(rawText);
  if (error) return { ok: false, error, stage: "JSON.parse" };
  const normalized = normalizeQuizPasteData(data, opts);
  const validation = validateQuizPasteStructure(normalized);
  if (!validation.ok) {
    const reason = validation.errors.join(" / ");
    debugQuizJson("schema", { errors: validation.errors }, "error");
    return {
      ok: false,
      error: formatPasteFailure(reason, "schema"),
      stage: "schema",
    };
  }
  const merged = mergePastedJsonIntoEditor(editor, normalized, opts);
  if (!merged.ok) {
    return merged;
  }
  debugQuizJson("merge", "ok");
  return merged;
}