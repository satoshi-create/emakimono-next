import { useCallback, useEffect, useState } from "react";
import { getAllHubPages } from "@/libs/hubPages";
import {
  apiHeaders,
  normalizeBoards,
} from "@/libs/dev/publicBoards/boardApi";
import {
  parseBoardMeta,
  serializeBoardDescription,
} from "@/libs/dev/publicBoards/boardMeta";

export function useDevPublicBoards() {
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [description, setDescription] = useState("");
  const [odaiPrompt, setOdaiPrompt] = useState("");
  const [odaiMode, setOdaiMode] = useState("coop");
  const [odaiOnePerUser, setOdaiOnePerUser] = useState(false);
  const [relatedHubSlugs, setRelatedHubSlugs] = useState([]);
  const [hubPick, setHubPick] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [togglingId, setTogglingId] = useState("");
  const [reorderingId, setReorderingId] = useState("");
  const allHubs = getAllHubPages();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadBoards = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/board?includeUnlisted=1", {
        headers: apiHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      setBoards(normalizeBoards(data));
    } catch (e) {
      setError(e.message || "一覧の取得に失敗しました");
      setBoards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoards();
  }, [loadBoards]);

  const resetCreateForm = useCallback(() => {
    setTitle("");
    setTitleEn("");
    setDescription("");
    setOdaiPrompt("");
    setOdaiMode("coop");
    setOdaiOnePerUser(false);
    setRelatedHubSlugs([]);
    setHubPick("");
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      const trimmedTitle = title.trim();
      if (!trimmedTitle) {
        setError("テーマ名は必須です");
        return;
      }
      setSubmitting(true);
      setError("");
      try {
        const res = await fetch("/api/board", {
          method: "POST",
          headers: apiHeaders(true),
          body: JSON.stringify({
            title: trimmedTitle,
            description: serializeBoardDescription(
              description.trim(),
              {
                prompt: odaiPrompt,
                mode: odaiMode,
                targetCount: 0,
                onePerUser: odaiOnePerUser,
                title_en: titleEn.trim(),
              },
              relatedHubSlugs
            ),
            visibility: "public",
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        resetCreateForm();
        await loadBoards();
      } catch (err) {
        setError(err.message || "作成に失敗しました");
      } finally {
        setSubmitting(false);
      }
    },
    [
      title,
      titleEn,
      description,
      odaiPrompt,
      odaiMode,
      odaiOnePerUser,
      relatedHubSlugs,
      loadBoards,
      resetCreateForm,
    ]
  );

  const handleMoveBoard = useCallback(
    async (index, direction) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= boards.length) return;

      const nextList = [...boards];
      const [moved] = nextList.splice(index, 1);
      nextList.splice(targetIndex, 0, moved);

      setReorderingId(moved.id);
      setError("");
      try {
        const updatedList = nextList.map((b, idx) => {
          const meta = parseBoardMeta(b.description);
          const nextDesc = serializeBoardDescription(
            meta.cleanDescription,
            { ...(meta.odai || {}), sortOrder: idx + 1 },
            meta.relatedHubSlugs
          );
          return { ...b, description: nextDesc };
        });

        await Promise.all(
          updatedList.map(async (b, idx) => {
            if (b.description === nextList[idx].description) return;
            const res = await fetch(`/api/board/${encodeURIComponent(b.id)}`, {
              method: "PATCH",
              headers: apiHeaders(true),
              body: JSON.stringify({ description: b.description }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(data.error || data.message || `HTTP ${res.status}`);
            }
          })
        );

        setBoards(updatedList);
      } catch (err) {
        setError(err.message || "並び順の変更に失敗しました");
      } finally {
        setReorderingId("");
      }
    },
    [boards]
  );

  const handleToggleVisibility = useCallback(async (board) => {
    const nextVisibility = board.visibility === "public" ? "unlisted" : "public";
    setTogglingId(board.id);
    setError("");
    try {
      const res = await fetch(`/api/board/${encodeURIComponent(board.id)}`, {
        method: "PATCH",
        headers: apiHeaders(true),
        body: JSON.stringify({ visibility: nextVisibility }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      setBoards((prev) =>
        prev.map((b) => (b.id === board.id ? { ...b, visibility: nextVisibility } : b))
      );
    } catch (err) {
      setError(err.message || "公開状態の切り替えに失敗しました");
    } finally {
      setTogglingId("");
    }
  }, []);

  const handleDeleteBoard = useCallback(async (board) => {
    const label = board.title || board.id;
    if (
      !window.confirm(
        `「${label}」をデータベースから完全削除しますか？カードも含め復元できなくなります。`
      )
    ) {
      return;
    }
    setDeletingId(board.id);
    setError("");
    try {
      const res = await fetch(`/api/board/${encodeURIComponent(board.id)}`, {
        method: "DELETE",
        headers: apiHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      setBoards((prev) => prev.filter((b) => b.id !== board.id));
    } catch (err) {
      setError(err.message || "削除に失敗しました");
    } finally {
      setDeletingId("");
    }
  }, []);

  const addRelatedHub = useCallback(() => {
    if (!hubPick || relatedHubSlugs.includes(hubPick)) return;
    setRelatedHubSlugs((prev) => [...prev, hubPick]);
    setHubPick("");
  }, [hubPick, relatedHubSlugs]);

  const removeRelatedHub = useCallback((slug) => {
    setRelatedHubSlugs((prev) => prev.filter((s) => s !== slug));
  }, []);

  return {
    allHubs,
    boards,
    loading,
    error,
    submitting,
    deletingId,
    togglingId,
    reorderingId,
    createForm: {
      title,
      setTitle,
      titleEn,
      setTitleEn,
      description,
      setDescription,
      odaiPrompt,
      setOdaiPrompt,
      odaiMode,
      setOdaiMode,
      odaiOnePerUser,
      setOdaiOnePerUser,
      relatedHubSlugs,
      hubPick,
      setHubPick,
      addRelatedHub,
      removeRelatedHub,
    },
    handleSubmit,
    handleMoveBoard,
    handleToggleVisibility,
    handleDeleteBoard,
  };
}