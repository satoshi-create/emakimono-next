/**
 * useZoomShortVideo.js — ズーム中ワンタップ9:16ショート動画（生成・進捗・共有・保存）
 *
 * ZoomLayer.jsx から SNS ショート動画まわりの State / Effects / Pure Logic を切り出したフック。
 * - idle → generating → ready / error の進行状態と 0〜100% の進捗
 * - AbortController と runId による中断・世代管理（古い生成結果の破棄）
 * - 生成 Blob の参照保持と明示的な解放（連続生成時のメモリ圧迫防止）
 * - 画面中央と交差するスライス画像の特定と、元画像座標への逆算
 * - recordEmakiLoopVideo 呼び出し／ネイティブ共有／端末保存フォールバック
 *
 * ピルトーストの DOM 構造・文言（zoomMessages）・ボタン配置は View 側（ZoomLayer.jsx）に残す。
 * 本フックはユーザー向け文言を一切持たない（直書き禁止）。
 */
import { useEffect, useRef, useState } from "react";
import {
  recordEmakiLoopVideo,
  resolveShortVideoZoom,
} from "@/utils/emakiVideoRecorder";
import { loadCrossOriginImage } from "./polaroid/usePolaroidPanZoom";
import { isPhone, isTablet } from "@/utils/device";

// =============================================================================
// 1. 定数・デバッグヘルパー
// =============================================================================

// ショート動画生成の実測デバッグ（検証完了後は false にして一括停止）
const DEBUG_SHORT_VIDEO_WORK = false;

