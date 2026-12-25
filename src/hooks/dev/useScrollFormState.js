import { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractMetadataScalar,
  extractYamlScalar,
  syncYamlScenesWithImageCount,
  validateScrollYaml,
} from "@/libs/dev/uploadScroll/yamlValidator";
import { sortImageFilesByNaturalName } from "@/libs/dev/uploadScroll/sliceGeometry";

export function useScrollFormState(setResultLog) {
  const [rawYaml, setRawYaml] = useState("");
  const [yamlFileName, setYamlFileName] = useState("");

  const [scrollTemplates, setScrollTemplates] = useState([]);
  const [knownEraens, setKnownEraens] = useState([]);
  const [existingScrolls, setExistingScrolls] = useState([]);
  const [nextAvailableId, setNextAvailableId] = useState(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [existingImageCount, setExistingImageCount] = useState(0);

  const [imageItems, setImageItems] = useState([]);
  const [rtlPreview, setRtlPreview] = useState(true);
  const [templateUpdating, setTemplateUpdating] = useState(false);
  const [originalStructureEnabled, setOriginalStructureEnabled] = useState(false);
  const [originalStructureYaml, setOriginalStructureYaml] = useState("");
  const [aiSourceUrls, setAiSourceUrls] = useState("");

  const yamlScrollId = useMemo(() => extractYamlScalar(rawYaml, "scroll_id"), [rawYaml]);
  const yamlTitleen = useMemo(() => extractMetadataScalar(rawYaml, "titleen"), [rawYaml]);

  const refreshScrollTemplates = useCallback(() => {
    return fetch("/api/dev/scroll-templates")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("fetch failed"))))
      .then((data) => {
        setScrollTemplates(Array.isArray(data.templates) ? data.templates : []);
        setExistingScrolls(Array.isArray(data.existingScrolls) ? data.existingScrolls : []);
        if (data.nextAvailableId != null) setNextAvailableId(data.nextAvailableId);
        return data;
      });
  }, []);

  useEffect(() => {
    refreshScrollTemplates().catch(() => {});
  }, [refreshScrollTemplates]);

  useEffect(() => {
    fetch("/api/dev/eraen")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.eraens)) setKnownEraens(data.eraens);
      })
      .catch(() => {});
  }, []);

  const addEraen = useCallback(async (code) => {
    try {
      const r = await fetch("/api/dev/eraen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        return { ok: false, error: data.error || "eraen の追加に失敗しました" };
      }
      if (Array.isArray(data.eraens)) setKnownEraens(data.eraens);
      return { ok: true, added: Boolean(data.added) };
    } catch {
      return { ok: false, error: "eraen の追加に失敗しました" };
    }
  }, []);

  useEffect(() => {
    const sid = yamlScrollId.trim();
    if (!sid || imageItems.length > 0) return;
    fetch(`/api/dev/scroll-templates?id=${encodeURIComponent(sid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.existingImageCount === "number") {
          setExistingImageCount(data.existingImageCount);
        }
      })
      .catch(() => {});
  }, [yamlScrollId, imageItems.length]);

  const effectiveImageCount =
    imageItems.length > 0 ? imageItems.length : existingImageCount;

  const liveValidation = useMemo(
    () =>
      validateScrollYaml(rawYaml, {
        existingScrolls,
        imageCount: effectiveImageCount,
        yamlTitleen,
        knownEraens,
      }),
    [rawYaml, existingScrolls, effectiveImageCount, yamlTitleen, knownEraens]
  );

  const loadSelectedTemplate = useCallback(() => {
    if (!selectedTemplateId) return;
    const hit = scrollTemplates.find((t) => t.id === selectedTemplateId);
    if (hit?.yaml) {
      setRawYaml(hit.yaml);
      setYamlFileName(`scrolls/${selectedTemplateId}/scroll_config.yaml`);
      setExistingImageCount(0);
      if (selectedTemplateId !== "_template") {
        fetch(`/api/dev/scroll-templates?id=${encodeURIComponent(selectedTemplateId)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && typeof data.existingImageCount === "number") {
              setExistingImageCount(data.existingImageCount);
            }
          })
          .catch(() => {});
      }
      return;
    }
    fetch(`/api/dev/scroll-templates?id=${encodeURIComponent(selectedTemplateId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
      .then((data) => {
        if (data.yaml) setRawYaml(data.yaml);
        setYamlFileName(`scrolls/${selectedTemplateId}/scroll_config.yaml`);
        if (typeof data.existingImageCount === "number") {
          setExistingImageCount(data.existingImageCount);
        }
      })
      .catch(() => setResultLog({ error: "テンプレートの読み込みに失敗しました" }));
  }, [selectedTemplateId, scrollTemplates, setResultLog]);

  const updateTemplate = useCallback(() => {
    if (!selectedTemplateId || !rawYaml.trim()) return;
    const label =
      selectedTemplateId === "_template"
        ? "scrolls/_template/scroll_config.yaml"
        : `scrolls/${selectedTemplateId}/scroll_config.yaml`;
    const ok = window.confirm(
      `テキストエリアの内容でテンプレートファイルを上書き保存します。\n\n対象: ${label}\n\nよろしいですか？`
    );
    if (!ok) return;
    setTemplateUpdating(true);
    fetch("/api/dev/scroll-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId: selectedTemplateId, rawYaml }),
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error(data.error || "保存に失敗しました");
        }
        return data;
      })
      .then(() => refreshScrollTemplates())
      .then(() => {
        setYamlFileName(label);
        setResultLog({
          ok: true,
          stdout: `テンプレートを更新しました: ${label}`,
        });
      })
      .catch((err) => {
        setResultLog({
          error: err?.message || "テンプレートの更新に失敗しました",
        });
      })
      .finally(() => setTemplateUpdating(false));
  }, [selectedTemplateId, rawYaml, refreshScrollTemplates, setResultLog]);

  // 表示方向（右→左）の反転は thumbGridStyle の flexDirection: "row-reverse" に一本化し、二重反転を防ぐ
  const previewOrder = imageItems;

  const loadYamlFile = useCallback(
    (file) => {
      if (!file) return;
      const name = (file.name || "").toLowerCase();
      if (!name.endsWith(".yaml") && !name.endsWith(".yml")) return;
      const reader = new FileReader();
      reader.onload = () => {
        setRawYaml(String(reader.result ?? ""));
        setYamlFileName(file.name);
      };
      reader.onerror = () => {
        setResultLog({ error: "YAML の読み込みに失敗しました" });
      };
      reader.readAsText(file);
    },
    [setResultLog]
  );

  const addYamlFiles = useCallback(
    (fileList) => {
      const files = Array.from(fileList || []);
      const yamlFile = files.find((f) => {
        const n = (f.name || "").toLowerCase();
        return n.endsWith(".yaml") || n.endsWith(".yml");
      });
      if (yamlFile) loadYamlFile(yamlFile);
    },
    [loadYamlFile]
  );

  const addFiles = useCallback((fileList) => {
    const files = sortImageFilesByNaturalName(fileList);
    if (files.length === 0) return;
    const next = files.map((file) => ({
      key: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
    }));
    setImageItems((prev) => [...prev, ...next]);
  }, []);

  const applyImageCountToYamlScenes = useCallback(
    (isRtlOverride) => {
      if (effectiveImageCount <= 0) return;
      const existingSceneCount = (
        rawYaml.match(/^\s*-\s+(?:id|scene_id)\s*:\s*["']?\d+/gm) || []
      ).length;
      if (existingSceneCount >= 2) {
        const ok = window.confirm(
          `既存の scenes（${existingSceneCount} 件）を画像枚数 ${effectiveImageCount} 枚の scenes で上書きします。\n\nよろしいですか？`
        );
        if (!ok) return;
      }
      setRawYaml((prev) =>
        syncYamlScenesWithImageCount(
          prev,
          effectiveImageCount,
          isRtlOverride ?? rtlPreview
        )
      );
    },
    [effectiveImageCount, rawYaml, rtlPreview]
  );

  const removeImage = (index) => {
    setImageItems((prev) => {
      const item = prev[index];
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const moveImage = (index, delta) => {
    const next = index + delta;
    if (next < 0 || next >= imageItems.length) return;
    setImageItems((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  return {
    rawYaml,
    setRawYaml,
    yamlFileName,
    scrollTemplates,
    existingScrolls,
    knownEraens,
    addEraen,
    nextAvailableId,
    selectedTemplateId,
    setSelectedTemplateId,
    existingImageCount,
    setExistingImageCount,
    effectiveImageCount,
    imageItems,
    setImageItems,
    rtlPreview,
    setRtlPreview,
    yamlScrollId,
    yamlTitleen,
    liveValidation,
    loadSelectedTemplate,
    updateTemplate,
    templateUpdating,
    applyImageCountToYamlScenes,
    previewOrder,
    loadYamlFile,
    addYamlFiles,
    addFiles,
    removeImage,
    moveImage,
    originalStructureEnabled,
    setOriginalStructureEnabled,
    originalStructureYaml,
    setOriginalStructureYaml,
    aiSourceUrls,
    setAiSourceUrls,
  };
}