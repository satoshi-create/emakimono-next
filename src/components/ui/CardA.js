import EmakiListToolbar from "@/components/emaki/list/EmakiListToolbar";
import SingleCardA from "@/components/ui/SingleCardA";
import Title from "@/components/ui/Title";
import { useEmakiListQuery, PAGE_SIZE } from "@/hooks/useEmakiListQuery";
import { filterEmakisForHub, getAllHubPages } from "@/libs/hubPages";
import styles from "@/styles/CardA.module.css";
import emakiStyles from "@/styles/Emakis.module.css";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { AppContext } from "@/context/AppContext";
import {
  emakiDisplayTitle,
  getLocalizedField,
} from "@/utils/emakiDisplayTitle";
import { useContext, useMemo, useRef, useState } from "react";

const CardA = ({
  emakis,
  columns,
  sectiontitle,
  needdesc,
  sectiondesc,
  sectiontitleen,
  bcg,
  variant,
  listChrome = "full",
  forceLtrGrid = false,
  defaultViewMode = "card",
  hideToolbar = false,
}) => {
  const { locale } = useRouter();
  const isEn = locale === "en";
  const { rankingData = [] } = useContext(AppContext) || {};
  const sectionRef = useRef(null);
  const [viewMode, setViewMode] = useState(defaultViewMode);
  const [selectedHubSlug, setSelectedHubSlug] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedEra, setSelectedEra] = useState("all");
  const showListChrome = listChrome !== "contentOnly";
  const showToggle =
    !hideToolbar && showListChrome && columns !== "searchbox";
  const showControlBar =
    !hideToolbar &&
    showListChrome &&
    showToggle &&
    Array.isArray(emakis) &&
    emakis.length >= 4;
  const isList = viewMode === "list";

  const hubFilterOptions = useMemo(() => {
    if (!showToggle || !Array.isArray(emakis) || emakis.length < 4) return [];
    return getAllHubPages()
      .map((hub) => {
        const matched = filterEmakisForHub(emakis, hub);
        return { hub, count: matched.length, matchedIds: new Set(matched.map((m) => m.titleen || m.id)) };
      })
      .filter((entry) => entry.count > 0 && entry.count < emakis.length);
  }, [emakis, showToggle]);

  const {
    eraOptions,
    processedEmakis,
    paginatedEmakis,
    totalPages,
    safePage,
    setCurrentPage,
    showPagination,
    pageViewMap,
  } = useEmakiListQuery({
    emakis,
    rankingData,
    isEn,
    sortBy,
    selectedEra,
    selectedHubSlug,
    hubFilterOptions,
    preserveOrder: listChrome === "contentOnly",
  });

  const goToPage = (page) => {
    setCurrentPage(page);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      ref={sectionRef}
      className={columns !== "searchbox" && "section-grid section-padding"}
      style={{ background: bcg }}
    >
      <div className={emakiStyles.listHeader}>
        <Title sectiontitle={sectiontitle} sectiontitleen={sectiontitleen} />
        {(showToggle || showControlBar) && (
          <div className={emakiStyles.listHeaderControls}>
            {showToggle && (
              <div
                className={emakiStyles.viewToggle}
                role="tablist"
                aria-label={isEn ? "View mode" : "表示切替"}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "card"}
                  className={`${emakiStyles.viewToggleButton} ${
                    viewMode === "card" ? emakiStyles.viewToggleActive : ""
                  }`}
                  onClick={() => setViewMode("card")}
                >
                  {isEn ? "Cards" : "カード"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isList}
                  className={`${emakiStyles.viewToggleButton} ${
                    isList ? emakiStyles.viewToggleActive : ""
                  }`}
                  onClick={() => setViewMode("list")}
                >
                  {isEn ? "List" : "リスト"}
                </button>
              </div>
            )}
            {showControlBar && (
              <EmakiListToolbar
                sortBy={sortBy}
                onSortChange={setSortBy}
                selectedEra={selectedEra}
                onEraChange={setSelectedEra}
                eraOptions={eraOptions}
                isEn={isEn}
                workCount={processedEmakis.length}
              />
            )}
          </div>
        )}
      </div>

      {sectiondesc && <p className={styles.sectiondesc}>{sectiondesc}</p>}
      <div
        className={
          isList
            ? emakiStyles.listView
            : `${styles[columns] || ""} ${
                forceLtrGrid ? styles.forceLtrGrid : ""
              }`.trim()
        }
      >
        {paginatedEmakis.map((item, i) => {
          if (!isList) {
            return (
              <SingleCardA
                item={item}
                sectiontitle={sectiontitle}
                columns={columns}
                needdesc={needdesc}
                key={i}
                variant={variant}
                viewMode={viewMode}
              />
            );
          }

          const title = emakiDisplayTitle(item, locale);
          const author = getLocalizedField(item, "author", locale);
          const era =
            locale === "en"
              ? item.eraen || item.era
              : locale === "zh-Hans"
                ? item.era_zh || `${item.era}时代`
                : item.era;
          const typeLabel =
            locale === "en"
              ? item.typeen || item.type || "Emaki"
              : item.type || "絵巻";
          const keywords = locale === "en" ? item.keyworden : item.keyword;
          const keywordList = Array.isArray(keywords)
            ? keywords
            : keywords
              ? [keywords]
              : [];
          const viewCount =
            pageViewMap.get(item.titleen) ??
            item.viewCount ??
            item.views ??
            item.page_views;
          const rank =
            item.rank ??
            (variant === "ranking" || sectiontitleen === "ranking"
              ? (safePage - 1) * PAGE_SIZE + i + 1
              : null);

          return (
            <Link href={`/${item.titleen}`} key={i} passHref prefetch={false}>
              <a className={styles.listItem}>
                <div className={styles.listThumb}>
                  {item.thumb && (
                    <Image
                      src={item.thumb}
                      alt={title || ""}
                      layout="fill"
                      objectFit="cover"
                      sizes="112px"
                    />
                  )}
                </div>
                <div className={styles.listBody}>
                  <div className={styles.listRowTags}>
                    <span className={styles.badgeType}>{typeLabel}</span>
                    {era && <span className={styles.badgeEra}>{era}</span>}
                    {rank != null && (
                      <span className={styles.badgeRank}>{rank}位</span>
                    )}
                  </div>
                  <div className={styles.listRowTitle}>
                    <h3 className={styles.listTitle}>{title}</h3>
                    {author && (
                      <span className={styles.listAuthor}>{author}</span>
                    )}
                  </div>
                  <div className={styles.listRowMeta}>
                    {viewCount != null && viewCount !== "" && (
                      <span className={styles.listViewCount}>
                        👁 {Number(viewCount).toLocaleString()}
                      </span>
                    )}
                    <span className={styles.listKeywords}>
                      {keywordList.map((kw, ki) => {
                        const label =
                          typeof kw === "object" && kw != null
                            ? kw.name || kw.title || kw.slug || ""
                            : kw;
                        if (label == null || label === "") return null;
                        return (
                          <span
                            key={
                              (typeof kw === "object" &&
                                kw &&
                                (kw.id || kw.slug)) ||
                              ki
                            }
                            className={styles.keywordChip}
                          >
                            {label}
                          </span>
                        );
                      })}
                    </span>
                  </div>
                </div>
              </a>
            </Link>
          );
        })}
      </div>
      {showPagination && (
        <nav
          className={styles.pagination}
          aria-label={isEn ? "Emaki list pagination" : "絵巻一覧ページ送り"}
        >
          <button
            type="button"
            className={styles.pageBtn}
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
          >
            {isEn ? "Prev" : "前へ"}
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
            <button
              key={page}
              type="button"
              className={`${styles.pageBtn} ${page === safePage ? styles.pageBtnActive : ""}`}
              aria-current={page === safePage ? "page" : undefined}
              onClick={() => goToPage(page)}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            className={styles.pageBtn}
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
          >
            {isEn ? "Next" : "次へ"}
          </button>
          <span className={styles.pageInfo}>
            {isEn
              ? `Page ${safePage} / ${totalPages}`
              : `${safePage} / ${totalPages} ページ`}
          </span>
        </nav>
      )}
    </section>
  );
};

export default CardA;
