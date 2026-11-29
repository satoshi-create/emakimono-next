import { EbikiPickerOverlay } from "@/components/dev/EbikiCoordinatePicker";
import EmakiImage from "@/components/emaki/viewer/EmakiImage";
import { SceneChapterOverlay } from "@/components/emaki/viewer/SceneChapterOverlay";
import SpotPins from "@/components/emaki/viewer/SpotPins";
import SpotEditLayer from "@/components/emaki/viewer/spotPins/SpotEditLayer";
import { resolveScrollSpotConfig } from "@/components/emaki/viewer/spotPins/resolveScrollSpotConfig";
import { useSwitcherEmakiState } from "@/components/emaki/viewer/useSwitcherEmakiState";
import { AppContext } from "@/context/AppContext";
import { sceneSectionId } from "@/utils/emakiSceneDom";
import { useRouter } from "next/router";
import { forwardRef, useContext, useMemo, useState } from "react";

/** 絵巻シーンを cat に応じて image / ekotoba に振り分け。幅は section 常置・中身は mountContent。 */
const SwitcherEmaki = forwardRef(
  (
    {
      cat,
      data,
      item,
      index,
      src,
      backgroundImage,
      selectedRef,
      navIndex,
      scroll,
      uniqueIndex,
      isPlayMode,
      sceneIndex,
      mountContent = true,
      floatLandscape = false,
      ebikiPickerEnabled = false,
      onEbikiPick,
      onSelectSpot,
      selectedSpotId,
    },
    ref
  ) => {
    const { orientation, toggleFullscreen, chapterToggle, handleToId } =
      useContext(AppContext);
    const { locale } = useRouter();
    const isLtr = data?.readingDirection === "ltr";
    const spotConfig = useMemo(
      () => resolveScrollSpotConfig(data),
      [data]
    );
    const usePanoramaStripSpots = spotConfig.usePanoramaStrip;
    const [editFrontSliceIdx, setEditFrontSliceIdx] = useState(null);

    const {
      isSupportedCat,
      isImage,
      isByobu,
      isEditSpotsMode,
      chapterTitle,
      showChapterTitle,
      spots,
      sectionStyle,
      sectionWithChapterStyle,
      setActiveSliceIdx,
    } = useSwitcherEmakiState({
      cat,
      data,
      item,
      index,
      locale,
      orientation,
      toggleFullscreen,
      chapterToggle,
      floatLandscape,
      ebikiPickerEnabled,
    });

    if (!isSupportedCat) {
      return null;
    }

    const sectionClass = undefined;

    if (!mountContent) {
      return (
        <section
          ref={ref}
          id={sceneSectionId(index)}
          className={sectionClass}
          style={sectionStyle}
        >
          <div
            className="section"
            style={{ width: "100%", height: "100%" }}
            aria-hidden
          />
        </section>
      );
    }

    const editSliceStackStyle =
      isEditSpotsMode && isImage
        ? {
            zIndex: editFrontSliceIdx === index ? 55 : 1,
            position: sectionWithChapterStyle?.position ?? "relative",
          }
        : null;

    return (
      <section
        ref={ref}
        id={sceneSectionId(index)}
        className={sectionClass}
        style={{ ...sectionWithChapterStyle, ...editSliceStackStyle }}
        onPointerDownCapture={() => {
          setActiveSliceIdx(index);
          if (isEditSpotsMode && isImage) setEditFrontSliceIdx(index);
        }}
      >
        {item?.src ? (
          <div
            style={{ position: "relative", zIndex: isEditSpotsMode ? 0 : 1 }}
          >
            <EmakiImage
              key={index}
              item={{
                ...item,
                index,
                scroll,
                selectedRef,
                navIndex,
                uniqueIndex,
              }}
              isPlayMode={isPlayMode}
              sceneIndex={sceneIndex}
              emakiId={data?.titleen}
              isByobu={isByobu}
            />
          </div>
        ) : null}

        {showChapterTitle ? (
          <SceneChapterOverlay
            chapterTitle={chapterTitle}
            index={index}
            locale={locale}
            onSelectChapter={handleToId}
            orientation={orientation}
            title={data?.title}
            titleen={data?.titleen}
            isLtr={isLtr}
          />
        ) : null}

        {isImage && !usePanoramaStripSpots && spots?.length ? (
          <SpotPins
            spots={spots ?? []}
            sliceIndex={index}
            linkId={item.linkId}
            data={data}
            ebikiPickerEnabled={ebikiPickerEnabled}
            onSelectSpot={onSelectSpot}
            selectedSpotId={selectedSpotId}
            getSpotKindClass={spotConfig.getSpotKindClass}
          />
        ) : null}

        {isImage && !usePanoramaStripSpots && isEditSpotsMode ? (
          <SpotEditLayer
            spots={spots ?? []}
            sliceIndex={index}
            linkId={item.linkId}
            data={data}
            onSelectSpot={onSelectSpot}
            selectedSpotId={selectedSpotId}
            masterSpots={spotConfig.masterSpots}
            getSpotKindClass={spotConfig.getSpotKindClass}
          />
        ) : null}

        {isImage && ebikiPickerEnabled ? (
          <EbikiPickerOverlay
            linkId={item.linkId ?? index}
            onPick={onEbikiPick}
          />
        ) : null}
      </section>
    );
  }
);

SwitcherEmaki.displayName = "SwitcherEmaki";

export default SwitcherEmaki;