import styles from "@/styles/EmakiNavigation.module.css";
import {
  faAnglesLeft,
  faAnglesRight,
  faChevronLeft,
  faChevronRight,
  faCircleQuestion,
  faList,
  faPlay,
  faStop,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useContext } from "react";
import ToggleChapter from "@/components/emaki/viewer/ToggleChapter";
import ActionButton from "@/components/emaki/viewer/ActionButton";
import { AppContext } from "@/context/AppContext";
import { useTranslation } from "next-i18next";

/**
 * ナビ: 端移動・前後・見方・【大】自動再生・ズーム・トグル
 * いいね／共有はタイトル横・段タイトル側
 */
const EmakiNavigation = ({
  handleToId,
  data,
  isUIVisible = true,
  isPlayMode = false,
  isAutoScrolling = false,
  onStartPlayMode,
  onStopPlayMode,
  onOpenSectionIndexModal = null,
  showSectionIndex = false,
}) => {
  const endIndex = data.emakis.length - 1;
  const { t } = useTranslation("common");

  const { orientation, openHelpModal, navIndex } = useContext(AppContext);

  const ekotobas = (data.emakis || []).filter((item) => item.cat === "ekotoba");
  const hasChapters = (data.emakis || []).some((item) => item.chapter);
  const currentIdx = ekotobas.reduce(
    (acc, item, i) => (item.linkId <= navIndex ? i : acc),
    0
  );
  const isLtr = data?.readingDirection === "ltr";
  const nextScene = ekotobas[currentIdx + 1];
  const prevScene = ekotobas[currentIdx - 1];

  return (
    <aside
      className={`${styles.container} ${
        orientation === "landscape" ? styles.land : styles.prt
      }`}
      style={{
        opacity: isUIVisible ? 1 : 0,
        pointerEvents: isUIVisible ? "auto" : "none",
        transition: "opacity 0.3s linear",
      }}
    >
      {isLtr ? (
        <>
          <ActionButton
            icon={
              <FontAwesomeIcon
                icon={faAnglesLeft}
                style={{ fontSize: "1.5em" }}
              />
            }
            label={t("viewer.goToStart")}
            onClick={() => handleToId(0)}
            description={t("viewer.goToStart")}
            isUIVisible={isUIVisible}
          />
          {prevScene && (
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={faChevronLeft}
                  style={{ fontSize: "1.5em" }}
                />
              }
              label={t("viewer.previous")}
              description={t("viewer.previous")}
              onClick={() => handleToId(prevScene.linkId)}
              isUIVisible={isUIVisible}
            />
          )}
        </>
      ) : (
        <>
          <ActionButton
            icon={
              <FontAwesomeIcon
                icon={faAnglesLeft}
                style={{ fontSize: "1.5em" }}
              />
            }
            label={t("viewer.goToEnd")}
            onClick={() => handleToId(endIndex)}
            description={t("viewer.goToEnd")}
            isUIVisible={isUIVisible}
          />
          {nextScene && (
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={faChevronLeft}
                  style={{ fontSize: "1.5em" }}
                />
              }
              label={t("viewer.next")}
              description={t("viewer.next")}
              onClick={() => handleToId(nextScene.linkId)}
              isUIVisible={isUIVisible}
            />
          )}
        </>
      )}
      {/* 縦画面通常表示のみ: 絵巻コンテナ内のナビ行に目次アイコンを置く
          （デスクトップはバー内ヘッダー／閉時はピル横へ一本化） */}
      {showSectionIndex &&
        onOpenSectionIndexModal &&
        orientation === "portrait" && (
          <ActionButton
            icon={
              <FontAwesomeIcon
                icon={faList}
                style={{ fontSize: "1.5em" }}
              />
            }
            label={t("viewer.sectionList")}
            description={t("viewer.sectionList")}
            onClick={onOpenSectionIndexModal}
            isUIVisible={isUIVisible}
          />
        )}
      <ActionButton
        icon={
          <FontAwesomeIcon
            icon={faCircleQuestion}
            style={{ fontSize: "1.5em" }}
          />
        }
        label={t("viewer.howToView")}
        description={t("viewer.howToView")}
        onClick={openHelpModal}
        isUIVisible={isUIVisible}
      />
      {(isPlayMode || isAutoScrolling) ? (
        <ActionButton
          icon={
            <FontAwesomeIcon icon={faStop} style={{ fontSize: "1.5em" }} />
          }
          label={t("viewer.stop")}
          description={t("viewer.stopAutoPlay")}
          onClick={isPlayMode ? onStopPlayMode : undefined}
          isUIVisible={isUIVisible}
        />
      ) : (
        onStartPlayMode && (
          <ActionButton
            icon={
              <FontAwesomeIcon icon={faPlay} style={{ fontSize: "1.5em" }} />
            }
            label={t("viewer.autoPlay")}
            description={t("viewer.autoPlay")}
            onClick={onStartPlayMode}
            isUIVisible={isUIVisible}
          />
        )
      )}
      {hasChapters && <ToggleChapter isUIVisible={isUIVisible} />}
      {isLtr ? (
        <>
          {nextScene && (
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={faChevronRight}
                  style={{ fontSize: "1.5em" }}
                />
              }
              label={t("viewer.next")}
              description={t("viewer.next")}
              onClick={() => handleToId(nextScene.linkId)}
              isUIVisible={isUIVisible}
            />
          )}
          <ActionButton
            icon={
              <FontAwesomeIcon
                icon={faAnglesRight}
                style={{ fontSize: "1.5em" }}
              />
            }
            label={t("viewer.goToEnd")}
            onClick={() => handleToId(endIndex)}
            description={t("viewer.goToEnd")}
            isUIVisible={isUIVisible}
          />
        </>
      ) : (
        <>
          {prevScene && (
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={faChevronRight}
                  style={{ fontSize: "1.5em" }}
                />
              }
              label={t("viewer.previous")}
              description={t("viewer.previous")}
              onClick={() => handleToId(prevScene.linkId)}
              isUIVisible={isUIVisible}
            />
          )}
          <ActionButton
            icon={
              <FontAwesomeIcon
                icon={faAnglesRight}
                style={{ fontSize: "1.5em" }}
              />
            }
            label={t("viewer.goToStart")}
            description={t("viewer.goToStart")}
            onClick={() => handleToId(0)}
            isUIVisible={isUIVisible}
          />
        </>
      )}
    </aside>
  );
};

export default EmakiNavigation;
