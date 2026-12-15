import { formatUploadTimestamp } from "@/libs/dev/uploadScroll/yamlValidator";

export function UploadResultBanner({
  lastSuccessResult,
  onDismiss,
  onCopyUrl,
  urlCopyMessage,
}) {
  if (!lastSuccessResult) return null;

  return (
    <section
      className="relative mb-5 px-[18px] py-4 rounded-none border border-green-300 bg-emerald-50 text-emerald-800"
      aria-live="polite"
    >
      <button
        type="button"
        aria-label="完了バナーを閉じる"
        onClick={onDismiss}
        className="absolute top-2.5 right-3 border-0 bg-transparent text-emerald-700 text-xl leading-none cursor-pointer p-1"
      >
        ×
      </button>
      <p className="mt-0 mb-2.5 text-[13px] font-bold">
        <span className="inline-block px-2 py-[3px] rounded-none bg-emerald-600 text-white mr-2">
          {lastSuccessResult.mode === "local"
            ? "[ローカル先行検証完了（R2未アップロード）]"
            : "[Cloudflare R2 本番同期完了]"}
        </span>
      </p>
      <p className="mt-0 mb-1.5 text-sm font-semibold">
        {lastSuccessResult.title || "（タイトル未設定）"}
      </p>
      <p className="mt-0 mb-2.5 text-[13px] text-emerald-700">
        titleen: <code className="[font-family:monospace]">{lastSuccessResult.titleen || "—"}</code>
        {" · "}
        実行: {formatUploadTimestamp(lastSuccessResult.timestamp)}
      </p>
      {lastSuccessResult.viewerUrl ? (
        <div className="mb-2.5">
          <p className="mt-0 mb-1.5 text-xs font-semibold text-emerald-800">
            同期先 URL
          </p>
          <p className="mt-0 mb-2 text-[13px] [font-family:monospace] break-all">
            {lastSuccessResult.viewerUrl}
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <a
              href={
                lastSuccessResult.viewerUrl.startsWith("/")
                  ? lastSuccessResult.viewerUrl
                  : lastSuccessResult.viewerUrl
              }
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-semibold text-emerald-700 underline"
            >
              作品ページを開く（別タブ）
            </a>
            <button
              type="button"
              className="bg-white text-slate-700 border border-slate-300 rounded-none px-3 py-1.5 text-[13px] font-medium cursor-pointer"
              onClick={() => onCopyUrl(lastSuccessResult.viewerUrl)}
            >
              URLをコピー
            </button>
            {urlCopyMessage ? (
              <span className="text-xs text-emerald-600">{urlCopyMessage}</span>
            ) : null}
          </div>
        </div>
      ) : null}
      {lastSuccessResult.mode === "local" ? (
        <p className="m-0 text-[13px] leading-[1.55] text-emerald-700">
          ローカル表示に問題がなければ、下の「② Cloudflare R2 へ本番アップロード ＆ 同期」を実行してください。
        </p>
      ) : null}
    </section>
  );
}
