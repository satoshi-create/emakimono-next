// === AI 用 番号付きコンタクトシート ===
// スライス画像を 1 枚に並べ、左上に 1 始まりの連番バッジを描画して
// scenes[].range の判定を AI が行いやすいプレビュー JPEG を生成する

export interface SliceIndexSheetItem {
  file?: File | Blob | null;
  preview?: string;
}

export interface SliceIndexSheetOptions {
  cols?: number;
  isRtl?: boolean;
  startIndex?: number;
  scrollId?: string;
  cellWidth?: number;
  jpegQuality?: number;
}

function loadSheetImage(item: SliceIndexSheetItem): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const preview = item?.preview || "";
    const file = item?.file || null;
    const fromBlob = !preview && Boolean(file);
    const src = preview || (file ? URL.createObjectURL(file) : "");
    if (!src) {
      reject(new Error("シート化する画像がありません"));
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (fromBlob) URL.revokeObjectURL(src);
      resolve(img);
    };
    img.onerror = () => {
      if (fromBlob) URL.revokeObjectURL(src);
      reject(new Error("シート用画像の読み込みに失敗しました"));
    };
    img.src = src;
  });
}

function canvasToBlobUrl(canvas: HTMLCanvasElement, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("コンタクトシートの JPEG 生成に失敗しました"));
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      "image/jpeg",
      quality
    );
  });
}

export async function generateSliceIndexSheet(
  items: SliceIndexSheetItem[],
  options: SliceIndexSheetOptions = {}
): Promise<string> {
  const list = Array.from(items || []);
  if (list.length === 0) throw new Error("シート化する画像がありません");

  const isRtl = options.isRtl !== false;
  const startIndex = options.startIndex ?? 0;
  const total = startIndex + list.length;
  const cellWidth = Math.max(600, Math.floor(options.cellWidth ?? 1200));
  const jpegQuality = options.jpegQuality ?? 0.85;
  const gap = 16;
  const headerHeight = Math.round(cellWidth * 0.055) + 20;

  const images = await Promise.all(list.map(loadSheetImage));
  const aspectOf = (img: HTMLImageElement) =>
    img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
  const maxAspect = Math.max(...images.map(aspectOf));
  const resolveAutoCols = (count: number) => {
    if (count > 12) return 3;
    if (count > 6) return 2;
    if (count > 1 && maxAspect < 1.2) return 2;
    return 1;
  };
  const autoCols = resolveAutoCols(list.length);
  const cols =
    options.cols != null
      ? Math.max(1, Math.min(3, Math.floor(options.cols)))
      : autoCols;

  const cellHeights = images.map((img) =>
    Math.max(1, Math.round(cellWidth / aspectOf(img)))
  );
  const rowHeights: number[] = [];
  for (let i = 0; i < images.length; i += cols) {
    rowHeights.push(Math.max(...cellHeights.slice(i, i + cols)));
  }

  const sheetWidth = gap + cols * (cellWidth + gap);
  const bodyHeight =
    gap + rowHeights.reduce((sum, h) => sum + h + gap, 0);
  const canvas = document.createElement("canvas");
  canvas.width = sheetWidth;
  canvas.height = headerHeight + bodyHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas が利用できません");

  // 背景
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // ヘッダー帯（scroll_id / 総枚数 / 進行方向）
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, headerHeight);
  const headerFontSize = Math.max(20, Math.round(headerHeight * 0.42));
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${headerFontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const scrollLabel = options.scrollId || "scroll";
  const headerText = `${scrollLabel}   |   TOTAL: ${total}   |   ${
    isRtl ? "RTL" : "LTR"
  }`;
  ctx.fillText(headerText, gap, headerHeight / 2 + 1);
  ctx.textAlign = "right";
  ctx.font = `600 ${Math.round(headerFontSize * 0.72)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText(
    `01 - ${String(total).padStart(2, "0")}`,
    canvas.width - gap,
    headerHeight / 2 + 1
  );

  const badgeFontSize = Math.max(
    32,
    Math.round(cellWidth * (cols >= 3 ? 0.045 : 0.04))
  );
  const badgePadX = Math.round(badgeFontSize * 0.45);
  const badgeHeight = Math.round(badgeFontSize * 1.45);

  let y = headerHeight + gap;
  let rowIndex = 0;
  let colIndex = 0;
  let rowHeight = rowHeights[0] || 0;

  for (let i = 0; i < images.length; i += 1) {
    const x = gap + colIndex * (cellWidth + gap);
    const cellHeight = rowHeight;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, cellWidth, cellHeight);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, cellWidth - 2, cellHeight - 2);

    const drawH = cellHeights[i];
    const drawY = y + Math.floor((cellHeight - drawH) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(images[i], x, drawY, cellWidth, drawH);

    // 左上の高コントラスト連番バッジ（黒地に白太字）
    const num = startIndex + i + 1;
    const label = String(num).padStart(2, "0");
    ctx.font = `900 ${badgeFontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const textWidth = ctx.measureText(label).width;
    const badgeWidth = Math.ceil(textWidth + badgePadX * 2);
    const bx = x + 12;
    const by = y + 12;
    ctx.fillStyle = "#111827";
    ctx.fillRect(bx, by, badgeWidth, badgeHeight);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, badgeWidth - 3, badgeHeight - 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, bx + badgePadX, by + badgeHeight / 2 + 1);

    colIndex += 1;
    if (colIndex >= cols) {
      colIndex = 0;
      y += rowHeight + gap;
      rowIndex += 1;
      rowHeight = rowHeights[rowIndex] || 0;
    }
  }

  return canvasToBlobUrl(canvas, jpegQuality);
}
