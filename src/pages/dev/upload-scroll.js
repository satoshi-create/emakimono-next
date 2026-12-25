import Head from "next/head";
import Link from "next/link";
import { useRef, useState } from "react";
import { useScrollFormState } from "@/hooks/dev/useScrollFormState";
import { useScrollSlicer } from "@/hooks/dev/useScrollSlicer";
import { useScrollUploadSubmit } from "@/hooks/dev/useScrollUploadSubmit";
import { YamlConfigSection } from "@/components/dev/uploadScroll/YamlConfigSection";
import { AutoSlicePanel } from "@/components/dev/uploadScroll/AutoSlicePanel";
import { SliceChecklistPanel } from "@/components/dev/uploadScroll/SliceChecklistPanel";
import { WorkflowTimeline } from "@/components/dev/uploadScroll/WorkflowTimeline";
import { ThumbCard } from "@/components/dev/uploadScroll/ThumbCard";
import { UploadResultBanner } from "@/components/dev/uploadScroll/UploadResultBanner";

const btnSecondaryBase =
  "bg-white text-slate-700 border border-slate-300 rounded-none px-5 py-2.5 text-sm font-medium";
const btnPrimaryBase =
  "bg-[#1e3a5f] text-white border-0 rounded-none px-5 py-2.5 text-sm font-semibold";
const btnStateClass = (disabled) =>
  disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer";

