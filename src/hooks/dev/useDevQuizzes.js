import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEBUG_QUIZ_JSON,
  applyQuizPasteJson,
  buildSavePayload,
  createBlankQuizForScroll,
  debugQuizJson,
  newEditorQuestion,
  quizToEditorState,
} from "@/libs/dev/quizzes/quizDevForm";
import { isTypescriptQuizId } from "@/data/quiz/quizSourceRegistry";

function findQuizForScroll(quizzes, titleen) {
  if (!titleen) return null;
  return (
    quizzes.find((q) => q.titleen === titleen) ??
    quizzes.find((q) => String(q.id).includes(titleen.replace(/_/g, "-"))) ??
    null
  );
}

/** GET /api/dev/quizzes?quizId= — マージ済み定義を正とする（custom JSON は全文保存時のみ diskRecord） */
function resolveQuizDetailFromApi(data, fallback) {
  if (!data) return fallback ?? null;
  const diskRecord = data.diskRecord;
  const merged = data.quiz;
  const withQuestions = (q) =>
    q &&
    typeof q === "object" &&
    Array.isArray(q.questions) &&
    q.questions.length > 0
      ? q
      : null;
  if (data?.isCustom && withQuestions(diskRecord)) {
    return diskRecord;
  }
  return withQuestions(merged) ?? merged ?? fallback ?? null;
}

function editorStateFromQuizDetail(detail, { isCustom = false } = {}) {
  return {
    ...quizToEditorState(detail),
    isCustom,
  };
}

/** @returns {{ status: "uncreated" | "draft" | "scheduled" | "published", publishAt?: string }} */
function resolveScrollQuizCatalogStatus(quiz) {
  if (!quiz) {
    return { status: "uncreated" };
  }
  const status = quiz.status ?? "published";
  return {
    status,
    publishAt: quiz.publishAt,
  };
}

const initialEditor = quizToEditorState(null);

