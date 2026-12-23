import { useRef, useState } from "react";

const btnSecondaryClass =
  "bg-white text-slate-700 border border-slate-300 rounded-none px-5 py-2.5 text-sm font-medium cursor-pointer";
const badgeClass =
  "text-xs font-semibold px-2.5 py-1 rounded-none bg-sky-100 text-sky-700 [font-family:monospace]";
const badgeMutedClass =
  "text-xs font-medium px-2.5 py-1 rounded-none bg-slate-100 text-slate-500 [font-family:monospace]";
const dropZoneClass = (dragging) =>
  `rounded-none min-h-[120px] flex flex-col items-center justify-center text-center px-4 py-8 mb-4 cursor-pointer border-2 border-dashed ${
    dragging ? "border-blue-500 bg-blue-50" : "border-slate-400 bg-slate-50"
  }`;

const THREE_PANEL_ORIGINAL_STRUCTURE_TEMPLATE = `originalStructure:
  type: wall-layout
  title: "配置図タイトル（日本語）"
  titleEn: "Layout title (English)"
  caption: "各区域をタップすると該当シーンへ移動します（日本語）"
  captionEn: "Tap a region to jump to the matching scene (English)"
  aspect: "16 / 10"
  regions:
    - id: panel-left
      label: "左パネル"
      labelEn: "Left panel"
      x: 2
      y: 10
      w: 30
      h: 80
      target:
        emakiIndex: 1
    - id: panel-center
      label: "中央パネル"
      labelEn: "Center panel"
      x: 34
      y: 10
      w: 32
      h: 80
      target:
        emakiIndex: 3
    - id: panel-right
      label: "右パネル"
      labelEn: "Right panel"
      x: 68
      y: 10
      w: 30
      h: 80
      target:
        emakiIndex: 5
`;

const HAS_ORIGINAL_STRUCTURE_KEY = /^\s*originalStructure\s*:/m;

