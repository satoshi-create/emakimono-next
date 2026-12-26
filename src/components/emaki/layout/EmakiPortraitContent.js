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
          className="fixed inset-0 z-[1200] bg-slate-900/55 flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[680px] max-h-[84vh] bg-white rounded-t-2xl flex flex-col overflow-hidden shadow-[0_-8px_30px_rgba(0,0,0,0.22)]"
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-[14px] pb-[10px] border-b border-black/[0.06] shrink-0">
              <strong className="text-[0.95rem] leading-[1.35] text-slate-900 min-w-0">
                {emakiDisplayTitle(data, locale)}
                {locale === "ja" && edition ? ` ${edition}` : ""}
              </strong>
              <button
                type="button"
                onClick={() => setIsMetaModalOpen(false)}
                aria-label={t("ui.close", { defaultValue: "Close" })}
                className="border-0 bg-slate-100 w-8 h-8 rounded-[2px] inline-flex items-center justify-center cursor-pointer text-slate-700 shrink-0"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div
              role="tablist"
              aria-label={locale === "ja" ? "詳細情報タブ" : "Work details tabs"}
              className="flex border-b border-slate-200 bg-slate-50 px-4 gap-2 shrink-0"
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
                    className={"flex-1 px-2 py-[10px] border-0 border-b-2 bg-transparent text-[0.85rem] cursor-pointer " + (active ? "border-slate-900 font-bold text-slate-900" : "border-transparent font-medium text-slate-500")}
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
          className="fixed inset-0 z-[1200] bg-slate-900/55 flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[680px] max-h-[80vh] bg-white rounded-t-2xl flex flex-col overflow-hidden shadow-[0_-8px_30px_rgba(0,0,0,0.22)]"
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-[14px] pb-3 border-b border-black/[0.08] shrink-0">
              <strong className="text-[0.95rem] leading-[1.35] text-slate-900">
                {t("viewer.sectionList")}
              </strong>
              <button
                type="button"
                onClick={() => setSectionIndexModal(null)}
                aria-label={t("ui.close", { defaultValue: "Close" })}
                className="border-0 bg-slate-100 w-8 h-8 rounded-[2px] inline-flex items-center justify-center cursor-pointer text-slate-700 shrink-0"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div className="px-[10px] pt-2 pb-5 overflow-y-auto flex flex-col">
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
