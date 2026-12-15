import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export const SPOT_KIND_OPTIONS = [
  "highlight",
  "character",
  "architecture",
  "ritual",
  "inscription",
  "detail",
];

export const SPOT_KIND_LABELS = {
  highlight: "見どころ",
  character: "人物・神々",
  architecture: "建築・舞台",
  ritual: "儀礼・場面",
  inscription: "詞書・銘文",
  detail: "細部・小道具",
};

export const SPOT_LOCALE_DEFS = [
  { locale: "ja", label: "日本語", nameKey: "name", descriptionKey: "description" },
  { locale: "en", label: "English", nameKey: "nameen", descriptionKey: "descriptionen" },
  { locale: "zh", label: "中文（簡体）", nameKey: "name_zh", descriptionKey: "description_zh" },
  { locale: "fr", label: "Français", nameKey: "name_fr", descriptionKey: "description_fr" },
  { locale: "es", label: "Español", nameKey: "name_es", descriptionKey: "description_es" },
  { locale: "ko", label: "한국어", nameKey: "name_ko", descriptionKey: "description_ko" },
];

function isNumericInput(value) {
  const text = String(value ?? "").trim();
  return text !== "" && Number.isFinite(Number(text));
}

function spotToDraft(spot) {
  const isPanorama = spot?.scope === "panorama";
  const draft = {
    id: spot?.id || "",
    kind: spot?.kind || "highlight",
    sliceIndex: Number.isInteger(spot?.sliceIndex) ? spot.sliceIndex : null,
    targetSliceIndex: Number.isInteger(spot?.sliceIndex) ? spot.sliceIndex : "",
    sliceImageName: spot?.sliceImageName || "",
    x: spot?.x != null ? String(spot.x) : "",
    y: spot?.y != null ? String(spot.y) : "",
    scope: isPanorama ? "panorama" : "slice",
  };
  for (const def of SPOT_LOCALE_DEFS) {
    draft[def.nameKey] = spot?.names?.[def.locale] || spot?.[def.nameKey] || "";
    draft[def.descriptionKey] =
      spot?.descriptions?.[def.locale] || spot?.[def.descriptionKey] || "";
  }
  return draft;
}

export function computeWorkLocaleStats(work) {
  const spots = Array.isArray(work?.spots) ? work.spots : [];
  const spotCount = spots.length;
  if (!spotCount) {
    return { spotCount: 0, filled: 0, total: 0, percent: 0, completeLocales: 0 };
  }
  let filled = 0;
  let completeLocales = 0;
  for (const def of SPOT_LOCALE_DEFS) {
    const localeCount = spots.filter((spot) => {
      const value = spot?.names?.[def.locale] ?? spot?.[def.nameKey] ?? "";
      return typeof value === "string" && value.trim() !== "";
    }).length;
    filled += localeCount;
    if (localeCount === spotCount) completeLocales += 1;
  }
  const total = spotCount * SPOT_LOCALE_DEFS.length;
  return {
    spotCount,
    filled,
    total,
    percent: Math.round((filled / total) * 100),
    completeLocales,
  };
}

export function computeWorksLocaleStats(works) {
  let filled = 0;
  let total = 0;
  for (const work of works || []) {
    const stats = computeWorkLocaleStats(work);
    filled += stats.filled;
    total += stats.total;
  }
  return { filled, total, percent: total ? Math.round((filled / total) * 100) : 0 };
}

function apiSlugFor(work) {
  return work?.fileSlug || work?.slug || "";
}

export function validateSpotsImportArray(spotsArray) {
  if (!Array.isArray(spotsArray) || spotsArray.length === 0) {
    return { ok: false, error: "spots 配列を1件以上含めてください" };
  }
  const spots = [];
  for (let index = 0; index < spotsArray.length; index += 1) {
    const label = `spots[${index}]`;
    const raw = spotsArray[index];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: `${label}: オブジェクトではありません` };
    }
    const sliceIndex = Number(raw.sliceIndex);
    if (!Number.isInteger(sliceIndex) || sliceIndex < 0) {
      return {
        ok: false,
        error: `${label}: sliceIndex は 0 以上の整数で指定してください`,
      };
    }
    const kind = typeof raw.kind === "string" ? raw.kind.trim() : "";
    if (!SPOT_KIND_OPTIONS.includes(kind)) {
      return {
        ok: false,
        error: `${label}: kind は ${SPOT_KIND_OPTIONS.join(" / ")} のいずれかで指定してください`,
      };
    }
    const x = Number(raw.x);
    const y = Number(raw.y);
    if (!Number.isFinite(x) || x < 0 || x > 100) {
      return { ok: false, error: `${label}: x は 0〜100 の数値で指定してください` };
    }
    if (!Number.isFinite(y) || y < 0 || y > 100) {
      return { ok: false, error: `${label}: y は 0〜100 の数値で指定してください` };
    }
    const spot = { sliceIndex, kind, x, y };
    for (const def of SPOT_LOCALE_DEFS) {
      const nameValue =
        typeof raw[def.nameKey] === "string" ? raw[def.nameKey].trim() : "";
      const descriptionValue =
        typeof raw[def.descriptionKey] === "string"
          ? raw[def.descriptionKey].trim()
          : "";
      if (nameValue) spot[def.nameKey] = nameValue;
      if (descriptionValue) spot[def.descriptionKey] = descriptionValue;
    }
    if (!spot.name) {
      return { ok: false, error: `${label}: name（日本語名）は必須です` };
    }
    spots.push(spot);
  }
  return { ok: true, spots };
}

