/**
 * useZoomAskAi.js — ズーム中「AIに聞く」フック。
 *
 * 現在表示中の範囲をオフスクリーン Canvas に画像化し、作品名・段の見出し入りの
 * 質問プロンプトを生成してクリップボードへ自動コピーしたうえで、
 * Web Share API（files + text）で OS 標準共有シートへ渡す。
 * ファイル共有非対応環境では画像ダウンロード保存＋完了トーストへフォールバックする。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { loadCrossOriginImage } from "./polaroid/usePolaroidPanZoom";
import { isPhone, isTablet } from "@/utils/device";

// =============================================================================
// 1. 定数・ヘルパー
// =============================================================================

// 共有画像の長辺上限（モバイルメモリ圧迫と共有サイズ過大を防ぐ）
const MAX_CANVAS_EDGE = 1600;
const CANVAS_BG = "#f5f0e6";

function describeError(err) {
  if (!err) return "unknown error";
  const name = err.name || "Error";
  const message = err.message || String(err);
  if (name === "SecurityError") {
    return `${name}: ${message} (canvas tainted: image lacks CORS headers / crossOrigin="anonymous")`;
  }
  return `${name}: ${message}`;
}

async function waitForDomImageReady(img, timeoutMs = 3000) {
  if (!img) return false;
  if (img.naturalWidth > 0 && img.naturalHeight > 0) return true;
  if (!img.complete) {
    await new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        img.removeEventListener("load", finish);
        img.removeEventListener("error", finish);
        resolve();
      };
      img.addEventListener("load", finish);
      img.addEventListener("error", finish);
      setTimeout(finish, timeoutMs);
    });
  }
  return img.naturalWidth > 0 && img.naturalHeight > 0;
}

function buildAskAiPrompt({ locale, workTitle, sceneHeading }) {
  const lang = String(locale || "ja").slice(0, 2);
  const title = String(workTitle || "").trim();
  const heading = String(sceneHeading || "").trim();

  if (lang === "ja") {
    const headingPart = heading ? `（${heading}）` : "";
    if (title) {
      return `これは『${title}』${headingPart}の一部です。画像に描かれているもの（人物・動物・文字・表現など）について、わかりやすく教えてください。`;
    }
    return `これは絵巻物${headingPart}の一部です。画像に描かれているもの（人物・動物・文字・表現など）について、わかりやすく教えてください。`;
  }

  const headingPart = heading ? ` (${heading})` : "";
  if (title) {
    return `This is part of "${title}"${headingPart}. Please explain in an accessible way what is depicted in the image (people, animals, text, expressions, etc.).`;
  }
  return `This is part of an emaki scroll${headingPart}. Please explain in an accessible way what is depicted in the image (people, animals, text, expressions, etc.).`;
}

// 表示中のスライス画像をステージ矩形でクリップし、Canvas 上に可視範囲を描画する
async function renderVisibleRegionToBlob({
  stageEl,
  stripEl,
  imgSelector = "img[data-scene-index]",
  mimeType = "image/jpeg",
  quality = 0.9,
}) {
  if (!stageEl) {
    console.error("[useZoomAskAi] stage element not found (stageRef/containerRef is null)");
    return null;
  }
  if (!stripEl) {
    console.error("[useZoomAskAi] strip element not found (stripRef is null)");
    return null;
  }
  const stageRect = stageEl.getBoundingClientRect?.();
  if (!stageRect || !(stageRect.width > 0) || !(stageRect.height > 0)) {
    console.error("[useZoomAskAi] invalid stage rect", {
      width: stageRect?.width,
      height: stageRect?.height,
    });
    return null;
  }

  const imgs = Array.from(stripEl.querySelectorAll(imgSelector));
  if (!imgs.length) {
    console.error("[useZoomAskAi] no images matched selector", {
      imgSelector,
      stripChildImages: stripEl.querySelectorAll?.("img")?.length ?? 0,
    });
    return null;
  }
  const visible = [];
  imgs.forEach((img) => {
    const rect = img.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return;
    const x1 = Math.max(rect.left, stageRect.left);
    const y1 = Math.max(rect.top, stageRect.top);
    const x2 = Math.min(rect.right, stageRect.right);
    const y2 = Math.min(rect.bottom, stageRect.bottom);
    if (x2 - x1 <= 1 || y2 - y1 <= 1) return;
    visible.push({ img, rect, x1, y1, x2, y2 });
  });
  if (!visible.length) {
    console.error("[useZoomAskAi] no images intersect the visible stage", {
      imgSelector,
      imageCount: imgs.length,
    });
    return null;
  }

  const ratio = Math.min(
    1,
    MAX_CANVAS_EDGE / Math.max(stageRect.width, stageRect.height)
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(stageRect.width * ratio));
  canvas.height = Math.max(1, Math.round(stageRect.height * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.error("[useZoomAskAi] failed to get 2d canvas context");
    return null;
  }

  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let drawnCount = 0;
  let corsFailedCount = 0;
  // 可視画像の読み込みを並列化（直列 await による累積待ちを解消）
  const prefetched = await Promise.all(
    visible.map(async (item) => {
      const srcUrl = item.img.currentSrc || item.img.src || "";
      if (!srcUrl) return { srcUrl, loaded: null };
      const isSameOrigin = (() => {
        try {
          return (
            typeof window !== "undefined" &&
            new URL(srcUrl, window.location.href).origin ===
              window.location.origin
          );
        } catch {
          return false;
        }
      })();
      // 既に描画済みの DOM <img> は再取得せずそのまま使う（同一オリジン or CORS 済み）
      if (
        item.img.complete &&
        item.img.naturalWidth > 0 &&
        (isSameOrigin || item.img.crossOrigin === "anonymous")
      ) {
        return { srcUrl, loaded: item.img };
      }
      const loaded = await loadCrossOriginImage(srcUrl);
      return { srcUrl, loaded };
    })
  );
  for (let i = 0; i < visible.length; i += 1) {
    const item = visible[i];
    const { srcUrl, loaded } = prefetched[i];
    if (srcUrl && !loaded) {
      corsFailedCount += 1;
      console.error(
        "[useZoomAskAi] crossOrigin image load failed (CORS header missing or network error); falling back to DOM <img>",
        {
          src: srcUrl.slice(0, 240),
          sceneIndex: item.img.dataset?.sceneIndex ?? null,
          domComplete: item.img.complete,
          domNaturalWidth: item.img.naturalWidth,
          domCrossOrigin: item.img.crossOrigin ?? null,
        }
      );
    }
    const source = loaded?.naturalWidth ? loaded : item.img;
    if (source === item.img && !(await waitForDomImageReady(item.img))) {
      console.error(
        "[useZoomAskAi] DOM <img> is not loaded yet (naturalWidth/naturalHeight = 0); skipping",
        {
          src: srcUrl.slice(0, 240),
          sceneIndex: item.img.dataset?.sceneIndex ?? null,
          complete: item.img.complete,
        }
      );
      continue;
    }
    const naturalW = source.naturalWidth || 0;
    const naturalH = source.naturalHeight || 0;
    if (!naturalW || !naturalH) {
      console.error("[useZoomAskAi] image has zero natural size; skipping", {
        src: srcUrl.slice(0, 240),
        sceneIndex: item.img.dataset?.sceneIndex ?? null,
        naturalW,
        naturalH,
      });
      continue;
    }
    const isCrossOriginSrc = (() => {
      try {
        return (
          typeof window !== "undefined" &&
          Boolean(srcUrl) &&
          new URL(srcUrl, window.location.href).origin !== window.location.origin
        );
      } catch {
        return false;
      }
    })();
    if (
      source === item.img &&
      source.crossOrigin !== "anonymous" &&
      isCrossOriginSrc
    ) {
      console.error(
        '[useZoomAskAi] drawing cross-origin DOM <img> without crossOrigin="anonymous"; canvas will be tainted (CORS)',
        {
          src: srcUrl.slice(0, 240),
          sceneIndex: item.img.dataset?.sceneIndex ?? null,
        }
      );
    }

    // DOM 上の表示矩形から元画像座標へ逆算（useZoomShortVideo と同じサンプリング思想）
    const sx = ((item.x1 - item.rect.left) / item.rect.width) * naturalW;
    const sy = ((item.y1 - item.rect.top) / item.rect.height) * naturalH;
    const sw = ((item.x2 - item.x1) / item.rect.width) * naturalW;
    const sh = ((item.y2 - item.y1) / item.rect.height) * naturalH;
    if (!(sw > 0) || !(sh > 0)) continue;

    const dx = (item.x1 - stageRect.left) * ratio;
    const dy = (item.y1 - stageRect.top) * ratio;
    const dw = (item.x2 - item.x1) * ratio;
    const dh = (item.y2 - item.y1) * ratio;
    try {
      ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
      drawnCount += 1;
    } catch (err) {
      console.error("[useZoomAskAi] drawImage failed; skipping image", {
        src: srcUrl.slice(0, 240),
        sceneIndex: item.img.dataset?.sceneIndex ?? null,
        reason: describeError(err),
        err,
      });
    }
  }

  if (!drawnCount) {
    console.error("[useZoomAskAi] no images were drawn onto the canvas", {
      visibleCount: visible.length,
      corsFailedCount,
    });
    return null;
  }

  // Canvas 汚染（CORS 不備）を事前検出して具体的な理由を出す
  try {
    ctx.getImageData(0, 0, 1, 1);
  } catch (err) {
    console.error(
      "[useZoomAskAi] canvas is tainted (image missing CORS headers); aborting export",
      { reason: describeError(err), err }
    );
    return null;
  }

  const blob = await new Promise((resolve) => {
    try {
      if (typeof canvas.toBlob !== "function") {
        console.error("[useZoomAskAi] canvas.toBlob is not supported");
        resolve(null);
        return;
      }
      canvas.toBlob(
        (b) => {
          if (!b) {
            console.error("[useZoomAskAi] canvas.toBlob returned null", {
              width: canvas.width,
              height: canvas.height,
              drawnCount,
              corsFailedCount,
            });
          }
          resolve(b);
        },
        mimeType,
        quality
      );
    } catch (err) {
      console.error("[useZoomAskAi] canvas.toBlob threw", {
        reason: describeError(err),
        err,
      });
      resolve(null);
    }
  });
  if (!blob) return null;

  return blob;
}

function downloadFile(file) {
  if (!file) return;
  const blobUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

// =============================================================================
// 2. フック本体
// =============================================================================
export function useZoomAskAi({
  stageRef,
  stripRef,
  containerRef,
  sceneIndex = null,
  workTitle = "",
  sceneHeading = "",
  isZoomed = false,
  locale = "ja",
  askMessages = {},
}) {
  const [isAskingAi, setIsAskingAi] = useState(false);
  const [askAiToast, setAskAiToast] = useState("");
  const [pendingAskAiPrompt, setPendingAskAiPrompt] = useState("");
  const busyRef = useRef(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, duration = 2800) => {
    if (!message) return;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setAskAiToast(message);
    toastTimerRef.current = setTimeout(() => {
      setAskAiToast("");
      setPendingAskAiPrompt("");
      toastTimerRef.current = null;
    }, duration);
  }, []);

  const copyPendingPrompt = useCallback(async () => {
    if (!pendingAskAiPrompt) return;
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      console.error(
        "[useZoomAskAi]",
        new Error("clipboard.writeText is unavailable")
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(pendingAskAiPrompt);
      showToast(askMessages.askAiPromptCopied || "");
    } catch (err) {
      console.error("[useZoomAskAi]", err);
    }
  }, [pendingAskAiPrompt, askMessages, showToast]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    []
  );

  const askAi = useCallback(async () => {
    if (busyRef.current) return;
    const stageEl = stageRef?.current || containerRef?.current;
    const stripEl =
      stripRef?.current ||
      (isZoomed && typeof document !== "undefined"
        ? document.querySelector('[data-zoom-strip="true"]')
        : null);
    if (!stageEl) {
      console.error("[useZoomAskAi] stage element not found (stageRef/containerRef is null)");
      return;
    }

    busyRef.current = true;
    setIsAskingAi(true);

    try {
      setPendingAskAiPrompt("");
      const prompt = buildAskAiPrompt({ locale, workTitle, sceneHeading });

      // ファイル共有フォールバックはスマホ・タブレットに限定
      // （Windows デスクトップ等で OS 共有モーダルが開くのを避ける）
      const isMobileOrTablet = isPhone() || isTablet();

      // 1. オフスクリーン描画対象を先に同期解決する
      //    （ClipboardItem へ Blob の Promise を渡すため、write 前に await を挟まない）
      let targetStripEl = stripEl;
      let targetImgSelector = "img[data-scene-index]";
      if (isZoomed) {
        if (!stripEl) {
          console.error(
            '[useZoomAskAi] zoom strip element not found (stripRef missing and [data-zoom-strip="true"] not in DOM)'
          );
          showToast(askMessages.askAiError || "");
          return;
        }
      } else {
        // 非ズーム時: 通常表示の section#scene-{index} 配下の画像から可視範囲を切り出す
        const root = containerRef?.current || stageEl;
        const validIndex =
          typeof sceneIndex === "number" && Number.isFinite(sceneIndex);
        const sceneEl = validIndex
          ? root?.querySelector?.(`section#scene-${sceneIndex}`) ||
            (typeof document !== "undefined"
              ? document.querySelector(`section#scene-${sceneIndex}`)
              : null)
          : null;
        if (!sceneEl) {
          showToast(askMessages.askAiError || "");
          return;
        }
        targetStripEl = sceneEl;
        targetImgSelector = "img";
      }

      const copyPromptText = async () => {
        if (
          typeof navigator !== "undefined" &&
          navigator.clipboard?.writeText
        ) {
          try {
            await navigator.clipboard.writeText(prompt);
          } catch {
            // クリップボード拒否時も共有・保存処理は継続する
          }
        }
      };

      // 2. 画像をクリップボードへ直接コピーする（タブレットでも対応時は優先）
      //    Blob Promise を ClipboardItem に直接渡し、write() をユーザージェスチャー内で即時実行する
      const canUseClipboardImage =
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.write === "function" &&
        typeof ClipboardItem !== "undefined";
      if (canUseClipboardImage) {
        try {
          const pngBlobPromise = renderVisibleRegionToBlob({
            stageEl,
            stripEl: targetStripEl,
            imgSelector: targetImgSelector,
            mimeType: "image/png",
          });
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": pngBlobPromise }),
          ]);
          setPendingAskAiPrompt(prompt);
          showToast(askMessages.askAiImageCopied || "", 5000);
          return;
        } catch (err) {
          console.error("[useZoomAskAi]", err);
        }
      }

      // 3. iOS Safari 等の files + text 同時共有でテキスト欠落する対策・
      //    フォールバック時もプロンプトを自動コピーする
      await copyPromptText();

      const blob = await renderVisibleRegionToBlob({
        stageEl,
        stripEl: targetStripEl,
        imgSelector: targetImgSelector,
        mimeType: "image/jpeg",
        quality: 0.9,
      });
      if (!blob) {
        showToast(askMessages.askAiError || "");
        return;
      }
      const file = new File([blob], `emakimono-ask-ai-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });

      let canShareFile = false;
      if (
        isMobileOrTablet &&
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function"
      ) {
        try {
          canShareFile = Boolean(navigator.canShare({ files: [file] }));
        } catch {
          canShareFile = false;
        }
      }

      if (isMobileOrTablet && canShareFile) {
        try {
          await navigator.share({
            files: [file],
            text: prompt,
            title: workTitle || "",
          });
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
          console.warn("[ZoomLayer] Ask AI share failed:", err);
        }
      }

      // 4. ファイル共有非対応環境: 画像保存＋プロンプトはコピー済み
      downloadFile(file);
      showToast(askMessages.askAiSaved || "");
    } catch (err) {
      console.error("[useZoomAskAi] Ask AI failed:", describeError(err), err);
      showToast(askMessages.askAiError || "");
    } finally {
      busyRef.current = false;
      setIsAskingAi(false);
    }
  }, [
    stageRef,
    stripRef,
    containerRef,
    sceneIndex,
    isZoomed,
    workTitle,
    sceneHeading,
    locale,
    askMessages,
    showToast,
  ]);

  return { askAi, isAskingAi, askAiToast, pendingAskAiPrompt, copyPendingPrompt };
}

export default useZoomAskAi;
