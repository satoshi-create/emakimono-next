/**
 * SceneCommentaryBar — 表示用派生値（useMemo 集約）。
 */
import { useMemo } from "react";
import {
  computeActiveSliceNumber,
  deriveHasBody,
  derivePlainBody,
  readMoreLabelForLocale,
  resolveActiveGeoSpot,
  resolveBaseShareTitle,
} from "@/components/emaki/commentary/sceneCommentaryBarDerived";

export function useSceneCommentaryBarDerived({
  data,
  navIndex,
  locale,
  title,
  titleen,
  emaki,
  byobu,
  allSpots,
  selectedSpot,
}) {
  const activeSliceNumber = useMemo(
    () => computeActiveSliceNumber(data, navIndex, emaki.current),
    [data, navIndex, emaki.current]
  );

  const baseShareTitle = useMemo(
    () => resolveBaseShareTitle(data, locale),
    [data, locale]
  );

  const activeGeoSpot = useMemo(
    () => resolveActiveGeoSpot(titleen, byobu, selectedSpot),
    [titleen, byobu, selectedSpot]
  );

  const chapterTitle = useMemo(
    () =>
      byobu.isByobuSpotMode
        ? byobu.byobuChapterTitle(allSpots.length)
        : emaki.emakiChapterTitle(),
  [byobu, allSpots.length, emaki]
  );

  const spotDisplay = useMemo(
    () =>
      byobu.isByobuSpotMode ? byobu.spotDisplay : emaki.emakiSpotDisplay,
    [byobu, emaki.emakiSpotDisplay]
  );

  const plainBody = useMemo(() => derivePlainBody(emaki), [emaki]);

  const hasBody = useMemo(
    () => deriveHasBody(byobu, spotDisplay, emaki, plainBody),
    [byobu, spotDisplay, emaki, plainBody]
  );

  const showModeTabs = useMemo(
    () => !byobu.isByobuSpotMode && emaki.availableModes.length >= 1,
    [byobu.isByobuSpotMode, emaki.availableModes.length]
  );

  const readMoreLabel = useMemo(
    () => readMoreLabelForLocale(locale),
    [locale]
  );

  const hasMultipleSections = useMemo(
    () =>
      byobu.isByobuSpotMode ? allSpots.length > 1 : emaki.hasMultipleSections,
    [byobu.isByobuSpotMode, allSpots.length, emaki.hasMultipleSections]
  );

  return {
    activeSliceNumber,
    baseShareTitle,
    activeGeoSpot,
    chapterTitle,
    spotDisplay,
    plainBody,
    hasBody,
    showModeTabs,
    readMoreLabel,
    hasMultipleSections,
  };
}