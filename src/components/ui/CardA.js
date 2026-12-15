import EmakiListToolbar from "@/components/emaki/list/EmakiListToolbar";
import EmakiMetaBadges from "@/components/ui/EmakiMetaBadges";
import SingleCardA from "@/components/ui/SingleCardA";
import Title from "@/components/ui/Title";
import { useEmakiListQuery, PAGE_SIZE } from "@/hooks/useEmakiListQuery";
import { filterEmakisForHub, getAllHubPages } from "@/libs/hubPages";
import styles from "@/styles/CardA.module.css";
import emakiStyles from "@/styles/Emakis.module.css";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { AppContext } from "@/context/AppContext";
import {
  emakiDisplayTitle,
  getLocalizedField,
} from "@/utils/emakiDisplayTitle";
import { isCloudflareDeliveredUrl } from "@/utils/cloudflareImageUrl";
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
  viewMode: viewModeProp,
  onViewModeChange,
  onNavigateStart,
}) => {
  const router = useRouter();
  const { locale, asPath } = router;
  const { t } = useTranslation("common");
  const { rankingData = [], closeSearchModal } = useContext(AppContext) || {};
  const sectionRef = useRef(null);
  const [viewModeState, setViewModeState] = useState(defaultViewMode);
  const viewMode = viewModeProp ?? viewModeState;
  const setViewMode = onViewModeChange ?? setViewModeState;
  const [selectedHubSlug, setSelectedHubSlug] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const initialType =
    typeof router.query?.type === "string" ? router.query.type.toLowerCase() : "all";
  const [selectedType, setSelectedType] = useState(initialType);
  const initialCountry =
    typeof router.query?.country === "string"
      ? router.query.country.toLowerCase()
      : "all";
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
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
    typeOptions,
    countryOptions,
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
    locale,
    sortBy,
    selectedType,
    selectedCountry,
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
      className={
        !hideToolbar && columns !== "searchbox"
          ? "section-grid section-padding"
          : undefined
      }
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
                aria-label={t("list.viewMode")}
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
                  {t("list.cards")}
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
                  {t("list.list")}
                </button>
              </div>
            )}
            {showControlBar && (
              <EmakiListToolbar
                sortBy={sortBy}
                onSortChange={setSortBy}
                selectedType={selectedType}
                onTypeChange={setSelectedType}
                typeOptions={typeOptions}
                selectedCountry={selectedCountry}
                onCountryChange={setSelectedCountry}
                countryOptions={countryOptions}
                selectedEra={selectedEra}
                onEraChange={setSelectedEra}
                eraOptions={eraOptions}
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
                onNavigateStart={onNavigateStart}
              />
            );
          }

          const title = emakiDisplayTitle(item, locale);
          const author = getLocalizedField(item, "author", locale);
          const era = getLocalizedField(item, "era", locale);
          const typeLabel =
            getLocalizedField(item, "type", locale) || "Emaki";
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

          const listHref = `/${item.titleen}`;
          const handleListClick = () => {
            if (!onNavigateStart) {
              closeSearchModal?.();
              return;
            }
            const normalize = (path) => {
              if (!path) return "/";
              const withoutQuery = path.split("?")[0].split("#")[0];
              if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
                return withoutQuery.slice(0, -1);
              }
              return withoutQuery || "/";
            };
            if (normalize(listHref) === normalize(asPath)) {
              closeSearchModal?.();
              return;
            }
            onNavigateStart();
          };

          return (
            <Link href={listHref} key={i} passHref prefetch={false}>
              <a className={styles.listItem} onClick={handleListClick}>
                <div className={styles.listThumb}>
                  {item.thumb && (
                    <Image
                      src={item.thumb}
                      alt={title || ""}
                      layout="fill"
                      objectFit="cover"
                      sizes="112px"
                      unoptimized={isCloudflareDeliveredUrl(item.thumb)}
                    />
                  )}
                </div>
                <div className={styles.listBody}>
                  <div className={styles.listRowTags}>
                    <EmakiMetaBadges
                      size="sm"
                      typeLabel={typeLabel}
                      isByobu={item.typeen === "byobu"}
                      eraLabel={era || undefined}
                      rankLabel={
                        rank != null ? t("rank.badge", { rank }) : undefined
                      }
                    />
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
          aria-label={t("list.paginationAria")}
        >
          <button
            type="button"
            className={styles.pageBtn}
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
          >
            {t("list.prev")}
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
            {t("list.next")}
          </button>
          <span className={styles.pageInfo}>
            {t("list.pageStatus", { page: safePage, totalPages, total: processedEmakis.length })}
          </span>
        </nav>
      )}
    </section>
  );
};

export default CardA;
