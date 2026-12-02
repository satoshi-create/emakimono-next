/**
 * 開発専用: 絵引座標ピッカー（?ebikiPicker=1 / ?dev=ebiki）
 * 本番オーケストレータは本フックのみ接続する。
 */
import { triggerEbikiSpotlight } from "@/utils/triggerEbikiSpotlight";
import { useRouter } from "next/router";
import { useCallback, useState } from "react";

export function isEbikiPickerQuery(query) {
  if (!query) return false;
  return query.dev === "ebiki" || query.ebikiPicker === "1";
}

export function calcOffsetPercentFromClick(clientX, sectionEl) {
  if (!sectionEl) return null;
  const rect = sectionEl.getBoundingClientRect();
  if (!rect.width) return null;
  const leftPct = ((clientX - rect.left) / rect.width) * 100;
  const offsetPercent = Math.min(
    100,
    Math.max(0, Math.round((100 - leftPct) * 10) / 10)
  );
  return {
    offsetPercent,
    leftPct: Math.round(leftPct * 10) / 10,
  };
}

export default function useDevEbikiPicker({ handleToId, isZoomed = false } = {}) {
  const router = useRouter();
  const [hudData, setHudData] = useState(null);

  const enabled =
    process.env.NODE_ENV === "development" &&
    isEbikiPickerQuery(router.query) &&
    !isZoomed;

  const onPick = useCallback(
    ({ linkId, offsetPercent, leftPct }) => {
      triggerEbikiSpotlight(linkId, offsetPercent);
      if (typeof handleToId === "function") {
        handleToId(linkId, {
          realign: false,
          offsetPercent,
          behavior: "smooth",
        });
      }

      const csvLine = `${offsetPercent},${linkId}`;
      const labelLine = `link_id: ${linkId}, offset_percent: ${offsetPercent}`;
      setHudData({ linkId, offsetPercent, leftPct, csvLine, labelLine });

      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(`${offsetPercent}\t${linkId}`)
          .catch(() => {});
      }
    },
    [handleToId]
  );

  const clearHud = useCallback(() => setHudData(null), []);

  return { enabled, onPick, hudData, clearHud };
}

/** @deprecated 互換: UI 部品側の import 名 */
export const useEbikiCoordinatePicker = useDevEbikiPicker;