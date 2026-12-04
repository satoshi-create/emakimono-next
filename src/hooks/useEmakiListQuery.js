import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { getLocalizedField } from "@/utils/emakiDisplayTitle";

export function getEmakiListInitialSortBy(query) {
  return query?.sort === "views" ? "views" : "newest";
}

export const PAGE_SIZE = 12;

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
  return b._idx - a._idx;
};

export function useEmakiListQuery({
  emakis,
  rankingData = [],
  locale,
  isEn,
  sortBy,
  selectedEra,
  selectedHubSlug,
  hubFilterOptions,
  preserveOrder = false,
}) {
  const router = useRouter();
  const effectiveLocale = locale || router.locale || (isEn ? "en" : "ja");
  const effectiveSortBy =
    router.isReady && router.query.sort === "views" ? "views" : sortBy;
  const [currentPage, setCurrentPage] = useState(1);

  const pageViewMap = useMemo(() => {
    const map = new Map();
    rankingData.forEach((r) => {
      if (r?.titleen != null) map.set(r.titleen, Number(r.pageView) || 0);
    });
    return map;
  }, [rankingData]);

  const eraOptions = useMemo(() => {
    const set = new Set();
    emakis.forEach((it) => {
      const eraLabel = getLocalizedField(it, "era", effectiveLocale);
      if (eraLabel) set.add(eraLabel);
    });
    return Array.from(set);
  }, [emakis, effectiveLocale]);

  const displayedEmakis = useMemo(() => {
    if (selectedHubSlug === "all") return emakis;
    const target = hubFilterOptions.find((opt) => opt.hub.slug === selectedHubSlug);
    if (!target) return emakis;
    return emakis.filter((it) => target.matchedIds.has(it.titleen || it.id));
  }, [emakis, selectedHubSlug, hubFilterOptions]);

  const processedEmakis = useMemo(() => {
    let list = displayedEmakis.map((item, _idx) => ({ ...item, _idx }));
    if (selectedEra !== "all") {
      list = list.filter((it) => {
        const eraLabel = getLocalizedField(it, "era", effectiveLocale);
        return eraLabel === selectedEra;
      });
    }
    if (!preserveOrder) {
      if (effectiveSortBy === "views") {
        list.sort(
          (a, b) =>
            (pageViewMap.get(b.titleen) || 0) - (pageViewMap.get(a.titleen) || 0)
        );
      } else {
        list.sort(compareNewest);
      }
    }
    return list.map(({ _idx, ...rest }) => rest);
  }, [
    displayedEmakis,
    selectedEra,
    effectiveSortBy,
    pageViewMap,
    effectiveLocale,
    preserveOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(processedEmakis.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedEmakis = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return processedEmakis.slice(start, start + PAGE_SIZE);
  }, [processedEmakis, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedHubSlug, selectedEra, effectiveSortBy]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const showPagination =
    !preserveOrder && processedEmakis.length > PAGE_SIZE;

  return {
    eraOptions,
    processedEmakis,
    paginatedEmakis,
    totalPages,
    safePage,
    setCurrentPage,
    showPagination,
    pageViewMap,
  };
}
