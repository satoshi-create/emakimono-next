import { useEffect, useRef, useState } from "react";

function renderSharpenedPreview(img, canvas, percent, zoom) {
  if (!img || !canvas) return;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${Math.round(w * zoom)}px`;
  canvas.style.height = `${Math.round(h * zoom)}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(img, 0, 0, w, h);
  const amount = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  if (amount <= 0 || w < 3 || h < 3) return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const copy = new Uint8ClampedArray(src);
  const strength = amount * 1.2;
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = (row + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const blur =
          (copy[((row - w) + (x - 1)) * 4 + c] +
            2 * copy[((row - w) + x) * 4 + c] +
            copy[((row - w) + (x + 1)) * 4 + c] +
            2 * copy[(row + (x - 1)) * 4 + c] +
            4 * center +
            2 * copy[(row + (x + 1)) * 4 + c] +
            copy[((row + w) + (x - 1)) * 4 + c] +
            2 * copy[((row + w) + x) * 4 + c] +
            copy[((row + w) + (x + 1)) * 4 + c]) /
          16;
        src[idx + c] = center + (center - blur) * strength;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

const btnSmallClass =
  "bg-slate-200 text-slate-700 border-0 rounded-none px-2 py-1 text-[11px]";
const btnSmallStateClass = (disabled) =>
  disabled ? "opacity-[0.35] cursor-not-allowed" : "cursor-pointer";
const btnDangerClass =
  "bg-red-100 text-red-700 border-0 rounded-none px-2 py-1 text-[11px] cursor-pointer";

export function ThumbCard({ nn, item, index, total, onMove, onRemove, rtl }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [testSharpen, setTestSharpen] = useState(0);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!modalOpen) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      renderSharpenedPreview(img, canvasRef.current, testSharpen, zoom);
    };
    img.src = item.preview;
  }, [modalOpen, item.preview]);

  useEffect(() => {
    if (!modalOpen || !imgRef.current) return;
    renderSharpenedPreview(imgRef.current, canvasRef.current, testSharpen, zoom);
  }, [modalOpen, testSharpen, zoom]);

  return (
    <>
      <div className="w-[240px] shrink-0 border border-slate-200 rounded-none p-2 bg-white flex flex-col justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.preview}
          alt=""
          onClick={() => {
            setTestSharpen(0);
            setZoom(1);
            setModalOpen(true);
          }}
          title="クリックして拡大・シャープネス確認"
          className="block mb-2 w-full h-auto max-h-[220px] rounded-none object-contain bg-slate-50 cursor-zoom-in"
        />
        <p className="m-0 text-center text-xs [font-family:monospace] text-[#1e3a5f]">
          {nn}
          {rtl ? " · RTL表示" : ""}
        </p>
        <div className="mt-2 flex justify-center gap-1">
          <button
            type="button"
            className={`${btnSmallClass} ${btnSmallStateClass(index === 0)}`}
            disabled={index === 0}
            onClick={() => onMove(index, -1)}
            title={rtl ? "右へ（序盤へ）" : "前へ"}
          >
            ↑
          </button>
          <button
            type="button"
            className={`${btnSmallClass} ${btnSmallStateClass(index === total - 1)}`}
            disabled={index === total - 1}
            onClick={() => onMove(index, 1)}
            title={rtl ? "左へ（終盤へ）" : "後ろへ"}
          >
            ↓
          </button>
          <button type="button" className={btnDangerClass} onClick={() => onRemove(index)}>
            ×
          </button>
        </div>
      </div>

      {modalOpen ? (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-[9999] bg-slate-900/[0.85] flex flex-col p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-none px-4 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-4"
          >
            <strong className="text-sm text-slate-900">
              プレビュー確認: {nn}（クリック・スクロールで細部確認）
            </strong>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-[13px] text-slate-700">
                表示倍率:
                {[0.5, 1, 1.5, 2].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`border-0 rounded-none px-2 py-1 text-[11px] cursor-pointer font-bold ${
                      zoom === z ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {Math.round(z * 100)}%
                  </button>
                ))}
              </label>
              <label className="flex items-center gap-2 text-[13px] text-slate-700">
                追加シャープネス確認:
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={testSharpen}
                  onChange={(e) => setTestSharpen(Number(e.target.value))}
                />
                <span className="[font-family:monospace] min-w-[42px]">+{testSharpen}%</span>
              </label>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="bg-red-100 text-red-700 border-0 rounded-none px-3 py-1.5 text-[13px] font-bold cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 overflow-auto bg-slate-800 rounded-none flex justify-center items-start p-6"
          >
            <canvas
              ref={canvasRef}
              className="block shadow-[0_4px_24px_rgba(0,0,0,0.5)]"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

export default ThumbCard;
