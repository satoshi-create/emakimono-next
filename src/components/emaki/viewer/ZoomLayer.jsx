/**
 * =============================================================================
 * ZoomLayer.jsx — ズーム＆パンの兄弟オーバーレイ
 * =============================================================================
 * 
 * 【アーキテクチャ上の位置付け】
 * <article>（通常横スクロール）の兄弟要素として entry-container 直下に絶対配置される。
 * ビューポート中央付近のスライス帯（前後スライス）を拡大レンダリングし、
 * pointer / wheel / Escape イベントは useEmakiZoomPan 側で捕捉して背景への透過を遮断する。
 *
 * 【主要 Ref の役割】
 * - stageRef: 表示領域（ビューポート実寸）の測定用
 * - stripRef: スライス帯（コンテンツ実寸・現在の transform 適用先）の測定用
 * - data-zoom-strip="true": useEmakiZoomBridge からの DOM 1点サンプリング用識別子
 */
import { useTranslation } from "next-i18next";
import jaMessages from "../../../../messages/ja.json";
import enMessages from "../../../../messages/en.json";
import { useEffect, useMemo, useState, useRef } from "react";
import { ALL_QUIZZES, findQuizForScrollKey } from "@/data/quiz/index";
import {
  usePanoramaSpots,
  mapPanoramaSpotsToStrip,
} from "@/hooks/emaki/usePanoramaSpots";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookOpen,
  faCamera,
  faEye,
  faEyeSlash,
  faPause,
  faPlay,
  faShareNodes,
  faVideo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import SceneLikeButton from "./SceneLikeButton";
import SpotPins from "./SpotPins";
import SpotEditLayer from "./spotPins/SpotEditLayer";
import { resolveScrollSpotConfig } from "./spotPins/resolveScrollSpotConfig";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";
import {
  recordEmakiLoopVideo,
  resolveShortVideoZoom,
} from "@/utils/emakiVideoRecorder";
import { loadCrossOriginImage } from "./polaroid/usePolaroidPanZoom";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_ZOOM_PAN_SYNC = false;