export function YamlConfigSection({
  rawYaml,
  setRawYaml,
  yamlFileName,
  scrollTemplates,
  nextAvailableId,
  selectedTemplateId,
  setSelectedTemplateId,
  loadSelectedTemplate,
  updateTemplate,
  templateUpdating,
  addYamlFiles,
  yamlScrollId,
  yamlTitleen,
  liveValidation,
  effectiveImageCount,
  applyImageCountToYamlScenes,
  isRtlSlice,
  knownEraens = [],
  addEraen,
  originalStructureEnabled,
  setOriginalStructureEnabled,
  originalStructureYaml,
  setOriginalStructureYaml,
}) {
  const [isYamlDragging, setIsYamlDragging] = useState(false);
  const yamlDragCounterRef = useRef(0);
  const yamlFileInputRef = useRef(null);
  const [newEraen, setNewEraen] = useState("");
  const [eraenSubmitting, setEraenSubmitting] = useState(false);
  const [eraenMessage, setEraenMessage] = useState("");
  const hasErr = liveValidation.errors.length > 0;
  const mainYamlHasOriginalStructure =
    Boolean(rawYaml.trim()) && HAS_ORIGINAL_STRUCTURE_KEY.test(rawYaml);
  const showOriginalStructureDuplicateWarning =
    originalStructureEnabled &&
    mainYamlHasOriginalStructure &&
    originalStructureYaml.trim().length > 0;

  const submitNewEraen = async (e) => {
    e.preventDefault();
    const code = newEraen.trim();
    if (!code || !addEraen) return;
    setEraenSubmitting(true);
    setEraenMessage("");
    try {
      const result = await addEraen(code);
      if (result?.ok) {
        setNewEraen("");
        setEraenMessage(
          result.added
            ? `eraen を追加しました: ${code}`
            : `既に登録済みです: ${code}`
        );
      } else {
        setEraenMessage(result?.error || "eraen の追加に失敗しました");
      }
    } catch {
      setEraenMessage("eraen の追加に失敗しました");
    } finally {
      setEraenSubmitting(false);
    }
  };

  return (
    <section
      id="yaml-config-section"
      className="border border-slate-200 rounded-none p-5 mb-5 bg-white"
    >
      <h2 className="mt-0 mb-4 text-lg font-semibold text-slate-700">Step 3: scroll_config.yaml 作成・確認</h2>

      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <label className="text-[13px] font-semibold text-slate-600">
          テンプレートから読み込み
        </label>
        <select
          value={selectedTemplateId}
          onChange={(e) => setSelectedTemplateId(e.target.value)}
          className="min-w-[220px] text-[13px] py-2 px-2.5 rounded-none border border-slate-300 bg-white"
        >
          <option value="">— 選択 —</option>
          {scrollTemplates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.id === "_template" ? "[雛形] _template" : t.label || t.id}
              {t.id !== "_template" ? ` (${t.id})` : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btnSecondaryClass}
          disabled={!selectedTemplateId}
          onClick={loadSelectedTemplate}
        >
          読込
        </button>
        <button
          type="button"
          className={btnSecondaryClass}
          disabled={!selectedTemplateId || !rawYaml.trim() || templateUpdating}
          onClick={updateTemplate}
          title={
            !selectedTemplateId
              ? "テンプレートを選択してください"
              : !rawYaml.trim()
                ? "保存する YAML を入力してください"
                : undefined
          }
        >
          {templateUpdating ? "更新中…" : "テンプレートを更新"}
        </button>
        <button
          type="button"
          className={btnSecondaryClass}
          disabled={!rawYaml.trim() || effectiveImageCount <= 0}
          onClick={() => applyImageCountToYamlScenes(isRtlSlice)}
          title={
            !rawYaml.trim()
              ? "scenes を生成する YAML を入力してください"
              : effectiveImageCount <= 0
                ? "連番画像を追加するか、既存画像のある scroll_id を指定してください"
                : undefined
          }
        >
          画像枚数（{effectiveImageCount}枚）で scenes を自動生成
        </button>
        {nextAvailableId != null ? (
          <span className={badgeClass}>次の推奨空き ID: #{nextAvailableId}</span>
        ) : null}
        {liveValidation.overwriteMode ? (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-none bg-blue-100 text-blue-700 [font-family:monospace]">
            既存作品の上書き更新モード
          </span>
        ) : null}
      </div>

      <div className="mb-4 p-3 border border-slate-200 rounded-none bg-slate-50">
        <p className="m-0 mb-2 text-[13px] font-semibold text-slate-600">
          既知の eraen（metadata.eraen 許可リスト）
        </p>
        {knownEraens.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {knownEraens.map((code) => (
              <span key={code} className={badgeMutedClass}>
                {code}
              </span>
            ))}
          </div>
        ) : (
          <p className="m-0 mb-2 text-xs text-slate-500">既知 eraen を読み込み中…</p>
        )}
        <form onSubmit={submitNewEraen} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newEraen}
            onChange={(e) => setNewEraen(e.target.value)}
            placeholder="例: classical-greece"
            className="min-w-[200px] text-[13px] py-1.5 px-2.5 rounded-none border border-slate-300 bg-white [font-family:monospace]"
            spellCheck={false}
            aria-label="新規 eraen コード"
          />
          <button
            type="submit"
            className={btnSecondaryClass}
            disabled={!newEraen.trim() || eraenSubmitting || !addEraen}
          >
            {eraenSubmitting ? "追加中…" : "eraenを追加"}
          </button>
        </form>
        {eraenMessage ? (
          <p className="mt-2 mb-0 text-xs text-slate-600" role="status" aria-live="polite">
            {eraenMessage}
          </p>
        ) : null}
      </div>

      <div
        role="button"
        tabIndex={0}
        className={dropZoneClass(isYamlDragging)}
        onDragEnter={(e) => {
          e.preventDefault();
          yamlDragCounterRef.current += 1;
          setIsYamlDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          yamlDragCounterRef.current -= 1;
          if (yamlDragCounterRef.current <= 0) {
            yamlDragCounterRef.current = 0;
            setIsYamlDragging(false);
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          yamlDragCounterRef.current = 0;
          setIsYamlDragging(false);
          addYamlFiles(e.dataTransfer.files);
        }}
        onClick={() => yamlFileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") yamlFileInputRef.current?.click();
        }}
      >
        <p className="m-0 text-sm text-slate-700">
          scroll_config.yaml をドラッグ＆ドロップ、またはクリックで選択
        </p>
        <p className="mt-2 mb-0 text-xs text-slate-500">
          対応: .yaml / .yml
        </p>
      </div>
      <input
        ref={yamlFileInputRef}
        type="file"
        accept=".yaml,.yml,text/yaml"
        className="hidden"
        onChange={(e) => {
          addYamlFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {(yamlFileName || yamlScrollId || yamlTitleen) && (
        <div className="flex flex-wrap gap-2 mb-3">
          {yamlFileName ? <span className={badgeMutedClass}>{yamlFileName}</span> : null}
          {yamlScrollId ? (
            <span className={badgeClass}>scroll_id: {yamlScrollId}</span>
          ) : (
            <span className={badgeMutedClass}>scroll_id: —</span>
          )}
          {yamlTitleen ? (
            <span className={badgeClass}>titleen: {yamlTitleen}</span>
          ) : (
            <span className={badgeMutedClass}>titleen: —</span>
          )}
        </div>
      )}

      <textarea
        className="border border-slate-300 rounded-none p-3 w-full box-border text-[13px] min-h-[280px] resize-y bg-white text-slate-900 [font-family:monospace] leading-[1.45]"
        value={rawYaml}
        onChange={(e) => setRawYaml(e.target.value)}
        placeholder="# scroll_config.yaml の内容がここに表示されます（直接編集可）"
        spellCheck={false}
      />

      <div className="mt-4 border border-slate-200 rounded-none bg-slate-50">
        <button
          type="button"
          className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left text-[13px] font-semibold text-slate-700 bg-transparent border-0 cursor-pointer"
          onClick={() => setOriginalStructureEnabled((v) => !v)}
          aria-expanded={originalStructureEnabled}
        >
          <span>配置図（originalStructure）を登録する（任意）</span>
          <span className="text-slate-500 text-xs font-normal" aria-hidden="true">
            {originalStructureEnabled ? "▲ 閉じる" : "▼ 開く"}
          </span>
        </button>
        {originalStructureEnabled ? (
          <div className="px-3.5 pb-3.5 border-t border-slate-200">
            <p className="mt-2 mb-3 text-xs text-slate-600 leading-[1.55]">
              同期時のみメイン YAML の末尾に結合されます。テンプレート更新には含まれません。
            </p>
            {showOriginalStructureDuplicateWarning ? (
              <p className="mt-0 mb-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 py-2 px-2.5 rounded-none">
                メイン YAML に既に originalStructure があるため、送信時はオプション側の結合をスキップします。
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2 mb-2">
              <button
                type="button"
                className={btnSecondaryClass}
                onClick={() => setOriginalStructureYaml(THREE_PANEL_ORIGINAL_STRUCTURE_TEMPLATE)}
              >
                3パネル雛形を挿入
              </button>
            </div>
            <textarea
              className="border border-slate-300 rounded-none p-3 w-full box-border text-[13px] min-h-[200px] resize-y bg-white text-slate-900 [font-family:monospace] leading-[1.45]"
              value={originalStructureYaml}
              onChange={(e) => setOriginalStructureYaml(e.target.value)}
              placeholder={`originalStructure: から始めるか、type / regions 以下のみ貼り付け可`}
              spellCheck={false}
              aria-label="originalStructure YAML"
            />
          </div>
        ) : null}
      </div>

      <div
        className={`mt-3 py-3 px-3.5 rounded-none border ${
          hasErr ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"
        }`}
        aria-live="polite"
      >
        <p
          className={`mt-0 mb-2 text-[13px] font-bold ${
            liveValidation.errors.length ? "text-red-700" : "text-emerald-700"
          }`}
        >
          リアルタイム事前チェック結果 —{" "}
          {liveValidation.errors.length === 0 ? "事前チェックOK" : "要修正"}
        </p>
        {liveValidation.errors.length === 0 &&
        liveValidation.warnings.length === 0 &&
        !rawYaml.trim() ? (
          <p className="m-0 text-xs text-slate-500">
            YAML を入力または読み込むと自動検査します
          </p>
        ) : null}
        {liveValidation.errors.length > 0 ? (
          <ul className="mt-0 mb-2 pl-5 text-red-600 text-[13px]">
            {liveValidation.errors.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        ) : null}
        {liveValidation.warnings.length > 0 ? (
          <ul className="m-0 pl-5 text-yellow-600 text-[13px]">
            {liveValidation.warnings.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