function logShortVideoDebug(tag, ...args) {
  if (!DEBUG_SHORT_VIDEO_WORK) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

// =============================================================================
// 2. 状態・Ref管理
// =============================================================================
export function useZoomShortVideo({
  stageRef, stripRef, slices = [], data, workTitle = "", sceneHeading = "",
  isLtr = false, isZoomed = false, canShareShortFile = false,
}) {
  // idle → generating → ready / error を上部ピルトーストで表現し、
  // 完了後にユーザー操作（シェア／保存）でネイティブ共有・DLを直接実行する。
  const [shortState, setShortState] = useState("idle");
  const [shortProgress, setShortProgress] = useState(0);
  const [shortVideo, setShortVideo] = useState(null); // { blob, filename, mimeType }
  // ファイル直接共有に非対応だった場合の案内表示フラグ（無言ダウンロードの防止）
  const [shortShareUnsupported, setShortShareUnsupported] = useState(false);
  const shortRunIdRef = useRef(0);
  // 進行中の録画を即停止するための AbortController（トーストを閉じる／ズーム終了時に abort する）
  const shortAbortRef = useRef(null);
  // 直前の生成 Blob の参照。state を null にしても Blob は GC まで残るため、
  // 新規生成の開始時・破棄時に ref 側も明示的に手放して連続生成時のメモリ圧迫を防ぐ。
  const shortVideoBlobRef = useRef(null);

  // 直前の shortVideo（Blob 参照）を即座に破棄する。連続生成（3回目以降）で
  // エンコーダが落ちる一因となる巨大 Blob の残留を防ぐための共通処理。
  const releaseShortVideo = () => {
    shortVideoBlobRef.current = null;
    setShortVideo(null);
  };

  // 「保存しました」の短文へ切り替える条件:
  // 非対応環境（PCブラウザ・非HTTPS）で自動保存した場合、または共有に失敗した場合。
  const shortSavedHintVisible = !canShareShortFile || shortShareUnsupported;

  // ===========================================================================
  // 3. ライフサイクル同期・クリーンアップ
  // ===========================================================================

  // ズーム終了（isZoomed === false）時: 進行中のショート動画生成を即 abort する。
  // MediaStream トラックと Canvas は recordEmakiLoopVideo の finally で解放される。
  useEffect(() => {
    if (isZoomed) return undefined;
    shortAbortRef.current?.abort();
    shortAbortRef.current = null;
    shortRunIdRef.current += 1;
    setShortState((prev) => (prev === "generating" ? "idle" : prev));
    setShortProgress(0);
    releaseShortVideo();
    return undefined;
  }, [isZoomed]);

  // アンマウント時も録画と直前 Blob 参照を残さない
  useEffect(
    () => () => {
      shortAbortRef.current?.abort();
      shortAbortRef.current = null;
      shortVideoBlobRef.current = null;
    },
    []
  );

  // ===========================================================================
  // 4. 動画生成・共有・保存ハンドラ
  // ===========================================================================

  // 生成結果の MIME が ";codecs=..." 付きでも、File には純粋なベース MIME を渡す
  // （Web Share API は codecs 付き MIME を「共有不可」と判定する端末があるため）
  const toBaseVideoMime = (mime) =>
    typeof mime === "string" && mime.includes("video/mp4")
      ? "video/mp4"
      : "video/webm";

  // 端末へ直接ダウンロード保存（User Activation 内で同期実行）
  // 生成直後にも呼べるよう、対象 Blob を引数で受け取る純粋なヘルパーに分離する。
  const downloadVideoFile = (video) => {
    if (!video?.blob) return false;
    const blobUrl = URL.createObjectURL(video.blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = video.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    return true;
  };

  const downloadShortVideo = () => downloadVideoFile(shortVideo);

  // 右端縦積みバー「ショート」: ポラロイドモーダルを開かず、現在の表示位置から
  // ヘッドレスで9:16ループ動画を生成し、上部ピルトーストで受け渡す（パターンA）
  const handleGenerateShortVideo = async () => {
    if (shortState === "generating") return;
    const stripEl = stripRef?.current;
    const stageEl = stageRef?.current;
    if (!stripEl) {
      setShortProgress(0);
      setShortState("error");
      return;
    }

    const stageRect = stageEl?.getBoundingClientRect?.() ?? null;
    const centerX = stageRect
      ? stageRect.left + stageRect.width / 2
      : typeof window !== "undefined"
        ? window.innerWidth / 2
        : 0;
    const centerY = stageRect
      ? stageRect.top + stageRect.height / 2
      : typeof window !== "undefined"
        ? window.innerHeight / 2
        : 0;

    // 中央と交差するスライス画像を優先し、無ければ中心に最も近いものを採用
    let targetImg = null;
    let bestDistance = Infinity;
    stripEl.querySelectorAll("img[data-scene-index]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!(r.width > 0) || !(r.height > 0)) return;
      const outsideX = Math.max(0, r.left - centerX, centerX - r.right);
      const outsideY = Math.max(0, r.top - centerY, centerY - r.bottom);
      const distance = Math.hypot(outsideX, outsideY);
      if (distance < bestDistance) {
        bestDistance = distance;
        targetImg = el;
      }
    });
    if (!targetImg) {
      setShortProgress(0);
      setShortState("error");
      return;
    }

    const runId = shortRunIdRef.current + 1;
    shortRunIdRef.current = runId;
    const controller = new AbortController();
    // 直前の録画が残っていれば確実に停止してから開始する
    shortAbortRef.current?.abort();
    shortAbortRef.current = controller;
    // 直前の生成物（Blob 参照）を先に解放してから新しい録画を始める
    releaseShortVideo();
    setShortProgress(0);
    setShortShareUnsupported(false);
    setShortState("generating");

    try {
      const sceneIndex = Number(targetImg.dataset.sceneIndex);
      const slice =
        slices.find((s) => Number(s.key) === sceneIndex) || slices[0] || null;
      const srcUrl = slice?.src || targetImg.currentSrc || targetImg.src;

      // CORS 安全なフル解像度画像を取得（失敗時は DOM 上の img をそのまま使う）
      const loaded = srcUrl ? await loadCrossOriginImage(srcUrl) : null;
      const sourceImage = loaded?.naturalWidth ? loaded : targetImg;
      const naturalW = sourceImage.naturalWidth || 0;
      const naturalH = sourceImage.naturalHeight || 0;

      logShortVideoDebug("SHORT:sourceImage", {
        sceneIndex,
        srcUrl: String(srcUrl || "").slice(0, 240),
        usedCrossOrigin: sourceImage === loaded,
        loadedNatural: loaded ? { w: loaded.naturalWidth, h: loaded.naturalHeight } : null,
        naturalW, naturalH,
        domCurrentSrc: String(targetImg.currentSrc || targetImg.src || "").slice(0, 240),
        domComplete: targetImg.complete, domCrossOrigin: targetImg.crossOrigin ?? null,
      });

      if (!naturalW || !naturalH) {
        logShortVideoDebug("SHORT:sourceImageError", {
          sceneIndex, srcUrl: String(srcUrl || "").slice(0, 240), message: "Image not loaded",
        });
        throw new Error("Image not loaded");
      }

      // 表示中の矩形から、画面中央が元画像上のどこに当たるかを逆算
      const rect = targetImg.getBoundingClientRect();
      const stageW = stageRect?.width || rect.width;
      const stageH = stageRect?.height || rect.height;
      if (!(rect.width > 0) || !(rect.height > 0) || !stageW || !stageH) {
        throw new Error("Invalid stage metrics");
      }
      const fractionX = Math.min(1, Math.max(0, (centerX - rect.left) / rect.width));
      const fractionY = Math.min(1, Math.max(0, (centerY - rect.top) / rect.height));
      const centerPoint = { x: fractionX * naturalW, y: fractionY * naturalH };

      // 画面（stageW × stageH）に見えている範囲を、そのまま 9:16 に切り出す。
      // recordEmakiLoopVideo の zoom は「9:16 キャンバスへの cover フィット = 1.0」の
      // 相対倍率なので、出力枠基準の倍率を直接渡すと二重掛けでズームインしすぎる。
      const visibleW = stageW * (naturalW / rect.width);
      const visibleH = stageH * (naturalH / rect.height);
      const recordZoom = resolveShortVideoZoom({
        naturalW,
        naturalH,
        visibleW,
        visibleH,
      });

      const pageUrl =
        typeof window !== "undefined" ? window.location.href : "";
      logShortVideoDebug("SHORT:recordStart", {
        sceneIndex, naturalW, naturalH, stageW, stageH,
        visibleW, visibleH, centerPoint, recordZoom,
        title: workTitle || "", chapterTitle: sceneHeading || "",
      });

      const result = await recordEmakiLoopVideo({
        image: sourceImage,
        centerPoint,
        zoom: recordZoom,
        title: workTitle || "",
        chapterTitle: sceneHeading || "",
        pageUrl,
        // RTL の絵巻は右→左、LTR 作品（バイユーのタペストリー等）は左→右へパンさせる。
        // 親から渡される isLtr を優先し、未指定時のみ data.readingDirection を見る。
        isLtr: Boolean(isLtr || data?.readingDirection === "ltr"),
        onProgress: (p) => {
          if (shortRunIdRef.current === runId) setShortProgress(p);
        },
        autoDownload: false,
        signal: controller.signal,
      });
      // 生成中に閉じられた／別リクエストが走った場合は破棄
      if (shortRunIdRef.current !== runId) return;

      const blob = result?.blob ?? result;
      if (!blob) throw new Error("Empty video blob");
      const mimeType = result?.mimeType || blob.type || "video/webm";

      logShortVideoDebug("SHORT:result", {
        runId, sceneIndex, blobSize: blob.size, blobType: blob.type,
        resolvedMimeType: mimeType, filename: result?.filename ?? null, canShareShortFile,
      });
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const nextVideo = {
        blob,
        filename: result?.filename || `emakimono-short-${Date.now()}.${ext}`,
        mimeType,
      };
      // 破棄時に確実に解放できるよう Blob 参照を ref 側にも保持する
      shortVideoBlobRef.current = blob;
      setShortVideo(nextVideo);
      setShortState("ready");
      // ファイル直接共有が使えない環境（PCブラウザ・ローカルHTTP開発環境）では
      // 完了と同時に保存し、トーストは「保存しました」の短文のみを表示する。
      if (!canShareShortFile) downloadVideoFile(nextVideo);
    } catch (err) {
      if (shortRunIdRef.current !== runId) return;
      if (err?.name === "AbortError" || controller.signal.aborted) {
        // キャンセル時はエラートーストを出さない（状態は閉じる／ズーム終了側で idle に戻す）
        return;
      }
      logShortVideoDebug("SHORT:failed", {
        runId, name: err?.name ?? null, message: err?.message ?? String(err),
        aborted: Boolean(controller.signal.aborted),
      });
      console.error("[ZoomLayer] Short video generation failed:", err);
      setShortProgress(0);
      setShortState("error");
    } finally {
      if (shortAbortRef.current === controller) shortAbortRef.current = null;
    }
  };

  // トーストの閉じる: 進行中の録画を中断し、走行中の結果を無効化する
  const handleDismissShortVideo = () => {
    shortAbortRef.current?.abort();
    shortAbortRef.current = null;
    shortRunIdRef.current += 1;
    setShortState("idle");
    setShortProgress(0);
    releaseShortVideo();
    setShortShareUnsupported(false);
  };

  // ネイティブ共有（navigator.share）: 非対応環境は保存＋明示的な案内へフォールバック
  const handleShareShortVideo = async () => {
    if (!shortVideo?.blob) return;
    const baseMime = toBaseVideoMime(shortVideo.mimeType || shortVideo.blob.type);
    // マウント時のダミー判定ではなく、実際に生成した File で canShare を評価する
    const file = new File([shortVideo.blob], shortVideo.filename, { type: baseMime });
    const isMobileOrTablet = isPhone() || isTablet();
    const canShareThisFile =
      isMobileOrTablet &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      (!navigator.canShare || navigator.canShare({ files: [file] }));

    if (canShareThisFile) {
      try {
        await navigator.share({ files: [file], title: workTitle || "" });
        setShortShareUnsupported(false);
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
        console.warn("[ZoomLayer] Short video share failed:", err);
      }
    }
    // 動画ファイルの直接共有が使えない／失敗した場合は保存し、その旨をトーストで明示する
    downloadShortVideo();
    setShortShareUnsupported(true);
  };

  const handleSaveShortVideo = () => {
    downloadShortVideo();
  };

  return {
    shortState,
    shortProgress,
    shortShareUnsupported,
    shortSavedHintVisible,
    handleGenerateShortVideo,
    handleDismissShortVideo,
    handleShareShortVideo,
    handleSaveShortVideo,
  };
}

export default useZoomShortVideo;