function logDebug(tag, ...args) {
  if (!DEBUG_ZOOM_PAN_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

// =============================================================================
// ショート動画生成の実測デバッグ（検証完了後は false にして一括停止）
// ※ 既存の logDebug はズーム/パン同期用に使用済みのため、別名で同等のロガーを持つ
// =============================================================================
const DEBUG_SHORT_VIDEO_WORK = true;

function logShortVideoDebug(tag, ...args) {
  if (!DEBUG_SHORT_VIDEO_WORK) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const DEBUG_QUIZ_JUMP_VERIFY = false;

function logJumpVerify(tag, payload) {
  if (!DEBUG_QUIZ_JUMP_VERIFY) return;
  const time = performance.now().toFixed(1);
  console.log(
    `%c[${time}ms][${tag}]`,
    "color: #ef4444; font-weight: bold;",
    JSON.stringify(payload)
  );
}

const ZoomLayer = ({
  isZoomed,
  scale,
  panX,
  panY,
  zoomRef,
  stageRef,
  stripRef,
  zoomIn,
  zoomOut,
  resetZoom,
  onCapture,
  handlers,
  slices = [],
  // 中心スライスの key（＝絵巻 index）。eager 読み込みの判定に使う
  centerKey,
  data,
  ebikiPickerEnabled = false,
  onSelectSpot,
  selectedSpotId,
  isLtr = false,
  orientation = "",
  isZoomPlaying = false,
  onToggleZoomPlay,
  onOpenCommentary,
  workTitle = "",
  sceneHeading = "",
  // 解説パネル（コメンタリーバー）が開いているか。
  // 開いている間は段タイトルがパネル側ヘッダーに表示されるため、下部キャプションでは重複表示しない。
  isCommentaryExpanded = false,
  // 縦画面ズーム右端バー: コメンタリーバーと同一のシーン単位いいね／共有データ
  sceneLikeIndex = null,
  sceneLikeChapter = "",
  sceneShareTitle = "",
  sceneShareUrl = "",
}) => {
  const { t, i18n } = useTranslation("common");
  const locale = (i18n?.language || "ja").slice(0, 2);
  // 新規ボタン文言は messages/{ja,en}.json の zoomLayer 名前空間から取得する。
  // /fr・/es 等の ja 以外のロケールは英語辞書（en.json）へフォールバックする。
  const zoomMessages =
    (locale === "ja" ? jaMessages : enMessages).zoomLayer ?? {};
  const isPortrait = orientation === "portrait";
  const stripClassName = [
    "flex items-center h-full w-max flex-none origin-center antialiased",
    isLtr ? "flex-row" : "flex-row-reverse",
    "data-[animate-transition=true]:[transition:transform_0.55s_cubic-bezier(0.22,1,0.36,1)]",
  ].join(" ");
  const { isEditSpotsMode } = useSpotEditQueryMode();

  // [1] 状態管理 (State)
  const [showHint, setShowHint] = useState(true);
  // SNSショート風クリーン表示（画面録画向け）: ON の間は他の操作 UI を隠す
  const [isCleanMode, setIsCleanMode] = useState(false);
  const prevTransformRef = useRef({ scale: null, panX: null, panY: null });

  // [1.5] ワンタップ9:16ショート動画（ポラロイドを挟まないパターンA導線）
  // idle → generating → ready / error を上部ピルトーストで表現し、
  // 完了後にユーザー操作（シェア／保存）でネイティブ共有・DLを直接実行する。
  const [shortState, setShortState] = useState("idle");
  const [shortProgress, setShortProgress] = useState(0);
  const [shortVideo, setShortVideo] = useState(null); // { blob, filename, mimeType }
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
  // ファイル直接共有に非対応だった場合の案内表示フラグ（無言ダウンロードの防止）
  const [shortShareUnsupported, setShortShareUnsupported] = useState(false);

  // 動画ファイル直接共有（Web Share API Level 2）の対応可否。
  // 判定は生成結果に依存させず、動画 Blob 相当のダミーで一度だけ行う。
  // PCブラウザ・ローカルHTTP（非HTTPS）開発環境では false になり、
  // 「自動保存＋短文トースト」の導線へ切り替える。
  // MP4 / WebM の双方を probe する（端末により受理する MIME が異なるため）。
  const canShareShortFile = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    if (typeof navigator.share !== "function") return false;
    if (typeof navigator.canShare !== "function") return false;
    if (typeof File !== "function") return false;
    try {
      const probes = [
        { type: "video/mp4", name: "probe.mp4" },
        { type: "video/webm", name: "probe.webm" },
      ];
      return probes.some(({ type, name }) => {
        const probe = new File([new Blob(["probe"], { type })], name, { type });
        return navigator.canShare({ files: [probe] });
      });
    } catch {
      return false;
    }
  }, []);

  const stopIfSpotLikeControl = (e) => {
    if (e.target?.closest?.("button")) {
      e.stopPropagation();
    }
  };

  // コメンタリーバー内起点の pointer はパン開始しない（兄弟オーバーレイ経由の保険）
  const guardedHandlers = useMemo(() => {
    if (!handlers) return handlers;
    const skipIfBar = (fn) => (e) => {
      if (e?.target?.closest?.("[data-commentary-bar]")) return;
      return fn?.(e);
    };
    return {
      ...handlers,
      onPointerDown: skipIfBar(handlers.onPointerDown),
      onPointerMove: skipIfBar(handlers.onPointerMove),
      onPointerUp: skipIfBar(handlers.onPointerUp),
      onPointerCancel: skipIfBar(handlers.onPointerCancel),
    };
  }, [handlers]);

  // [2] 同期・副作用 (Effects)
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowHint(false);
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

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

  // [3] パノラマ座標写像 (Pure Logic)
  const quizQuestions = useMemo(() => {
    const quizDef = findQuizForScrollKey(data, ALL_QUIZZES);
    return Boolean(quizDef) && quizDef?.questions ? quizDef.questions : [];
  }, [data]);

  const { panoramaSpots } = usePanoramaSpots(
    data,
    quizQuestions,
    data?.titleen,
  );
  const spotConfig = useMemo(
    () => resolveScrollSpotConfig(data),
  [data]
  );
  const usePanoramaStripSpots = spotConfig.usePanoramaStrip;

  const mappedStripSpots = useMemo(
    () => mapPanoramaSpotsToStrip(panoramaSpots, data?.emakis, slices, data?.readingDirection),
    [panoramaSpots, data?.emakis, slices]
  );

  useEffect(() => {
    if (!isZoomed) return;

    const prev = prevTransformRef.current;
    if (prev.scale === scale && prev.panX === panX && prev.panY === panY) return;

    const rafId = requestAnimationFrame(() => {
      const stripEl = stripRef.current;
      const stageEl = stageRef?.current;
      const pinLayerEl = stripEl?.querySelector?.("[data-spotpins-layer]");
      const firstSliceEl = stripEl?.querySelector?.("[data-scene-index]");
      const appliedScale =
        Number.isFinite(scale) && scale > 0 ? scale : 1;
      const appliedPanX = Number.isFinite(panX) ? panX : 0;
      const appliedPanY = Number.isFinite(panY) ? panY : 0;
      logJumpVerify("QUIZ_JUMP_VERIFY", {
        phase: "zoomLayerDomApply",
        cssTransform: {
          scale: appliedScale,
          panX: appliedPanX,
          panY: appliedPanY,
          transform: stripEl?.style?.transform ?? null,
        },
        stripBoundingRect: stripEl?.getBoundingClientRect
          ? {
              x: stripEl.getBoundingClientRect().x,
              y: stripEl.getBoundingClientRect().y,
              width: stripEl.getBoundingClientRect().width,
              height: stripEl.getBoundingClientRect().height,
            }
          : null,
        stageBoundingRect: stageEl?.getBoundingClientRect
          ? {
              x: stageEl.getBoundingClientRect().x,
              y: stageEl.getBoundingClientRect().y,
              width: stageEl.getBoundingClientRect().width,
              height: stageEl.getBoundingClientRect().height,
            }
          : null,
      });
      logDebug("ZOOM:panSync", {
        scale,
        panX,
        panY,
        stripTransform: stripEl?.style?.transform,
        stripRect: stripEl?.getBoundingClientRect?.(),
        stripClientWidth: stripEl?.clientWidth,
        stripScrollWidth: stripEl?.scrollWidth,
        pinLayerRect: pinLayerEl?.getBoundingClientRect?.(),
        firstSliceRect: firstSliceEl?.getBoundingClientRect?.(),
        sampleSpot: mappedStripSpots?.[0]
          ? {
              id: mappedStripSpots[0].id,
              x: mappedStripSpots[0].x,
              y: mappedStripSpots[0].y,
            }
          : null,
      });
    });

    prevTransformRef.current = { scale, panX, panY };
    return () => cancelAnimationFrame(rafId);
  }, [isZoomed, scale, panX, panY, mappedStripSpots, stripRef, stageRef]);

  const panoramaLinkId = data?.linkId ?? slices[0]?.linkId;

  // [4] ビューポート・キャンバス描画 (View)
  // 非表示時はレンダリングを完全にスキップ
  if (!isZoomed) return null;
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const safePanX = Number.isFinite(panX) ? panX : 0;
  const safePanY = Number.isFinite(panY) ? panY : 0;
  // 「保存しました」の短文へ切り替える条件:
  // 非対応環境（PCブラウザ・非HTTPS）で自動保存した場合、または共有に失敗した場合。
  const shortSavedHintVisible = !canShareShortFile || shortShareUnsupported;

  // 画面最下部の極細プログレスバー: panX の可動域に対する現在位置（0〜1）
  // 絵巻様式（RTL）は右端で 0% → 左端で 100%（右から左へ進行）。
  // LTR のみ左端 0% → 右端 100% に反転する。
  const zoomProgress = (() => {
    const stageW = stageRef?.current?.clientWidth || 0;
    const contentW = stripRef?.current?.offsetWidth || 0;
    if (!stageW || !contentW) return null;
    const maxPan = Math.max(0, (contentW * safeScale - stageW) / 2);
    if (!maxPan) return 0;
    // 右端（panX = -maxPan）= 0 / 左端（panX = +maxPan）= 1
    const fromRight = Math.min(1, Math.max(0, (safePanX + maxPan) / (maxPan * 2)));
    return isLtr ? 1 - fromRight : fromRight;
  })();

  // 縦積みアクションバー（SNSショート風）は背景なしの白抜きアイコン＋極小ラベルで統一


  // ---------------------------------------------------------------------------
  // [フロー 4] キャプチャボタン押下ハンドラ（デバッグ計測付き）
  // ---------------------------------------------------------------------------
  const handleCaptureClick = () => {
    if (stripRef?.current) {
      const rect = stripRef.current.getBoundingClientRect();
      const imgs = Array.from(stripRef.current.querySelectorAll("img[data-scene-index]"));
      logDebug("CaptureTriggered", {
        stripRect: { left: rect.left.toFixed(1), width: rect.width.toFixed(1) },
        renderedImages: imgs.map((img) => ({
          sceneIndex: img.dataset.sceneIndex,
          rectLeft: img.getBoundingClientRect().left.toFixed(1),
          rectWidth: img.getBoundingClientRect().width.toFixed(1),
        })),
      });
    }
    // 切り出しは常にポラロイドモーダル（"polaroid" モード）で開く
    if (onCapture) onCapture("polaroid");
  };

  // 右端縦積みバー: 現在のシーンURL＋タイトルを共有（ネイティブ共有→不可時はコピー）
  const handleShareScene = async () => {
    const url =
      sceneShareUrl ||
      (typeof window !== "undefined" ? window.location.href : "");
    const shareTitleText = sceneShareTitle || workTitle || "";
    if (!url) return;
    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          title: shareTitleText,
          text: shareTitleText,
          url,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          shareTitleText ? `${shareTitleText}\n${url}` : url
        );
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("[ZoomLayer] Share failed:", err);
      }
    }
  };

  // 右端縦積みバー「ショート」: ポラロイドモーダルを開かず、現在の表示位置から
  // ヘッドレスで9:16ループ動画を生成し、上部ピルトーストで受け渡す（パターンA）
  const handleGenerateShortVideo = async () => {
    if (shortState === "generating") return;
    const stripEl = stripRef?.current;
    const stageEl = stageRef?.current;
    if (!stripEl) return;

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
    if (!targetImg) return;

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
        naturalW,
        naturalH,
        domCurrentSrc: String(targetImg.currentSrc || targetImg.src || "").slice(0, 240),
        domComplete: targetImg.complete,
        domCrossOrigin: targetImg.crossOrigin ?? null,
      });

      if (!naturalW || !naturalH) {
        logShortVideoDebug("SHORT:sourceImageError", {
          sceneIndex,
          srcUrl: String(srcUrl || "").slice(0, 240),
          message: "Image not loaded",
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
        sceneIndex,
        naturalW,
        naturalH,
        stageW,
        stageH,
        visibleW,
        visibleH,
        centerPoint,
        recordZoom,
        title: workTitle || "",
        chapterTitle: sceneHeading || "",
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
        runId,
        sceneIndex,
        blobSize: blob.size,
        blobType: blob.type,
        resolvedMimeType: mimeType,
        filename: result?.filename ?? null,
        canShareShortFile,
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
        runId,
        name: err?.name ?? null,
        message: err?.message ?? String(err),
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

  // 生成結果の MIME が ";codecs=..." 付きでも、File には純粋なベース MIME を渡す
  // （Web Share API は codecs 付き MIME を「共有不可」と判定する端末があるため）
  const toBaseVideoMime = (mime) =>
    typeof mime === "string" && mime.includes("video/mp4")
      ? "video/mp4"
      : "video/webm";

  // ネイティブ共有（navigator.share）: 非対応環境は保存＋明示的な案内へフォールバック
  const handleShareShortVideo = async () => {
    if (!shortVideo?.blob) return;
    const baseMime = toBaseVideoMime(shortVideo.mimeType || shortVideo.blob.type);
    // マウント時のダミー判定ではなく、実際に生成した File で canShare を評価する
    const file = new File([shortVideo.blob], shortVideo.filename, { type: baseMime });
    const canShareThisFile =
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

  return (
    <div
      ref={zoomRef}
      data-zoom-layer="true"
      className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden overscroll-contain bg-[#f5f0e6] cursor-grab select-none touch-none active:cursor-grabbing [animation:zoomLayerFadeIn_180ms_ease-out] motion-reduce:animate-none"
      role="dialog"
      aria-modal="true"
      aria-label={zoomMessages.dialogLabel || "Zoom view"}
      {...guardedHandlers}
    >
      {/* ビューポート測定用ステージ */}
      <div
        ref={stageRef}
        className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
      >
        {/*
          パノラマストリップコンテナ
          - data-zoom-strip="true": useEmakiZoomBridge の handleCaptureFromZoom が
            画面中央と交差するスライスを特定するためのサンプリングターゲット
        */}
        <div
          ref={stripRef}
          data-zoom-strip="true"
          className={stripClassName}
          style={{
            position: "relative",
            width: "max-content",
            minWidth: "100%",
            transform: `translate(${safePanX}px, ${safePanY}px) scale(${safeScale})`,
          }}
        >
          {slices.map((s) => {
            const aspectStyle =
              Number.isFinite(s.srcWidth) &&
              s.srcWidth > 0 &&
              Number.isFinite(s.srcHeight) &&
              s.srcHeight > 0
                ? { aspectRatio: `${s.srcWidth} / ${s.srcHeight}` }
                : undefined;

            return (
              <div
                key={s.key}
                data-scene-index={s.key}
                style={{
                  position: "relative",
                  display: "inline-block",
                  height: "100%",
                  pointerEvents: "auto",
                  ...aspectStyle,
                }}
                onPointerDown={stopIfSpotLikeControl}
                onPointerUp={stopIfSpotLikeControl}
                onTouchStart={stopIfSpotLikeControl}
                onTouchEnd={stopIfSpotLikeControl}
              >
                <img
                  data-scene-index={s.key}
                  className="block h-full w-auto max-w-none max-h-none object-contain flex-none pointer-events-none select-none [image-rendering:auto] [-webkit-user-drag:none]"
                  src={s.src}
                  alt=""
                  draggable={false}
                  loading={s.key === centerKey ? "eager" : "lazy"}
                  fetchpriority={s.key === centerKey ? "high" : "low"}
                  onError={() => {
                    if (process.env.NODE_ENV !== "production") {
                      console.warn("[ZoomLayer] ImageLoadError", { key: s.key, src: s.src });
                    }
                  }}
                  style={{
                    display: "block",
                    height: "100%",
                    width: "auto",
                    marginInlineEnd: "-1.5px",
                    transform: "scaleX(1.002)",
                    ...aspectStyle,
                  }}
                />
                {!usePanoramaStripSpots && s.spots?.length > 0 && !isEditSpotsMode && (
                  <SpotPins
                    spots={s.spots ?? []}
                    linkId={s.linkId}
                    zoomScale={safeScale}
                    data={data}
                    ebikiPickerEnabled={ebikiPickerEnabled}
                    onSelectSpot={onSelectSpot}
                    selectedSpotId={selectedSpotId}
                    getSpotKindClass={spotConfig.getSpotKindClass}
                  />
                )}
              </div>
            );
          })}
          {usePanoramaStripSpots && !isEditSpotsMode && (
            <SpotPins
              spots={mappedStripSpots}
              linkId={panoramaLinkId}
              zoomScale={safeScale}
              data={data}
              ebikiPickerEnabled={ebikiPickerEnabled}
              onSelectSpot={onSelectSpot}
              selectedSpotId={selectedSpotId}
              getSpotKindClass={spotConfig.getSpotKindClass}
            />
          )}
          {isEditSpotsMode && (
            <SpotEditLayer
              spots={mappedStripSpots.length ? mappedStripSpots : panoramaSpots}
              isPanorama
              linkId={panoramaLinkId}
              zoomScale={safeScale}
              data={data}
              onSelectSpot={onSelectSpot}
              selectedSpotId={selectedSpotId}
              masterSpots={spotConfig.masterSpots}
              getSpotKindClass={spotConfig.getSpotKindClass}
            />
          )}
        </div>
      </div>

      {/* 縦画面ズーム: 上部プレイヤーバー（閉じる・自動再生・クリーン表示） */}
      {isPortrait && (
        <div
          className="absolute top-3 left-3 z-[70] flex items-center gap-2 pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={resetZoom}
            aria-label="Reset zoom"
            title={t("viewer.zoomResetTitle")}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.9rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={onToggleZoomPlay}
            aria-label={
              isZoomPlaying ? zoomMessages.pauseAutoPlay : zoomMessages.autoPlay
            }
            title={
              isZoomPlaying ? zoomMessages.pauseAutoPlay : zoomMessages.autoPlay
            }
            aria-pressed={Boolean(isZoomPlaying)}
          >
            <FontAwesomeIcon icon={isZoomPlaying ? faPause : faPlay} />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={() => setIsCleanMode((v) => !v)}
            aria-label={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            title={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            aria-pressed={isCleanMode}
          >
            <FontAwesomeIcon icon={isCleanMode ? faEyeSlash : faEye} />
          </button>
        </div>
      )}

      {/* 縦画面ズーム: 上部中央のコンパクトなピルトースト（生成中 → 準備完了） */}
      {isPortrait && shortState !== "idle" && (
        <div
          className="pointer-events-auto absolute left-1/2 top-14 z-[75] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 bg-black/70 px-4 py-2.5 text-[11px] font-semibold leading-none text-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] backdrop-blur-xs"
          role="status"
          aria-live="polite"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {shortState === "generating" && (
            <>
              <span aria-hidden="true">🎬</span>
              <span className="whitespace-nowrap text-white/90">
                {zoomMessages.shortVideoGenerating || "Generating video"} {shortProgress}%
              </span>
            </>
          )}
          {shortState === "ready" && (
            <>
              <span aria-hidden="true">✅</span>
              {shortSavedHintVisible ? (
                // 縦1文字ずつ折り返されないよう、幅の下限を与えて2行以内に収める短文のみ表示
                <span className="min-w-[9rem] max-w-[15rem] text-left text-[11px] font-medium leading-snug text-white/90">
                  {shortShareUnsupported
                    ? zoomMessages.shortVideoShareFailed ||
                      "Saved to device because direct sharing is unsupported."
                    : zoomMessages.shortVideoSaved ||
                      "Video saved to your device"}
                </span>
              ) : (
                <span className="whitespace-nowrap">
                  {zoomMessages.shortVideoReady || "Ready!"}
                </span>
              )}
              {!shortSavedHintVisible && canShareShortFile && (
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-none text-white transition-transform duration-150 active:scale-95"
                  onClick={handleShareShortVideo}
                >
                  <span aria-hidden="true">📤</span>
                  <span className="whitespace-nowrap">
                    {zoomMessages.shortVideoShare || "Share"}
                  </span>
                </button>
              )}
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-none text-white transition-transform duration-150 active:scale-95"
                onClick={handleSaveShortVideo}
                aria-label={zoomMessages.shortVideoSave || "Save"}
                title={zoomMessages.shortVideoSave || "Save"}
              >
                <span aria-hidden="true">⬇️</span>
                {!shortSavedHintVisible && (
                  <span className="whitespace-nowrap">
                    {zoomMessages.shortVideoSave || "Save"}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[13px] leading-none text-white/80"
                onClick={handleDismissShortVideo}
                aria-label={zoomMessages.shortVideoClose || "Close"}
                title={zoomMessages.shortVideoClose || "Close"}
              >
                ×
              </button>
            </>
          )}
          {shortState === "error" && (
            <>
              <span className="whitespace-nowrap text-white/90">
                {zoomMessages.shortVideoError || "Video generation failed"}
              </span>
              <button
                type="button"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[13px] leading-none text-white/80"
                onClick={handleDismissShortVideo}
                aria-label={zoomMessages.shortVideoClose || "Close"}
                title={zoomMessages.shortVideoClose || "Close"}
              >
                ×
              </button>
            </>
          )}
        </div>
      )}

      {/* 縦画面ズーム: 右端の縦積みアクション（いいね / 切り出し / ショート / 共有） */}
      {isPortrait && !isCleanMode && (
        <div
          className="absolute right-3 bottom-24 z-[70] flex flex-col items-center gap-4 pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {typeof sceneLikeIndex === "number" ? (
            <div className="flex flex-col items-center gap-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] text-[1.15rem]">
              <SceneLikeButton
                titleen={data?.titleen}
                title={data?.title}
                chapter={sceneLikeChapter}
                index={sceneLikeIndex}
                variant="overlay"
              />
              <span className="text-[10px] font-medium leading-none text-white drop-shadow">
                {zoomMessages.likeShort || "Like"}
              </span>
            </div>
          ) : null}
          {onCapture && (
            <button
              type="button"
              className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white"
              onClick={handleCaptureClick}
              aria-label={zoomMessages.captureShort || "Crop"}
              title={zoomMessages.captureShort || "Crop"}
            >
              <FontAwesomeIcon
                icon={faCamera}
                className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
              />
              <span className="text-[10px] font-medium leading-none text-white drop-shadow">
                {zoomMessages.captureShort || "Crop"}
              </span>
            </button>
          )}
          {/* ワンタップ9:16ショート生成（ポラロイドを挟まないパターンA導線） */}
          <button
            type="button"
            className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white disabled:opacity-50 disabled:cursor-default"
            onClick={handleGenerateShortVideo}
            disabled={shortState === "generating"}
            aria-label={zoomMessages.shortVideo || "Short"}
            title={zoomMessages.shortVideo || "Short"}
          >
            <FontAwesomeIcon
              icon={faVideo}
              className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
            />
            <span className="text-[10px] font-medium leading-none text-white drop-shadow">
              {zoomMessages.shortVideo || "Short"}
            </span>
          </button>
          <button
            type="button"
            className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white"
            onClick={handleShareScene}
            aria-label={zoomMessages.shareShort || "Share"}
            title={zoomMessages.shareShort || "Share"}
          >
            <FontAwesomeIcon
              icon={faShareNodes}
              className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
            />
            <span className="text-[10px] font-medium leading-none text-white drop-shadow">
              {zoomMessages.shareShort || "Share"}
            </span>
          </button>
        </div>
      )}

      {!isPortrait && (
        <div
          className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 z-[70] flex -translate-x-1/2 items-center gap-1 rounded-[var(--radius-control,6px)] bg-[var(--clr-surface)] p-1 [font-family:var(--font-ui)] shadow-[0_1px_4px_rgb(0_0_0_/_12%)] pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {showHint && (
            <div className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap bg-[rgba(30,30,30,0.88)] px-3 py-1.5 text-[0.78rem] text-white shadow-[0_2px_10px_rgba(0,0,0,0.25)] [animation:zoomHintFadeInOut_3.2s_ease_forwards]">
              {t("viewer.zoomWheelHint")}
            </div>
          )}
          {/* ズームアウトボタン */}
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={zoomOut}
            aria-label="Zoom out"
            title={t("viewer.zoomOutTitle")}
          >
            −
          </button>
          {/* 現在の倍率表示（%） */}
          <span
            className="min-w-[2.5rem] text-center text-[0.75rem] text-[var(--clr-text-muted)]"
            title={t("viewer.zoomWheelHint")}
            style={{ cursor: "help" }}
          >
            {Math.round(safeScale * 100)}%
          </span>
          {/* ズームインボタン */}
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={zoomIn}
            aria-label="Zoom in"
            title={t("viewer.zoomInTitle")}
          >
            ＋
          </button>
          {/* ポラロイドキャプチャボタン（ズーム中撮影） */}
          {onCapture && (
            <button
              type="button"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
              onClick={handleCaptureClick}
              aria-label="Capture polaroid from zoom"
              title={t("viewer.zoomPolaroidCapture")}
            >
              <FontAwesomeIcon icon={faCamera} />
            </button>
          )}
          {/* ズーム解除（閉じる）ボタン */}
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={resetZoom}
            aria-label="Reset zoom"
            title={t("viewer.zoomResetTitle")}
          >
            ×
          </button>
        </div>
      )}

      {/* 縦画面ズーム: 下端の黒グラデーション上にタイトル＋解説ピル＋章見出しを重ねる */}
      {isPortrait && !isCleanMode && (workTitle || sceneHeading || onOpenCommentary) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pb-4 pt-12">
          <div className="max-w-[calc(100%-4.5rem)] text-white drop-shadow-sm">
            <div className="flex items-center gap-2">
              {workTitle ? (
                <p className="m-0 min-w-0 truncate text-sm font-bold leading-tight">
                  {workTitle}
                </p>
              ) : null}
              {onOpenCommentary ? (
                <button
                  type="button"
                  className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-white/20 px-2.5 py-1 text-[11px] font-semibold leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
                  onClick={onOpenCommentary}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label={zoomMessages.commentaryShort || "Commentary"}
                  title={zoomMessages.commentaryShort || "Commentary"}
                >
                  <FontAwesomeIcon icon={faBookOpen} className="text-[11px]" />
                  <span>{zoomMessages.commentaryShort || "Commentary"}</span>
                </button>
              ) : null}
            </div>
            {sceneHeading && !isCommentaryExpanded ? (
              <p className="m-0 mt-1.5 max-w-full text-xs leading-snug text-white/90 line-clamp-2">
                {sceneHeading}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {/* 画面最下部: 絵巻全体のスクロール進捗（panX 可動域に対する現在位置） */}
      {!isCleanMode && zoomProgress != null && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[75] h-[2.5px] bg-black/10"
          role="progressbar"
          aria-label={zoomMessages.progressLabel || "Position"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(zoomProgress * 100)}
        >
          <div
            className={`absolute inset-y-0 bg-[var(--clr-accent)] ${
              isLtr ? "left-0" : "right-0"
            }`}
            style={{ width: `${Math.max(2, zoomProgress * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default ZoomLayer;