function buildSpotUpdatePayload(spot, work) {
  const hasSliceSelection =
    spot.targetSliceIndex !== "" && spot.targetSliceIndex != null;
  const targetSliceValue = Number(spot.targetSliceIndex);
  const matchedTargetSlice = hasSliceSelection
    ? (work?.slices || []).find((slice) => slice.sliceIndex === targetSliceValue) || null
    : null;

  const payload = {
    spotId: spot.id,
    x: Number(spot.x),
    y: Number(spot.y),
    kind: spot.kind,
  };

  if (Number.isInteger(spot.sliceIndex)) payload.sliceIndex = spot.sliceIndex;
  if (spot.sliceImageName) payload.sliceImageName = spot.sliceImageName;

  if (hasSliceSelection && matchedTargetSlice && Number.isInteger(matchedTargetSlice.emakisIndex)) {
    payload.targetSliceIndex = matchedTargetSlice.emakisIndex;
  } else if (hasSliceSelection) {
    payload.targetSliceIndex = targetSliceValue;
  }

  for (const def of SPOT_LOCALE_DEFS) {
    payload[def.nameKey] = spot[def.nameKey] ?? "";
    payload[def.descriptionKey] = spot[def.descriptionKey] ?? "";
  }
  return payload;
}

export function useDevSpots() {
  const [works, setWorks] = useState([]);
  const [summary, setSummary] = useState({
    totalWorks: 0,
    totalSlices: 0,
    totalSpots: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [typeFilter, setTypeFilter] = useState("all");
  const [registrationFilter, setRegistrationFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedSlug, setSelectedSlug] = useState("");
  const selectedSlugRef = useRef("");
  const [drafts, setDrafts] = useState([]);
  const [dirty, setDirty] = useState(false);

  const [newSpot, setNewSpot] = useState({
    sliceIndex: "0",
    kind: "highlight",
    x: "50",
    y: "50",
    name: "",
    nameen: "",
  });

  const applySelection = useCallback((slug, list) => {
    selectedSlugRef.current = slug;
    setSelectedSlug(slug);
    const work = list.find((item) => item.slug === slug);
    setDrafts(work ? work.spots.map(spotToDraft) : []);
    setDirty(false);
  }, []);

  const loadCatalog = useCallback(
    async (preferredSlug) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/dev/spots");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        const list = Array.isArray(data.works) ? data.works : [];
        setWorks(list);
        setSummary(
          data.summary || {
            totalWorks: list.length,
            totalSlices: list.reduce((sum, item) => sum + (item.sliceCount || 0), 0),
            totalSpots: list.reduce((sum, item) => sum + (item.spotCount || 0), 0),
          }
        );
        const requested =
          preferredSlug !== undefined ? preferredSlug : selectedSlugRef.current;
        const nextSlug =
          requested && list.some((item) => item.slug === requested)
            ? requested
            : list[0]?.slug || "";
        applySelection(nextSlug, list);
      } catch (err) {
        setError(err?.message || "スポット一覧の取得に失敗しました");
      } finally {
        setLoading(false);
      }
    },
    [applySelection]
  );

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const selectedWork = useMemo(
    () => works.find((work) => work.slug === selectedSlug) || null,
    [works, selectedSlug]
  );

  const workTypes = useMemo(
    () =>
      Array.from(
        new Set(works.map((work) => work.typeen).filter((value) => value))
      ).sort(),
    [works]
  );

  const filteredWorks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return works.filter((work) => {
      if (typeFilter !== "all" && (work.typeen || "") !== typeFilter) return false;
      if (registrationFilter === "registered" && !(work.spotCount > 0)) return false;
      if (registrationFilter === "unregistered" && work.spotCount > 0) return false;
      if (!query) return true;
      const haystack = [
        work.slug,
        work.fileSlug,
        work.title,
        work.titleen,
        work.title_en,
        work.type,
        work.typeen,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [works, typeFilter, registrationFilter, searchQuery]);

  const selectWork = useCallback(
    (slug) => {
      if (!slug || slug === selectedSlugRef.current) return;
      applySelection(slug, works);
      setNewSpot((prev) => ({ ...prev, sliceIndex: "0", name: "", nameen: "" }));
    },
    [applySelection, works]
  );

  const updateDraftSpot = useCallback((spotId, field, value) => {
    setDrafts((prev) =>
      prev.map((spot) => (spot.id === spotId ? { ...spot, [field]: value } : spot))
    );
    setDirty(true);
  }, []);

  const setNewSpotField = useCallback((field, value) => {
    setNewSpot((prev) => ({ ...prev, [field]: value }));
  }, []);

  const saveAll = useCallback(async () => {
    if (!selectedWork || !dirty) return;
    const invalid = drafts.some(
      (spot) => !isNumericInput(spot.x) || !isNumericInput(spot.y)
    );
    if (invalid) {
      setError("座標 x / y は数値で入力してください");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/dev/update-spot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: apiSlugFor(selectedWork),
          updates: drafts.map((spot) => buildSpotUpdatePayload(spot, selectedWork)),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      await loadCatalog(selectedWork.slug);
    } catch (err) {
      setError(err?.message || "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }, [drafts, dirty, loadCatalog, selectedWork]);

  const addSpot = useCallback(
    async (event) => {
      event?.preventDefault?.();
      if (!selectedWork) return;
      const name = String(newSpot.name || "").trim();
      if (!name) {
        setError("日本語名を入力してください");
        return;
      }
      if (!isNumericInput(newSpot.x) || !isNumericInput(newSpot.y)) {
        setError("座標 x / y は数値で入力してください");
        return;
      }
      const sliceList = selectedWork.slices || [];
      const sliceCount = sliceList.length;
      const sliceIndexNumber = Number(newSpot.sliceIndex);
      if (
        sliceCount > 0 &&
        (!Number.isInteger(sliceIndexNumber) ||
          sliceIndexNumber < 0 ||
          sliceIndexNumber >= sliceCount)
      ) {
        setError("スライス番号が不正です");
        return;
      }
      const matchedSlice =
        sliceList.find((slice) => slice.sliceIndex === sliceIndexNumber) ||
        sliceList[sliceIndexNumber] ||
        null;
      const sliceImageName =
        matchedSlice?.imageName ||
        selectedWork.sliceImages?.[sliceIndexNumber] ||
        "";

      setAdding(true);
      setError("");
      try {
        const res = await fetch("/api/dev/update-spot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: apiSlugFor(selectedWork),
            spotId: "",
            isNew: true,
            sliceIndex: sliceCount > 0 ? sliceIndexNumber : 0,
            sliceImageName: sliceImageName || undefined,
            x: Number(newSpot.x),
            y: Number(newSpot.y),
            kind: newSpot.kind,
            name,
            nameen: String(newSpot.nameen || "").trim(),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        setNewSpot((prev) => ({ ...prev, name: "", nameen: "" }));
        await loadCatalog(selectedWork.slug);
      } catch (err) {
        setError(err?.message || "スポットの追加に失敗しました");
      } finally {
        setAdding(false);
      }
    },
    [loadCatalog, newSpot, selectedWork]
  );

  const deleteSpot = useCallback(
    async (spot) => {
      if (!selectedWork || !spot?.id) return;
      const label = spot.name || spot.id;
      if (
        typeof window !== "undefined" &&
        !window.confirm(
          `スポット「${label}」を削除しますか？この操作は元に戻せません。`
        )
      ) {
        return;
      }
      setDeletingId(spot.id);
      setError("");
      try {
        const payload = {
          slug: apiSlugFor(selectedWork),
          spotId: spot.id,
          deleted: true,
        };
        if (Number.isInteger(spot.sliceIndex)) payload.sliceIndex = spot.sliceIndex;
        if (spot.sliceImageName) payload.sliceImageName = spot.sliceImageName;
        const res = await fetch("/api/dev/update-spot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        await loadCatalog(selectedWork.slug);
      } catch (err) {
        setError(err?.message || "削除に失敗しました");
      } finally {
        setDeletingId("");
      }
    },
    [loadCatalog, selectedWork]
  );

  const importSpotsJson = useCallback(
    async (slug, spotsArray) => {
      setError("");
      const validation = validateSpotsImportArray(spotsArray);
      if (!validation.ok) {
        setError(validation.error);
        return { ok: false, error: validation.error };
      }
      const targetSlug = String(slug || "").trim();
      if (!targetSlug) {
        const message = "対象作品が選択されていません";
        setError(message);
        return { ok: false, error: message };
      }
      setSaving(true);
      try {
        const res = await fetch("/api/dev/update-spot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: targetSlug,
            replaceAll: true,
            spots: validation.spots,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || data.message || `HTTP ${res.status}`);
        }
        await loadCatalog(selectedSlugRef.current);
        return {
          ok: true,
          importedCount: data.importedCount ?? validation.spots.length,
        };
      } catch (err) {
        const message = err?.message || "スポット JSON の保存に失敗しました";
        setError(message);
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [loadCatalog]
  );

  return {
    works,
    filteredWorks,
    workTypes,
    summary,
    loading,
    error,
    saving,
    adding,
    deletingId,
    filters: {
      typeFilter,
      setTypeFilter,
      registrationFilter,
      setRegistrationFilter,
      searchQuery,
      setSearchQuery,
    },
    selectedSlug,
    selectedWork,
    selectWork,
    drafts,
    dirty,
    updateDraftSpot,
    saveAll,
    newSpot,
    setNewSpotField,
    addSpot,
    deleteSpot,
    importSpotsJson,
    reload: () => loadCatalog(selectedSlugRef.current),
  };
}