export function useDevQuizzes(scrolls = []) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedScrollSlug, setSelectedScrollSlug] = useState(
    () => scrolls[0]?.slug ?? "",
  );
  const [editor, setEditor] = useState(initialEditor);
  const [dirty, setDirty] = useState(false);
  const skipEditorSyncRef = useRef(false);

  const scrollBySlug = useMemo(() => {
    const map = new Map();
    for (const row of scrolls) {
      if (row?.slug) map.set(row.slug, row);
    }
    return map;
  }, [scrolls]);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dev/quizzes");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setQuizzes(Array.isArray(data.quizzes) ? data.quizzes : []);
    } catch (e) {
      setError(e.message || "クイズ一覧の取得に失敗しました");
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const loadQuizDetail = useCallback(async (quizId) => {
    if (!quizId) return null;
    const res = await fetch(
      `/api/dev/quizzes?quizId=${encodeURIComponent(quizId)}`,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  }, []);

  const syncEditorFromScroll = useCallback(
    async (slug, { forceNew = false } = {}) => {
      setError("");
      setMessage("");
      if (!slug) {
        setEditor(quizToEditorState(null));
        setDirty(false);
        return;
      }
      const row = scrollBySlug.get(slug);
      const titleJa = row?.titleJa ?? "";
      const existing = findQuizForScroll(quizzes, slug);

      if (!forceNew && existing?.id) {
        try {
          const data = await loadQuizDetail(existing.id);
          const detail = resolveQuizDetailFromApi(data, existing);
          setEditor(
            editorStateFromQuizDetail(detail, {
              isCustom: Boolean(data?.isCustom),
            }),
          );
          setDirty(false);
        } catch (e) {
          setError(e.message || "クイズの読み込みに失敗しました");
        }
        return;
      }

      const blank = createBlankQuizForScroll(slug, titleJa);
      setEditor(blank);
      setDirty(true);
    },
    [quizzes, scrollBySlug, loadQuizDetail],
  );

  useEffect(() => {
    if (scrolls.length && !selectedScrollSlug) {
      setSelectedScrollSlug(scrolls[0].slug);
    }
  }, [scrolls, selectedScrollSlug]);

  useEffect(() => {
    if (!selectedScrollSlug || loading) return;
    if (skipEditorSyncRef.current) {
      skipEditorSyncRef.current = false;
      return;
    }
    syncEditorFromScroll(selectedScrollSlug);
  }, [selectedScrollSlug, loading, quizzes, syncEditorFromScroll]);

  const patchEditor = useCallback((patch) => {
    setEditor((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }, []);

  const patchQuestion = useCallback((index, patch) => {
    setEditor((prev) => {
      const questions = [...prev.questions];
      questions[index] = { ...questions[index], ...patch };
      return { ...prev, questions };
    });
    setDirty(true);
  }, []);

  const addQuestion = useCallback(() => {
    setEditor((prev) => ({
      ...prev,
      questions: [...prev.questions, newEditorQuestion(prev.questions)],
    }));
    setDirty(true);
  }, []);

  const removeQuestion = useCallback((index) => {
    setEditor((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
    setDirty(true);
  }, []);

  const moveQuestion = useCallback((index, direction) => {
    setEditor((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.questions.length) return prev;
      const questions = [...prev.questions];
      const [item] = questions.splice(index, 1);
      questions.splice(target, 0, item);
      return {
        ...prev,
        questions: questions.map((q, i) => ({ ...q, order: i + 1 })),
      };
    });
    setDirty(true);
  }, []);

  const handleScrollChange = useCallback((slug) => {
    setSelectedScrollSlug(slug);
  }, []);

  const handleStartNewQuiz = useCallback(() => {
    if (!selectedScrollSlug) return;
    syncEditorFromScroll(selectedScrollSlug, { forceNew: true });
  }, [selectedScrollSlug, syncEditorFromScroll]);

  const persistEditor = useCallback(
    async (editorState, options = {}) => {
      const payload = buildSavePayload(editorState);
      if (!payload.id || !payload.titleen) {
        const msg = !payload.id
          ? "クイズ id が未設定です（JSON に id を含めるか、作品を選択してください）"
          : "作品 slug（titleen）が未設定です（JSON の titleen または選択中の作品が必要です）";
        debugQuizJson("client-save", { field: !payload.id ? "id" : "titleen", payload }, "error");
        setError(`保存前の検証に失敗しました: ${msg}`);
        return false;
      }
      if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
        debugQuizJson("client-save", { field: "questions" }, "error");
        setError("保存前の検証に失敗しました: questions に設問を1件以上含めてください");
        return false;
      }
      if (payload.status === "scheduled" && !payload.publishAt) {
        debugQuizJson("client-save", { field: "publishAt" }, "error");
        setError("保存前の検証に失敗しました: 予約公開（scheduled）の場合は publishAt が必要です");
        return false;
      }

      setSaving(true);
      setError("");
      setMessage("");
      try {
        const res = await fetch("/api/dev/quizzes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quiz: payload,
            custom: editorState.isCustom,
            metadataOnly: options.metadataOnly === true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const details = Array.isArray(data.details)
            ? data.details.join(" / ")
            : "";
          const base = data.error || `HTTP ${res.status}`;
          const message = details ? `${base}: ${details}` : base;
          debugQuizJson("api-save", { status: res.status, details: data.details }, "error");
          throw new Error(message);
        }
        if (DEBUG_QUIZ_JSON) {
          debugQuizJson("api-save", { quizId: data.quizId, ok: true });
        }
        setMessage("保存しました");
        setDirty(false);
        skipEditorSyncRef.current = true;
        await loadQuizzes();
        if (data.quiz) {
          setEditor(
            editorStateFromQuizDetail(data.quiz, {
              isCustom: editorState.isCustom,
            }),
          );
        }
        return true;
      } catch (e) {
        setError(e.message || "保存に失敗しました");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [loadQuizzes],
  );

  const handleSave = useCallback(async () => {
    await persistEditor(editor);
  }, [editor, persistEditor]);

  const applyPasteTitleenSync = useCallback(
    (pasteResult) => {
      const synced = pasteResult?.syncedTitleen;
      if (!synced) return;
      const inList = scrolls.some((r) => r.slug === synced);
      skipEditorSyncRef.current = true;
      setSelectedScrollSlug(synced);
      setMessage(
        inList
          ? `JSON の titleen に合わせて作品を「${synced}」に切り替えました。`
          : `JSON の titleen（${synced}）へ同期しました（作品一覧に無い slug の可能性があります）。`,
      );
    },
    [scrolls],
  );

  const handleQuickStatusSave = useCallback(async () => {
    if (!selectedScrollSlug) return false;
    const catalogQuiz = findQuizForScroll(quizzes, selectedScrollSlug);
    let editorForSave = editor.titleen
      ? editor
      : { ...editor, titleen: selectedScrollSlug };
    if (!editorForSave.quizId?.trim() && catalogQuiz?.id) {
      editorForSave = { ...editorForSave, quizId: catalogQuiz.id };
    }
    if (
      editorForSave.status === "scheduled" &&
      !String(editorForSave.publishAtLocal ?? "").trim()
    ) {
      setError("予約公開には公開日時を入力してください");
      return false;
    }
    const questionsMissing =
      !Array.isArray(editorForSave.questions) ||
      editorForSave.questions.length === 0;
    if (questionsMissing) {
      if (!catalogQuiz?.id) {
        setError(
          "クイズが未作成です。公開状態はフォームにのみ反映されます。先に JSON を保存してください。",
        );
        return false;
      }
      try {
        const data = await loadQuizDetail(catalogQuiz.id);
        const detail = resolveQuizDetailFromApi(data, catalogQuiz);
        if (
          !detail ||
          !Array.isArray(detail.questions) ||
          detail.questions.length === 0
        ) {
          setError(
            "公開状態の保存には設問付きのクイズが必要です（JSON 貼り付けまたは保存後に再試行してください）",
          );
          return false;
        }
        editorForSave = {
          ...editorStateFromQuizDetail(detail, {
            isCustom: Boolean(data?.isCustom),
          }),
          status: editorForSave.status,
          publishAtLocal: editorForSave.publishAtLocal,
        };
        setEditor(editorForSave);
      } catch (e) {
        setError(e.message || "クイズの読み込みに失敗しました");
        return false;
      }
    }
    const quizIdForPatch =
      editorForSave.quizId?.trim() || catalogQuiz?.id || "";
    const metadataOnly =
      Boolean(quizIdForPatch) && isTypescriptQuizId(quizIdForPatch);
    const ok = await persistEditor(editorForSave, { metadataOnly });
    if (ok) {
      setMessage((prev) =>
        prev?.includes("titleen")
          ? prev
          : "公開状態を保存しました（作品ページのクイズ表示に反映）",
      );
    }
    return ok;
  }, [editor, persistEditor, quizzes, loadQuizDetail, selectedScrollSlug]);

  const hasQuizForSelection = Boolean(
    findQuizForScroll(quizzes, selectedScrollSlug)?.id ||
      (editor.quizId?.trim() && editor.titleen === selectedScrollSlug),
  );

  const handleJsonPasteApply = useCallback(
    (rawText) => {
      setError("");
      setMessage("");
      const pasteResult = applyQuizPasteJson(editor, rawText, {
        scrollSlug: selectedScrollSlug,
      });
      if (!pasteResult.ok) {
        const err =
          pasteResult.error ||
          `JSON の検証に失敗しました（段階: ${pasteResult.stage ?? "unknown"}）`;
        debugQuizJson("paste-apply", { stage: pasteResult.stage, err }, "error");
        setError(err);
        return { ok: false, error: err, stage: pasteResult.stage };
      }
      setEditor(pasteResult.editor);
      setDirty(true);
      applyPasteTitleenSync(pasteResult);
      if (!pasteResult.syncedTitleen) {
        setMessage("JSON をフォームに反映しました（未保存）");
      }
      return { ok: true, editor: pasteResult.editor };
    },
    [editor, selectedScrollSlug, applyPasteTitleenSync],
  );

  const handleJsonPasteValidateAndSave = useCallback(
    async (rawText) => {
      setError("");
      setMessage("");
      const pasteResult = applyQuizPasteJson(editor, rawText, {
        scrollSlug: selectedScrollSlug,
      });
      if (!pasteResult.ok) {
        const err =
          pasteResult.error ||
          `JSON の検証に失敗しました（段階: ${pasteResult.stage ?? "unknown"}）`;
        debugQuizJson("paste-save", { stage: pasteResult.stage, err }, "error");
        setError(err);
        return { ok: false, error: err, stage: pasteResult.stage };
      }
      setEditor(pasteResult.editor);
      setDirty(true);
      applyPasteTitleenSync(pasteResult);
      const saved = await persistEditor(pasteResult.editor);
      return saved
        ? { ok: true, editor: pasteResult.editor }
        : { ok: false, error: "保存に失敗しました（上のエラー内容を確認してください）" };
    },
    [editor, persistEditor, selectedScrollSlug, applyPasteTitleenSync],
  );

  const handleDelete = useCallback(async () => {
    const id = editor.quizId?.trim();
    if (!id) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`管理用 JSON「${id}」を削除しますか？`)
    ) {
      return;
    }
    setDeleting(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/dev/quizzes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId: id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setMessage("削除しました");
      setDirty(false);
      await loadQuizzes();
      await syncEditorFromScroll(selectedScrollSlug, { forceNew: true });
    } catch (e) {
      setError(e.message || "削除に失敗しました");
    } finally {
      setDeleting(false);
    }
  }, [editor.quizId, loadQuizzes, selectedScrollSlug, syncEditorFromScroll]);

  const quizzesForList = useMemo(
    () =>
      [...quizzes].sort((a, b) =>
        String(a.titleen).localeCompare(String(b.titleen)),
      ),
    [quizzes],
  );

  const scrollQuizStatusBySlug = useMemo(() => {
    /** @type {Record<string, { status: string, publishAt?: string }>} */
    const map = {};
    for (const row of scrolls) {
      const slug = row?.slug;
      if (!slug) continue;
      const existing = findQuizForScroll(quizzes, slug);
      map[slug] = resolveScrollQuizCatalogStatus(existing);
    }
    return map;
  }, [scrolls, quizzes]);

  return {
    scrolls,
    scrollQuizStatusBySlug,
    quizzes: quizzesForList,
    loading,
    saving,
    deleting,
    error,
    message,
    selectedScrollSlug,
    editor,
    dirty,
    handleScrollChange,
    handleStartNewQuiz,
    patchEditor,
    patchQuestion,
    addQuestion,
    removeQuestion,
    moveQuestion,
    handleSave,
    handleDelete,
    handleJsonPasteApply,
    handleJsonPasteValidateAndSave,
    handleQuickStatusSave,
    hasQuizForSelection,
    loadQuizById: async (quizId) => {
      try {
        const data = await loadQuizDetail(quizId);
        const detail = resolveQuizDetailFromApi(data, data?.quiz);
        if (detail) {
          setEditor(
            editorStateFromQuizDetail(detail, {
              isCustom: Boolean(data?.isCustom),
            }),
          );
          setSelectedScrollSlug(detail.titleen ?? selectedScrollSlug);
          setDirty(false);
        }
      } catch (e) {
        setError(e.message || "読み込みに失敗しました");
      }
    },
  };
}