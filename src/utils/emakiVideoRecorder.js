// 9:16 出力キャンバスの基準寸法（リール / Shorts / TikTok 共通）
// 低スペック端末（AQUOS wish3 等）でも 5 秒以内にエンコードし切れるよう 720x1280 に最適化。
export const SHORT_VIDEO_FRAME = Object.freeze({ width: 720, height: 1280 });

// 9:16 キャンバスへ引き伸ばす際の「1080x1920 基準」座標の比率変換元
const CANVAS_BASE_WIDTH = 1080;

const ABORT_ERROR_NAME = "AbortError";

function createAbortError() {
  if (typeof DOMException === "function") {
    return new DOMException("Recording was aborted", ABORT_ERROR_NAME);
  }
  const err = new Error("Recording was aborted");
  err.name = ABORT_ERROR_NAME;
  return err;
}

// MediaRecorder の onstop が発火しない端末でも永久ハングしないよう上限を設ける
function withTimeout(promise, ms, message) {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) clearTimeout(timerId);
  });
}

/**
 * ビューポートに見えている範囲（元画像ピクセル）と 9:16 の切り出し範囲を一致させる
 * 相対ズーム倍率を返す（1.0 = 9:16 キャンバスへ cover フィットした状態）。
 *
 * なぜ必要か: 記録側の描画倍率は `coverScale * zoom` なので、ここで coverScale を
 * 割っておかないと「基準フィット倍率 × 出力枠基準の倍率」の二重掛けになり、
 * 画面上の見え方より大幅にズームインした動画が出力される。
 * さらに旧実装の `Math.max(920 / naturalW, 1150 / naturalH)` のような
 * 下限強制（過剰ズームイン）は撤廃し、下限は cover フィット（1.0）のみとする。
 */
export function resolveShortVideoZoom({
  naturalW,
  naturalH,
  visibleW,
  visibleH,
  maxZoom = 4,
}) {
  const isValid =
    Number.isFinite(naturalW) &&
    naturalW > 0 &&
    Number.isFinite(naturalH) &&
    naturalH > 0 &&
    Number.isFinite(visibleW) &&
    visibleW > 0 &&
    Number.isFinite(visibleH) &&
    visibleH > 0;
  if (!isValid) return 1;

  const frameW = SHORT_VIDEO_FRAME.width;
  const frameH = SHORT_VIDEO_FRAME.height;
  const coverScale = Math.max(frameW / naturalW, frameH / naturalH);
  // 画面に見えている範囲が 9:16 の切り出し範囲に収まる倍率。
  // 縦画面ステージで縦いっぱいに表示している場合は、その縦の表示範囲が
  // そのまま動画の高さ範囲になる（= cover フィット相当の等倍）。
  const scaleToMatchViewport = Math.min(frameW / visibleW, frameH / visibleH);
  const relativeZoom = scaleToMatchViewport / coverScale;
  if (!Number.isFinite(relativeZoom)) return 1;
  return Math.min(Math.max(relativeZoom, 1), maxZoom);
}

/**
 * 絵巻物の5秒ループ動画（9:16 リール/Shorts用）を生成してダウンロードする
 * @param {Object} params
 * @param {HTMLImageElement} params.image - 読み込み済みの絵巻画像オブジェクト
 * @param {Object} params.centerPoint - 現在プレビューで表示している中心座標 { x, y }
 * @param {number} params.zoom - 相対ズーム倍率（9:16 キャンバスへの cover フィット = 1.0）
 * @param {string} params.title - 絵巻タイトル
 * @param {string} params.chapterTitle - 段タイトル
 * @param {Function} [params.onProgress] - 進捗コールバック (0〜100)
 * @param {boolean} [params.autoDownload=true] - false を渡すと自動DLせず Blob を返却のみ行う
 * @param {AbortSignal} [params.signal] - 録画キャンセル用（abort で即停止しリソースを解放）
 * @returns {Promise<{ blob: Blob, filename: string, mimeType: string }>}
 */