function DevUploadScrollPage() {
  const setResultLogRef = useRef(() => {});

  const {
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
    imageItems,
    setImageItems,
    rtlPreview,
    setRtlPreview,
    previewOrder,
    addFiles,
    removeImage,
    moveImage,
    knownEraens,
    addEraen,
    originalStructureEnabled,
    setOriginalStructureEnabled,
    originalStructureYaml,
    setOriginalStructureYaml,
    aiSourceUrls,
    setAiSourceUrls,
  } = useScrollFormState((payload) => setResultLogRef.current(payload));

  const clearAllNumberedImages = () => {
    const count = imageItems.length;
    if (count === 0) return;
    if (!window.confirm(`連番リストの全 ${count} 枚の画像を削除しますか？`)) return;
    setImageItems((prev) => {
      prev.forEach((item) => {
        if (item?.preview) URL.revokeObjectURL(item.preview);
      });
      return [];
    });
  };

  const slicer = useScrollSlicer({ yamlScrollId, imageItems, setImageItems });
  const { setIsRtlSlice } = slicer;

  const {
    isSubmitting,
    resultLog,
    setResultLog,
    lastSuccessResult,
    urlCopyMessage,
    dismissLastSuccessResult,
    copyViewerUrl,
    submitUpload,
  } = useScrollUploadSubmit({
    rawYaml,
    yamlScrollId,
    yamlTitleen,
    imageItems,
    originalStructureEnabled,
    originalStructureYaml,
    highResMode: slicer.isHighResSlice,
  });

  setResultLogRef.current = setResultLog;

  const [isImageDragging, setIsImageDragging] = useState(false);
  const imageDragCounterRef = useRef(0);
  const fileInputRef = useRef(null);

  const savedLocalScrollId =
    lastSuccessResult?.ok && lastSuccessResult?.mode === "local"
      ? (lastSuccessResult.scrollId || lastSuccessResult.titleen || "").trim()
      : "";
  const canPreflight = rawYaml.trim().length > 0 && !isSubmitting;
  const canFullRun =
    canPreflight && liveValidation.errors.length === 0 && !isSubmitting;
  const canR2Run =
    canFullRun ||
    (!rawYaml.trim() && Boolean(savedLocalScrollId) && !isSubmitting);

  return (
    <>
      <Head>
        <title>Dev — Scroll Upload</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className="min-h-screen bg-slate-100 text-slate-900 [font-family:system-ui,-apple-system,'Segoe_UI',Roboto,sans-serif] text-[15px] leading-[1.5]">
        <div className="max-w-[1100px] mx-auto p-6">
          <Link href="/dev">
            <a className="inline-block mb-3 text-sm text-blue-600 underline">← Dev ハブへ戻る</a>
          </Link>

          <header className="mb-6 pb-4 border-b border-slate-200">
            <h1 className="m-0 text-2xl font-bold text-[#1e3a5f]">絵巻一発登録（開発専用）</h1>
            <p className="mt-2 mb-0 text-sm text-slate-500">
              Step 1: Figma 加工・書き出し → Step 2: 連番画像・自動スライス生成 → Step 3: scroll_config.yaml 作成・確認 → Step 4: 同期実行（development のみ）
            </p>
          </header>

          <WorkflowTimeline />
          <SliceChecklistPanel />

          <UploadResultBanner
            lastSuccessResult={lastSuccessResult}
            onDismiss={dismissLastSuccessResult}
            onCopyUrl={copyViewerUrl}
            urlCopyMessage={urlCopyMessage}
          />

          <section
            id="numbered-images-section"
            className="border border-slate-200 rounded-none p-5 mb-5 bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="m-0 text-lg font-semibold text-slate-700">Step 2: 連番画像・自動スライス生成（{String(imageItems.length).padStart(2, "0")} 枚）</h2>
              <div className="flex items-center gap-1.5 text-[13px]">
                <span className="text-slate-600 mr-1">進行方向:</span>
                {[
                  { dir: "rtl", label: "RTL（右→左）", isRtl: true },
                  { dir: "ltr", label: "LTR（左→右）", isRtl: false },
                ].map((opt) => {
                  const active = rtlPreview === opt.isRtl;
                  return (
                    <button
                      key={opt.dir}
                      type="button"
                      onClick={() => {
                        setRtlPreview(opt.isRtl);
                        setIsRtlSlice(opt.isRtl);
                        setRawYaml((prev) => {
                          if (!prev) return prev;
                          if (/^\s*reading_direction\s*:/m.test(prev)) {
                            return prev.replace(
                              /^(\s*reading_direction\s*:).*$/m,
                              `$1 ${opt.dir}`
                            );
                          }
                          return prev.replace(
                            /^(metadata:\s*\r?\n)/m,
                            `$1  reading_direction: ${opt.dir}\n`
                          );
                        });
                      }}
                      className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                        active
                          ? "border-slate-900 bg-slate-900 text-white font-semibold"
                          : "border-slate-300 bg-white text-slate-600 font-normal"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="mt-0 mb-4 text-[13px] text-slate-500 leading-[1.6]">
              ※既に scrolls/&#123;scroll_id&#125;/images/ に画像がある場合は、画像選択なしで YAML のみ再同期できます。
            </p>

            <AutoSlicePanel
              rtlPreview={rtlPreview}
              {...slicer}
              numberedListCount={imageItems.length}
              clearAllNumberedImages={clearAllNumberedImages}
              scrollId={yamlScrollId}
              scrollConfigTemplateYaml={
                scrollTemplates.find((t) => t.id === "_template")?.yaml ?? ""
              }
              aiSourceUrls={aiSourceUrls}
              setAiSourceUrls={setAiSourceUrls}
            />

            <div
              className={`flex flex-wrap gap-3 ${
                rtlPreview
                  ? "flex-row-reverse justify-end"
                  : "flex-row justify-start"
              }`}
            >
              {previewOrder.map((item) => {
                const index = imageItems.indexOf(item);
                const nn = String(index + 1).padStart(2, "0");
                return (
                  <ThumbCard
                    key={item.key}
                    nn={nn}
                    item={item}
                    index={index}
                    total={imageItems.length}
                    onMove={moveImage}
                    onRemove={removeImage}
                    rtl={rtlPreview}
                  />
                );
              })}
            </div>
          </section>

          <YamlConfigSection
            rawYaml={rawYaml}
            setRawYaml={setRawYaml}
            yamlFileName={yamlFileName}
            scrollTemplates={scrollTemplates}
            nextAvailableId={nextAvailableId}
            selectedTemplateId={selectedTemplateId}
            setSelectedTemplateId={setSelectedTemplateId}
            loadSelectedTemplate={loadSelectedTemplate}
            updateTemplate={updateTemplate}
            templateUpdating={templateUpdating}
            addYamlFiles={addYamlFiles}
            yamlScrollId={yamlScrollId}
            yamlTitleen={yamlTitleen}
            liveValidation={liveValidation}
            effectiveImageCount={effectiveImageCount}
            applyImageCountToYamlScenes={applyImageCountToYamlScenes}
            isRtlSlice={slicer.isRtlSlice}
            knownEraens={knownEraens}
            addEraen={addEraen}
            originalStructureEnabled={originalStructureEnabled}
            setOriginalStructureEnabled={setOriginalStructureEnabled}
            originalStructureYaml={originalStructureYaml}
            setOriginalStructureYaml={setOriginalStructureYaml}
          />

          <section
            id="sync-actions-section"
            className="border border-slate-200 rounded-none p-5 mb-5 bg-white"
          >
            <h2 className="mt-0 mb-4 text-lg font-semibold text-slate-700">
              Step 4: 同期実行
            </h2>
            <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!canPreflight}
              className={`${btnSecondaryBase} ${btnStateClass(!canPreflight)}`}
              onClick={() => submitUpload({ dryRun: true })}
            >
              {isSubmitting ? "実行中…" : "Preflight のみ実行（高速チェック）"}
            </button>
            <button
              type="button"
              disabled={!canFullRun}
              className={`${btnSecondaryBase} ${btnStateClass(!canFullRun)}`}
              onClick={() => submitUpload({ mode: "local" })}
              title={
                liveValidation.errors.length
                  ? "事前チェックのエラーを解消してください"
                  : undefined
              }
            >
              {isSubmitting ? "実行中…" : "① ローカル確認用同期（R2アップロードなし）"}
            </button>
            <button
              type="button"
              disabled={!canR2Run}
              className={`${btnPrimaryBase} ${btnStateClass(!canR2Run)}`}
              onClick={() =>
                submitUpload({
                  mode: "r2",
                  fallbackScrollId: !rawYaml.trim() ? savedLocalScrollId : "",
                })
              }
              title={
                rawYaml.trim() && liveValidation.errors.length
                  ? "事前チェックのエラーを解消してください"
                  : !rawYaml.trim() && savedLocalScrollId
                    ? `ローカル検証済みの「${savedLocalScrollId}」をそのまま R2 へアップロードします`
                    : undefined
              }
            >
              {isSubmitting ? "実行中…" : "② Cloudflare R2 へ本番アップロード ＆ 同期"}
            </button>
            </div>
          </section>

          {resultLog && (
            <section className="border border-slate-200 rounded-none p-5 bg-white text-sm">
              {resultLog.error && (
                <p className="mt-0 mb-3 font-semibold text-red-600">
                  エラー: {resultLog.error}
                </p>
              )}
              {resultLog.warning && (
                <p className="mt-0 mb-3 text-sm text-amber-700">{resultLog.warning}</p>
              )}
              {resultLog.ok != null && (
                <p
                  className={`mt-0 mb-3 font-semibold ${
                    resultLog.ok ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  exitCode: {resultLog.exitCode} {resultLog.dryRun ? "(dry-run)" : ""}
                </p>
              )}
              {resultLog.titleen && resultLog.ok && (
                <p className="mt-0 mb-3">
                  公開ページ:{" "}
                  <Link href={`/${resultLog.titleen}`}>
                    <a className="text-blue-600 underline">
                      /{resultLog.titleen}
                    </a>
                  </Link>
                </p>
              )}
              {resultLog.stdout && (
                <div className="mb-3">
                  <p className="mt-0 mb-1 text-xs text-slate-500">stdout</p>
                  <pre className="max-h-64 overflow-auto rounded-none bg-slate-900 text-slate-200 p-3 text-xs whitespace-pre-wrap m-0">
                    {resultLog.stdout}
                  </pre>
                </div>
              )}
              {resultLog.stderr && (
                <div>
                  <p className="mt-0 mb-1 text-xs text-slate-500">stderr</p>
                  <pre className="max-h-64 overflow-auto rounded-none bg-[#422006] text-amber-200 p-3 text-xs whitespace-pre-wrap m-0">
                    {resultLog.stderr}
                  </pre>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export default DevUploadScrollPage;

export async function getServerSideProps() {
  if (process.env.NODE_ENV !== "development") {
    return { notFound: true };
  }
  return { props: {} };
}
