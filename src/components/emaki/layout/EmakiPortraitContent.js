import EmakiConteiner from "@/components/emaki/layout/EmakiConteiner";
import EmakiMetadataSection from "@/components/emaki/layout/EmakiMetadataSection";
import CommentarySectionIndex from "@/components/emaki/commentary/CommentarySectionIndex";
import ViewerDiscoveryRail from "@/components/discovery/ViewerDiscoveryRail";
import CustomTagCloud from "@/components/keyword/CustomTagCloud";
import { AppContext } from "@/context/AppContext";
import styles from "@/components/emaki/layout/emakiPortraitContentStyles";
import barStyles from "@/components/emaki/commentary/portraitCommentaryBarStyles";
import ExtractingListData from "@/utils/ExtractingListData";
import { isKusouzuScroll } from "@/utils/buildKusouzuHubData";
import { isChojuGigaScroll } from "@/utils/buildChojuGigaHubData";
import { isHyakkiClusterScroll } from "@/utils/buildHyakkiHubData";
import {
  emakiDisplayTitle,
  getLocalizedField,
} from "@/utils/emakiDisplayTitle";
import {
  filterdKeywords,
  keywordItem,
  useLocaleData,
} from "@/utils/func";
import { faEye, faTrophy, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import parse from "html-react-parser";
import Link from "next/link";
import { useRouter } from "next/router";
import { useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "next-i18next";

const EmakiPortraitContent = ({
  data,
  emaki,
  locale: localeProp,
  selectedRef,
  navIndex,
  articleRef,
  viewerFullscreen = false,
  onZoomChange = null,
}) => {
  const { rankingData } = useContext(AppContext);
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [metaModalTab, setMetaModalTab] = useState("info");
  const [sectionIndexModal, setSectionIndexModal] = useState(null);

  const router = useRouter();
  const locale = localeProp ?? router.locale;
  const scrollMeta = emaki ?? data;
  const { t: alldata } = useLocaleData();
  const { t } = useTranslation("common");

  const {
    typeen,
    title,
    edition,
    author,
    authoren,
    desc,
    descen,
    keyword,
    titleen,
  } = data;

  const rankInfo = useMemo(() => {
    const index = rankingData.findIndex((item) => item.titleen === titleen);
    if (index < 0) return null;
    return { rank: index + 1, pageView: rankingData[index].pageView };
  }, [rankingData, titleen]);

  const removeNestedArrayObj = ExtractingListData();
  const allKeywords = keywordItem(removeNestedArrayObj);

  const descTJa = desc
    ? desc
    : `「${title} ${edition ? edition : ""}」${
        author ? `（${author}）` : ""
      }の全シーンを、縦書き、横スクロールで楽しむことができます。`;

  const descTJaSeiyoukaiga = desc
    ? desc
    : `「${title} ${edition ? edition : ""}」${
        author ? `（${author}）` : ""
      }の全シーンを、横スクロールで楽しむことができます。`;

  const descJa = typeen === "seiyoukaiga" ? descTJaSeiyoukaiga : descTJa;

  const descEn = descen
    ? descen
    : `You can enjoy all the scenes of the " ${emakiDisplayTitle(data, "en")} ${
        authoren && `（${authoren}）`
      } " in vertical and right to left scrolling mode.`;

  const editionLinks = alldata.filter(
    (item) => item.title === title && item.edition !== edition
  );
  const LinksToKusouzu = alldata.filter(
    (item) => isKusouzuScroll(item) && item.titleen !== titleen
  );
  const LinksToChojuGiga = alldata.filter(
    (item) => isChojuGigaScroll(item) && item.titleen !== titleen
  );
  const LinksToHyakki = alldata.filter(
    (item) => isHyakkiClusterScroll(item) && item.titleen !== titleen
  );
  const isKusouzu = isKusouzuScroll(data);
  const isChojuGiga = isChojuGigaScroll(data);
  const isHyakki = isHyakkiClusterScroll(data);

  const portraitFooterMeta = useMemo(() => {
    const displayTitle = `${emakiDisplayTitle(data, locale)}${
      locale === "ja" && edition ? ` ${edition}` : ""
    }`;
    const authorLabel = author ? getLocalizedField(scrollMeta, "author", locale) : "";
    return {
      titleNode: (
        <div className={barStyles.portraitMetaTitleRow}>
          <span className={barStyles.portraitMetaTitle} title={displayTitle}>
            {displayTitle}
          </span>
        </div>
      ),
      subNode: (
        <div className={barStyles.portraitMetaSubRow}>
          {rankInfo && (
            <Link href="/type/emaki?sort=views">
              <a className={barStyles.portraitMetaRank}>
                <FontAwesomeIcon icon={faTrophy} aria-hidden />
                <span>
                  {locale === "en" ? `#${rankInfo.rank}` : `${rankInfo.rank}位`}
                </span>
                <span className={barStyles.portraitMetaDivider}>|</span>
                <FontAwesomeIcon icon={faEye} aria-hidden />
                <span>{Number(rankInfo.pageView).toLocaleString()}</span>
              </a>
            </Link>
          )}
          {author && rankInfo && (
            <span className={barStyles.portraitMetaDivider} aria-hidden="true">
              |
            </span>
          )}
          {author && (
            <Link href={`/author/${authoren}`}>
              <a className={barStyles.portraitMetaAuthor} title={authorLabel}>
                {authorLabel}
              </a>
            </Link>
          )}
        </div>
      ),
    };
  }, [data, scrollMeta, locale, edition, rankInfo, author, authoren]);

  // 作品遷移時はメタ／目次モーダルを必ず閉じる（背後遷移で開いたまま残さない）
  useEffect(() => {
    setIsMetaModalOpen(false);
    setSectionIndexModal(null);
  }, [router.asPath, data?.titleen]);

  // 目次モーダル表示中の Esc で閉じる
  useEffect(() => {
    if (!sectionIndexModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSectionIndexModal(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [sectionIndexModal]);

  return (
    <div className={styles.portraitViewportShell} data-orientation="portrait">
      <EmakiConteiner
        key={data.id}
        data={{ ...data }}
        scroll={true}
        selectedRef={selectedRef}
        navIndex={navIndex}
        articleRef={articleRef}
        height={viewerFullscreen ? "var(--vh-100)" : "var(--vh-45)"}
        editionLinks={[
          ...editionLinks,
          ...(isKusouzu ? LinksToKusouzu : []),
          ...(isHyakki ? LinksToHyakki : []),
        ]}
        showKusouzuHubLink={isKusouzu}
        showChojuGigaHubLink={isChojuGiga}
        showHyakkiHubLink={isHyakki}
        portraitFooterMeta={portraitFooterMeta}
        onZoomChange={onZoomChange}
        onOpenMetadataModal={() => {
          setMetaModalTab("info");
          setSectionIndexModal(null);
          setIsMetaModalOpen(true);
        }}
        onOpenSectionIndexModal={(payload) => {
          setIsMetaModalOpen(false);
          setSectionIndexModal(payload);
        }}
      />
      {!viewerFullscreen && isMetaModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={emakiDisplayTitle(data, locale)}
          onClick={() => setIsMetaModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "680px",
              maxHeight: "84vh",
              background: "#ffffff",
              borderTopLeftRadius: "16px",
              borderTopRightRadius: "16px",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 -8px 30px rgba(0, 0, 0, 0.22)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "14px 16px 10px",
                borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
                flexShrink: 0,
              }}
            >
              <strong
                style={{
                  fontSize: "0.95rem",
                  lineHeight: 1.35,
                  color: "#0f172a",
                  minWidth: 0,
                }}
              >
                {emakiDisplayTitle(data, locale)}
                {locale === "ja" && edition ? ` ${edition}` : ""}
              </strong>
              <button
                type="button"
                onClick={() => setIsMetaModalOpen(false)}
                aria-label={t("ui.close", { defaultValue: "Close" })}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  width: "32px",
                  height: "32px",
                  borderRadius: 2,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#334155",
                  flexShrink: 0,
                }}
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div
              role="tablist"
              aria-label={locale === "ja" ? "詳細情報タブ" : "Work details tabs"}
              style={{
                display: "flex",
                borderBottom: "1px solid #e2e8f0",
                background: "#f8fafc",
                padding: "0 16px",
                gap: "8px",
                flexShrink: 0,
              }}
            >
              {[
                {
                  id: "info",
                  label: locale === "ja" ? "作品情報" : "Work Info",
                },
                {
                  id: "related",
                  label: locale === "ja" ? "関連・次に見る" : "Related & Next",
                },
              ].map((tab) => {
                const active = metaModalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMetaModalTab(tab.id)}
                    style={{
                      flex: 1,
                      padding: "10px 8px",
                      border: "none",
                      borderBottom: active
                        ? "2px solid #0f172a"
                        : "2px solid transparent",
                      background: "transparent",
                      fontWeight: active ? 700 : 500,
                      fontSize: "0.85rem",
                      color: active ? "#0f172a" : "#64748b",
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div
              style={{
                padding: "14px 16px 24px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              {metaModalTab === "info" ? (
                <EmakiMetadataSection
                  data={scrollMeta}
                  emaki={scrollMeta}
                  locale={locale}
                  styles={styles}
                  inModal={true}
                  descContent={parse(
                    locale === "ja"
                      ? descJa
                      : getLocalizedField(scrollMeta, "desc", locale) ||
                          descEn ||
                          descJa
                  )}
                  tagCloud={
                    keyword && (
                      <div className={styles.tagCloud}>
                        <CustomTagCloud
                          tags={filterdKeywords(keyword, allKeywords)}
                          emakiPage={true}
                          compact
                        />
                      </div>
                    )
                  }
                />
              ) : (
                <div className={styles.discoveryBelow}>
                  <ViewerDiscoveryRail
                    data={data}
                    onClose={() => setIsMetaModalOpen(false)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {!viewerFullscreen && sectionIndexModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("viewer.sectionList")}
          data-commentary-bar="true"
          onClick={() => setSectionIndexModal(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "680px",
              maxHeight: "80vh",
              background: "#ffffff",
              borderTopLeftRadius: "16px",
              borderTopRightRadius: "16px",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 -8px 30px rgba(0, 0, 0, 0.22)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "14px 16px 12px",
                borderBottom: "1px solid rgba(0, 0, 0, 0.08)",
                flexShrink: 0,
              }}
            >
              <strong style={{ fontSize: "0.95rem", lineHeight: 1.35, color: "#0f172a" }}>
                {t("viewer.sectionList")}
              </strong>
              <button
                type="button"
                onClick={() => setSectionIndexModal(null)}
                aria-label={t("ui.close", { defaultValue: "Close" })}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  width: "32px",
                  height: "32px",
                  borderRadius: 2,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#334155",
                  flexShrink: 0,
                }}
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div style={{ padding: "8px 10px 20px", overflowY: "auto", display: "flex", flexDirection: "column" }}>
              <CommentarySectionIndex
                variant="modal"
                indexRows={sectionIndexModal.indexRows}
                activeIndex={sectionIndexModal.activeIndex}
                onNavigate={(idx) => {
                  sectionIndexModal.onNavigate?.(idx);
                  setSectionIndexModal(null);
                }}
                onSectionStep={sectionIndexModal.onSectionStep}
                isLtr={sectionIndexModal.isLtr}
                t={t}
                enableSceneLikes
                titleen={titleen}
                title={title}
                spotIndexRows={sectionIndexModal.spotIndexRows}
                spotActiveIndex={sectionIndexModal.spotActiveIndex}
                onNavigateSpot={(spotIdx) => {
                  sectionIndexModal.onNavigateSpot?.(spotIdx);
                  setSectionIndexModal(null);
                }}
                structure={sectionIndexModal.structure ?? data?.originalStructure}
                emakis={data?.emakis}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmakiPortraitContent;