export async function recordEmakiLoopVideo({
  image,
  centerPoint,
  zoom = 1,
  title = "",
  chapterTitle = "",
  customComment = "",
  pageUrl = "",
  qrCodeImage = null,
  logoImage = null,
  onProgress = () => {},
  autoDownload = true,
  signal = null,
}) {
  if (!image) throw new Error("Image is required for recording");
  if (signal?.aborted) throw createAbortError();

  const CANVAS_W = SHORT_VIDEO_FRAME.width;
  const CANVAS_H = SHORT_VIDEO_FRAME.height;
  const DURATION_SEC = 5;
  const DURATION_MS = DURATION_SEC * 1000;
  const FPS = 30;
  const VIDEO_BITS_PER_SECOND = 2500000;
  // onstop が発火しない端末向けの安全弁
  const STOP_TIMEOUT_MS = 15000;
  // 1080x1920 基準で書かれたテキスト・ロゴ・QR の座標／サイズを実キャンバスへ比例変換する
  const uiScale = CANVAS_W / CANVAS_BASE_WIDTH;
  const scaled = (value) => value * uiScale;

  const imgW = image.naturalWidth || image.width || 0;
  const imgH = image.naturalHeight || image.height || 0;
  if (!imgW || !imgH) throw new Error("Image has no intrinsic size");

  // 9:16 フルブリード: 余白を作らず、絵巻画像をキャンバス全面に cover フィットさせる基準倍率
  const coverScale = Math.max(CANVAS_W / imgW, CANVAS_H / imgH);
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  // 5秒間で流すパン移動幅（キャンバス幅の18%を緩やかに移動）
  const panSweep = CANVAS_W * 0.18;
  // 下部テキスト帯の黒グラデーション開始位置
  const gradientTop = Math.round(CANVAS_H * 0.58);

  // オフスクリーンCanvas
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");

  // 下部オーバーレイ用グラデーション（毎フレーム生成しないよう1度だけ作る）
  const overlayGradient = ctx.createLinearGradient(0, gradientTop, 0, CANVAS_H);
  overlayGradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  overlayGradient.addColorStop(1, "rgba(0, 0, 0, 0.75)");

  // サポートされているMIMEタイプを判定（MP4/H.264 優先、非対応端末のみ WebM へフォールバック）
  // Blob の type には ";codecs=..." を除いたベース MIME を設定する（Web Share API の
  // canShare 判定が codecs 付き MIME を拒否する端末があるため）。
  const MIME_CANDIDATES = [
    { recorder: "video/mp4;codecs=avc1.42E01E", base: "video/mp4" },
    { recorder: "video/mp4", base: "video/mp4" },
    { recorder: "video/webm;codecs=vp8", base: "video/webm" },
    { recorder: "video/webm", base: "video/webm" },
  ];
  const supportsType = (type) => {
    try {
      return typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  };
  const mimeCandidate = MIME_CANDIDATES.find((c) => supportsType(c.recorder)) || null;
  const baseMimeType = mimeCandidate?.base || "video/webm";

  const stream = canvas.captureStream(FPS);
  const recorderOptions = { videoBitsPerSecond: VIDEO_BITS_PER_SECOND };
  if (mimeCandidate) recorderOptions.mimeType = mimeCandidate.recorder;
  const recorder = new MediaRecorder(stream, recorderOptions);

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const recordingPromise = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      try {
        resolve(new Blob(chunks, { type: baseMimeType }));
      } catch (err) {
        reject(err);
      }
    };
    recorder.onerror = (event) => reject(event?.error || new Error("MediaRecorder error"));
  });
  // キャンセル等で recordingPromise を await しない経路でも未処理拒否を残さない
  recordingPromise.catch(() => {});

  let videoBlob = null;
  try {
    recorder.start();

    // 固定 setTimeout の積み上げではなく実時間（performance.now）で進行度を決める。
    // 低スペック端末で描画が重くても、実時間5秒で必ずループを抜ける。
    const startTime = performance.now();
    for (;;) {
      if (signal?.aborted) throw createAbortError();
      const elapsedMs = performance.now() - startTime;
      // 進行度 t: 0 -> 1
      const progress = Math.min(1, elapsedMs / DURATION_MS);
      // 絵巻の鑑賞順序（右から左へ読み進む視点）に合わせ、カメラが右→左へパンする方向へ移動
      const panOffset = (progress - 0.5) * panSweep;
      // safeZoom は cover フィット基準の相対倍率。基準倍率の二重掛けをしないこと。
      const scale = coverScale * safeZoom;
      const drawW = imgW * scale;
      const drawH = imgH * scale;

      // 1. 9:16 キャンバス全面に cover フィットで描画（上下白余白・カード枠は廃止）
      let dx = CANVAS_W / 2 - centerPoint.x * scale + panOffset;
      let dy = CANVAS_H / 2 - centerPoint.y * scale;
      // 端に寄り過ぎて余白が出ないよう、はみ出し可能な方向のみクランプ
      dx =
        drawW >= CANVAS_W
          ? Math.min(0, Math.max(CANVAS_W - drawW, dx))
          : (CANVAS_W - drawW) / 2;
      dy =
        drawH >= CANVAS_H
          ? Math.min(0, Math.max(CANVAS_H - drawH, dy))
          : (CANVAS_H - drawH) / 2;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(image, dx, dy, drawW, drawH);

      // 2. 下部の黒グラデーション（テキスト可読性の確保）
      ctx.fillStyle = overlayGradient;
      ctx.fillRect(0, gradientTop, CANVAS_W, CANVAS_H - gradientTop);

      // 3. 白文字＋ドロップシャドウのキャプションオーバーレイ
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
      ctx.shadowBlur = scaled(12);
      ctx.shadowOffsetY = scaled(3);

      // 章（段）タイトル
      if (chapterTitle) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
        ctx.font = `500 ${Math.round(scaled(34))}px 'Noto Serif JP', serif`;
        ctx.fillText(
          `― ${chapterTitle} ―`,
          CANVAS_W / 2,
          scaled(1560),
          CANVAS_W - scaled(160)
        );
      }

      // 作品タイトル
      if (title) {
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.round(scaled(58))}px 'Noto Serif JP', serif`;
        ctx.fillText(title, CANVAS_W / 2, scaled(1650), CANVAS_W - scaled(120));
      }

      // ユーザーひとこと（引用符付き）
      if (customComment) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
        ctx.font = `italic ${Math.round(scaled(32))}px 'Noto Serif JP', serif`;
        ctx.fillText(
          `“${customComment}”`,
          CANVAS_W / 2,
          scaled(1720),
          CANVAS_W - scaled(200)
        );
      }

      // クレジット（ロゴ + サイト名）
      const creditY = scaled(1800);
      const logoText = "絵巻物ビューアー | emakimono.com";
      ctx.font = `bold ${Math.round(scaled(24))}px sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.86)";

      if (logoImage) {
        const iconSize = scaled(32);
        const iconGap = scaled(10);
        const textWidth = ctx.measureText(logoText).width;
        const totalWidth = iconSize + iconGap + textWidth;
        const startX = (CANVAS_W - totalWidth) / 2;
        try {
          ctx.drawImage(logoImage, startX, creditY - scaled(26), iconSize, iconSize);
        } catch (e) {}
        ctx.textAlign = "left";
        ctx.fillText(logoText, startX + iconSize + iconGap, creditY);
      } else {
        ctx.fillText(logoText, CANVAS_W / 2, creditY);
      }

      // ページURL
      if (pageUrl) {
        ctx.textAlign = "center";
        ctx.font = `${Math.round(scaled(22))}px sans-serif`;
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fillText(pageUrl, CANVAS_W / 2, creditY + scaled(46), CANVAS_W - scaled(120));
      }
      ctx.restore();

      // 4. QRコード画像（右下・任意）
      if (qrCodeImage) {
        const qrSize = scaled(96);
        const qrPad = scaled(8);
        const qrX = CANVAS_W - scaled(48) - qrSize;
        const qrY = CANVAS_H - scaled(200);
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.fillRect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2);
        try {
          ctx.drawImage(qrCodeImage, qrX, qrY, qrSize, qrSize);
        } catch (e) {}
      }

      onProgress(Math.round(progress * 100));

      // 実時間で5秒に到達したら終了（端末性能に依存せず尺を固定）
      if (progress >= 1) break;
      // 次フレームへ（描画タイミングを維持）
      await new Promise((r) => setTimeout(r, 1000 / FPS));
    }

    // 録画停止 → onstop（＝実ファイル確定）を待つ。onstop 不発火端末でも 15 秒で打ち切る
    if (recorder.state !== "inactive") recorder.stop();
    videoBlob = await withTimeout(
      recordingPromise,
      STOP_TIMEOUT_MS,
      "MediaRecorder did not emit stop"
    );
  } finally {
    // 正常終了・キャンセル・エラーのいずれでも stream と canvas を必ず解放する
    try {
      if (recorder.state !== "inactive") recorder.stop();
    } catch (e) {}
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch (e) {}
    });
    canvas.width = 0;
    canvas.height = 0;
  }

  if (!videoBlob) throw new Error("Recording produced no blob");

  const ext = baseMimeType.includes("mp4") ? "mp4" : "webm";
  const filename = `emakimono-short-${Date.now()}.${ext}`;
  const resolvedMimeType = videoBlob.type || baseMimeType;

  // 自動ダウンロードの実行（呼び出し側が Blob だけ受け取りたい場合は autoDownload: false）
  if (autoDownload) {
    const url = URL.createObjectURL(videoBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return { blob: videoBlob, filename, mimeType: resolvedMimeType };
}
