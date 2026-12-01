/**
 * EbikiCoordinatePicker — 絵引座標の目視クリックピッカー（開発専用・第1段階）。
 *
 * 有効条件: NODE_ENV === "development" かつ ?dev=ebiki または ?ebikiPicker=1
 * ズーム中（isZoomed）は座標が狂うため無効。
 *
 * - useEbikiCoordinatePicker: 有効判定・onPick・HUD 状態
 * - EbikiPickerOverlay: 各 section#scene-N 上の透明クリック層（SpotPins と同安全設計）
 * - EbikiCoordinatePickerHud: 左下 HUD（CSV 貼付用テキスト表示）
 */
import styles from "@/styles/EbikiCoordinatePicker.module.css";
import {
  calcOffsetPercentFromClick,
  isEbikiPickerQuery,
  useEbikiCoordinatePicker,
} from "@/hooks/dev/useDevEbikiPicker";

const DEBUG_QUIZ_COORD = false;
function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

export { calcOffsetPercentFromClick, isEbikiPickerQuery, useEbikiCoordinatePicker };

/** セクション上の透明オーバーレイ（SwitcherEmaki 内にマウント） */
export function EbikiPickerOverlay({ linkId, onPick }) {
  const handleClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    const section = e.currentTarget.closest("section");
    if (!section) return;
    const coords = calcOffsetPercentFromClick(e.clientX, section);
    if (!coords) return;
    const rawRect = section.getBoundingClientRect();
    const scrollParent = section.closest(".scrollbar");
    const zoomLayer = section.closest("[data-zoom-scale]");
    logDebug("QUIZ_COORD_SAVE", {
      rawRect: {
        left: rawRect.left,
        top: rawRect.top,
        width: rawRect.width,
        height: rawRect.height,
        clickClientX: e.clientX,
        clickClientY: e.clientY,
      },
      normalizedOrSavedTarget: {
        linkId,
        offsetPercent: coords.offsetPercent,
        leftPct: coords.leftPct,
      },
      containerSize: {
        clientWidth: section.clientWidth,
        clientHeight: section.clientHeight,
      },
      naturalOrScrollSize: scrollParent
        ? {
            clientWidth: scrollParent.clientWidth,
            scrollWidth: scrollParent.scrollWidth,
            scrollLeft: scrollParent.scrollLeft,
          }
        : null,
      zoomScale: zoomLayer
        ? Number(zoomLayer.getAttribute("data-zoom-scale"))
        : null,
      isRtlOrDir: scrollParent
        ? getComputedStyle(scrollParent).direction
        : null,
    });
    onPick?.({
      linkId,
      offsetPercent: coords.offsetPercent,
      leftPct: coords.leftPct,
    });
  };

  return (
    <div
      role="button"
      tabIndex={-1}
      aria-label={`絵引座標ピッカー scene-${linkId}`}
      className={styles.overlay}
      draggable={false}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={handleClick}
    >
      <span className={styles.badge} aria-hidden="true">
        scene-{linkId}
      </span>
    </div>
  );
}

/** 画面左下のトースト HUD */
export function EbikiCoordinatePickerHud({ hudData, onClose }) {
  if (!hudData) return null;

  return (
    <div className={styles.hud} role="status" aria-live="polite">
      <button
        type="button"
        className={styles.hudClose}
        aria-label="閉じる"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClose?.();
        }}
      >
        ×
      </button>
      <div className={styles.hudTitle}>絵引 座標ピッカー</div>
      <div className={styles.hudRow}>
        link_id: <strong>{hudData.linkId}</strong>
      </div>
      <div className={styles.hudRow}>
        offset_percent: <strong>{hudData.offsetPercent}</strong>
        <span style={{ opacity: 0.55 }}> (leftPct {hudData.leftPct})</span>
      </div>
      <div className={styles.hudCsv}>{hudData.labelLine}</div>
      <div className={styles.hudCsv}>CSV: {hudData.csvLine}</div>
      <div className={styles.hudHint}>クリップボードへ TSV をコピー済み</div>
    </div>
  );
}