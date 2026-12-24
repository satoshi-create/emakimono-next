import CardA from "@/components/ui/CardA";
import { AppContext } from "@/context/AppContext";
import styles from "@/styles/Search.css.module.css";
import { formatEraLabel, formatTypeLabel } from "@/utils/emakiDisplayTitle";
import { resolveRotatingThumb } from "@/data/thumbRotationConfig";
import { authorItem, removeNestedEmakisObj, typeItem, useLocaleData } from "@/utils/func";
import { faClose, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { toRomaji } from "wanakana";

const compareNewest = (a, b) => {
  const pa = a.publishedAt;
  const pb = b.publishedAt;
  if (pa && pb) {
    const byDate = pb.localeCompare(pa);
    if (byDate !== 0) return byDate;
    return b._idx - a._idx;
  }
  if (pa && !pb) return -1;
  if (!pa && pb) return 1;
  // publishedAt 不在時は id 降順を優先（「すべての作品を見る」一覧と同じ新着順に一致させる）
  const byId = Number(b.id || 0) - Number(a.id || 0);
  if (byId !== 0) return byId;
  return b._idx - a._idx;
};

const reducer = (state, action) => {
  switch (action.type) {
    case "SET_FILTERED_DATA":
      return {
        ...state,
        showData: action.payload,
        page: 1,
      };
    case "RESET_DATA":
      return {
        ...state,
        // リセット後も新着順（compareNewest）を維持する
        showData: [...state.data].sort(compareNewest),
        page: 1,
      };
    default:
      return state;
  }
};

const ModalSearch = () => {
  const { closeSearchModal, rankingData = [] } = useContext(AppContext);
  const { t } = useTranslation("common");
  const router = useRouter();
  const { locale = "ja" } = router;
  const { t: localeData } = useLocaleData();
  const initialData = useMemo(() => {
    const indexed = localeData.map((item, _idx) => {
      const { thumb, thumbObjectPosition } = resolveRotatingThumb(item);
      const flattened = removeNestedEmakisObj(item);
      return { ...flattened, thumb, thumbObjectPosition, _idx };
    });
    indexed.sort(compareNewest);
    return indexed.map(({ _idx, ...rest }) => rest);
  }, [localeData]);

  const [state, dispatch] = useReducer(reducer, {
    data: initialData,
    showData: initialData,
    page: 1,
  });

  const [searchKeyword, setSearchKeyword] = useState("");
  const [displayKeyword, setDisplayKeyword] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [selectedType, setSelectedType] = useState("all");
  const [selectedEra, setSelectedEra] = useState("all");
  const [selectedAuthor, setSelectedAuthor] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("card");
  const [isNavigating, setIsNavigating] = useState(false);
  const isNavigatingRef = useRef(false);
  const observerTarget = useRef();

  const pageViewMap = useMemo(() => {
    const map = new Map();
    rankingData.forEach((r) => {
      if (r?.titleen != null) map.set(r.titleen, Number(r.pageView) || 0);
    });
    return map;
  }, [rankingData]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const finishNavigation = () => {
      if (!isNavigatingRef.current) return;
      isNavigatingRef.current = false;
      setIsNavigating(false);
      closeSearchModal();
    };
    router.events.on("routeChangeComplete", finishNavigation);
    router.events.on("routeChangeError", finishNavigation);
    return () => {
      router.events.off("routeChangeComplete", finishNavigation);
      router.events.off("routeChangeError", finishNavigation);
    };
  }, [router.events, closeSearchModal]);

  const handleNavigateStart = () => {
    isNavigatingRef.current = true;
    setIsNavigating(true);
  };

  const applyFilters = ({
    keyword = searchKeyword,
    type = selectedType,
    era = selectedEra,
    author = selectedAuthor,
    sort = sortBy,
    updateDisplay = true,
  } = {}) => {
    let next = state.data;

    if (keyword.trim()) {
      const romajiKeyword = toRomaji(keyword);
      const regx = new RegExp(romajiKeyword, "i");
      next = next.filter((item) => {
        const title = toRomaji(
          (item.title || "") +
            (item.edition || "") +
            (item.titleen || "") +
            (item.title_en || "") +
            (item.author || "") +
            (item.authoren || "")
        );
        return regx.test(title);
      });
      if (updateDisplay) setDisplayKeyword(keyword);
    } else if (updateDisplay) {
      setDisplayKeyword("");
    }

    if (type !== "all") {
      const normalized = String(type || "").trim().toLowerCase();
      next = next.filter(
        (item) => String(item.typeen || "").trim().toLowerCase() === normalized
      );
    }

    if (era !== "all") {
      const normalized = String(era || "").trim().toLowerCase();
      next = next.filter(
        (item) => String(item.eraen || "").trim().toLowerCase() === normalized
      );
    }

    if (author !== "all") {
      next =
        locale === "ja"
          ? next.filter((item) => item.author === author)
          : next.filter((item) => item.authoren === author);
    }

    const indexed = next.map((item, _idx) => ({ ...item, _idx }));
    if (sort === "views") {
      indexed.sort(
        (a, b) =>
          (pageViewMap.get(b.titleen) || 0) - (pageViewMap.get(a.titleen) || 0)
      );
    } else {
      indexed.sort(compareNewest);
    }
    next = indexed.map(({ _idx, ...rest }) => rest);

    const hasFilter =
      keyword.trim() ||
      type !== "all" ||
      era !== "all" ||
      author !== "all" ||
      sort !== "newest";

    if (!hasFilter) {
      dispatch({ type: "RESET_DATA" });
      return;
    }

    dispatch({ type: "SET_FILTERED_DATA", payload: next });
  };

  const handleInput = (e) => {
    const keyword = e.currentTarget.value;
    setSearchKeyword(keyword);
    applyFilters({ keyword, updateDisplay: true });
  };

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = (e) => {
    setIsComposing(false);
    applyFilters({ keyword: e.currentTarget.value });
  };

  const types = useMemo(
    () => typeItem(state.data).sort((a, b) => (a.total > b.total ? -1 : 1)),
    [state.data]
  );

  const eras = useMemo(() => {
    const map = new Map();
    state.data.forEach((item) => {
      const key = String(item.eraen || "").trim().toLowerCase();
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, {
          eraen: key,
          era: item.era,
          label: formatEraLabel(key, locale) || item.era || key,
        });
      }
    });
    return Array.from(map.values());
  }, [state.data, locale]);

  const authors = useMemo(() => {
    const byValue = new Map();
    authorItem(state.data)
      .sort((a, b) => (a.total > b.total ? -1 : 1))
      .forEach((item) => {
        const valueKey = locale === "ja" ? item.author : item.authoren;
        const prev = byValue.get(valueKey);
        if (prev) {
          byValue.set(valueKey, { ...prev, total: prev.total + item.total });
        } else {
          byValue.set(valueKey, item);
        }
      });
    return Array.from(byValue.values()).sort((a, b) =>
      a.total > b.total ? -1 : 1
    );
  }, [state.data, locale]);

  const hasActiveConditions =
    Boolean(searchKeyword.trim()) ||
    selectedType !== "all" ||
    selectedEra !== "all" ||
    selectedAuthor !== "all" ||
    sortBy !== "newest";

  const handleReset = () => {
    setSearchKeyword("");
    setDisplayKeyword("");
    setSelectedType("all");
    setSelectedEra("all");
    setSelectedAuthor("all");
    setSortBy("newest");
    dispatch({ type: "RESET_DATA" });
  };

  return (
    <div className={`${styles.modal}`}>
      <div
        className={styles.MuiBackdrop}
        onClick={isNavigating ? undefined : closeSearchModal}
      ></div>
      <div className={styles.container}>
        {isNavigating && (
          <div
            className={styles.navigatingOverlay}
            aria-live="polite"
            aria-busy="true"
          >
            <div className={styles.spinner} aria-hidden="true" />
            <p className={styles.navigatingText}>
              Loading... / 読み込み中...
            </p>
          </div>
        )}
        <div
          className={`${styles.closebtn} btn`}
          onClick={isNavigating ? undefined : closeSearchModal}
        >
          <FontAwesomeIcon icon={faClose} />
        </div>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className={styles.faMagnifyingGlassIcon}
          />
          <input
            id="search-keyword"
            type="text"
            value={searchKeyword}
            onChange={handleInput}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            placeholder={
              locale === "ja" ? "作品を検索する" : "Search Works & Scrolls"
            }
          />
          {searchKeyword && (
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => {
                setSearchKeyword("");
                applyFilters({ keyword: "" });
              }}
              aria-label={locale === "ja" ? "キーワードをクリア" : "Clear keyword"}
            >
              ✖
            </button>
          )}
        </form>
        <div className={styles.toolbar}>
          <select
            className={styles.toolbarSelect}
            value={selectedType}
            onChange={(e) => {
              const type = e.target.value;
              setSelectedType(type);
              applyFilters({ type });
            }}
            aria-label={locale === "ja" ? "形式" : "Format"}
          >
            <option value="all">{locale === "ja" ? "形式" : "Format"}</option>
            {types.map((item) => {
              const label =
                formatTypeLabel(item.typeen, locale) ||
                item.type ||
                item.typeen;
              return (
                <option key={item.typeen} value={item.typeen}>
                  {label}
                </option>
              );
            })}
          </select>
          <select
            className={styles.toolbarSelect}
            value={selectedEra}
            onChange={(e) => {
              const era = e.target.value;
              setSelectedEra(era);
              applyFilters({ era });
            }}
            aria-label={locale === "ja" ? "時代" : "Era"}
          >
            <option value="all">{locale === "ja" ? "時代" : "Era"}</option>
            {eras.map((item) => (
              <option key={item.eraen} value={item.eraen}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            className={styles.toolbarSelect}
            value={selectedAuthor}
            onChange={(e) => {
              const author = e.target.value;
              setSelectedAuthor(author);
              applyFilters({ author });
            }}
            aria-label={locale === "ja" ? "絵師" : "Artist"}
          >
            <option value="all">{locale === "ja" ? "絵師" : "Artist"}</option>
            {authors.map((item) => {
              const value = locale === "ja" ? item.author : item.authoren;
              return (
                <option key={value} value={value}>
                  {value}
                </option>
              );
            })}
          </select>
          <select
            className={styles.toolbarSelect}
            value={sortBy}
            onChange={(e) => {
              const sort = e.target.value;
              setSortBy(sort);
              applyFilters({ sort });
            }}
            aria-label={t("list.sort")}
          >
            <option value="newest">{t("list.newest")}</option>
            <option value="views">{t("list.byViews")}</option>
          </select>
          {hasActiveConditions && (
            <button
              type="button"
              className={styles.filterReset}
              onClick={handleReset}
            >
              {t("list.reset", locale === "ja" ? "リセット" : "Reset")}
            </button>
          )}
          <div className={styles.viewToggle} role="tablist" aria-label="View">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "card"}
              className={viewMode === "card" ? styles.viewToggleActive : ""}
              onClick={() => setViewMode("card")}
            >
              {locale === "ja" ? "カード" : "Cards"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "list"}
              className={viewMode === "list" ? styles.viewToggleActive : ""}
              onClick={() => setViewMode("list")}
            >
              {locale === "ja" ? "リスト" : "List"}
            </button>
          </div>
        </div>
        <div className={`${styles.contents} scrollbar`}>
          {state.showData.length > 0 ? (
            <>
              {displayKeyword && (
                <p className={styles.resultsmsg}>
                  Results for <span>&quot;{displayKeyword}&quot;</span>
                </p>
              )}
              <CardA
                emakis={state.showData}
                columns="two"
                hideToolbar
                listChrome="contentOnly"
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onNavigateStart={handleNavigateStart}
              />
              <div ref={observerTarget} style={{ height: "40px" }}></div>
            </>
          ) : (
            <p className={styles.noresultsmsg}>
              No results for <span>&quot;{searchKeyword}&quot;</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalSearch;
