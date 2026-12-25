import styles from "@/components/discovery/viewerDiscoveryRailStyles";
import { RAKUCHU_RAKUGAI_CLUSTER_TITLEEN } from "@/libs/constants/discoveryLinks";
import { HOME_LATEST_SCROLLS } from "@/libs/constants/links";
import {
  expandDiscoveryTitleens,
  resolveViewerDiscoveryPlan,
} from "@/utils/resolveViewerDiscovery";
import ExtractingListData from "@/utils/ExtractingListData";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useContext, useState } from "react";
import { useTranslation } from "next-i18next";
import { AppContext } from "@/pages/_app";
import { LinkedPublicBoards } from "@/components/hub/LinkedPublicBoards";
import { fetchPublicBoards } from "@/libs/api/ugcApi";
import { getHubBySlug, getHubSlugsForEmaki } from "@/libs/hubPages";
import { filterBoardsForHubSlug } from "@/libs/hubPublicBoards";
import { emakiDisplayTitle, getLocalizedHubTitle } from "@/utils/emakiDisplayTitle";
import { faTableColumns, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const RELATED_BOARDS_TITLE = {
  ja: "関連する公開ボード",
  en: "Related Public Boards",
  es: "Tableros públicos relacionados",
  fr: "Tableaux publics associés",
  "zh-Hans": "相关公开画板",
  ko: "관련 공개 보드",
};
const RELATED_BOARDS_ARIA = {
  ja: "関連する公開ボードのカード",
  en: "Related public board cards",
  es: "Tarjetas de tableros públicos relacionados",
  fr: "Cartes des tableaux publics associés",
  "zh-Hans": "相关公开画板卡片",
  ko: "관련 공개 보드 카드",
};
const HUB_CTA_LABEL = {
  ja: "特集ハブを見る",
  en: "Explore theme hub",
  es: "Explorar el hub temático",
  fr: "Explorer le hub thématique",
  "zh-Hans": "查看专题中心",
  ko: "특집 허브 보기",
};

/**
 * YouTube 風「次に見る」レール。クラスター／最新を優先（累計ランキングではない）。
 */
const ViewerDiscoveryRail = ({
  data,
  onClose,
  onExpand,
  isOpen = true,
  expandClickGuardUntilRef,
  isLtr: isLtrProp,
}) => {
  const isLtr =
    typeof isLtrProp === "boolean"
      ? isLtrProp
      : data?.readingDirection === "ltr";
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const all = ExtractingListData();
  const context = useContext(AppContext);
  const rankingList = context?.rankingData || [];

  const { plan, relatedItems, byobuItems, scrollItems } = useMemo(() => {
    const p = resolveViewerDiscoveryPlan(data, all);
    const byTitleen = new Map(all.map((item) => [item.titleen, item]));

    const relatedItems = (p.titleens || [])
      .map((id) => byTitleen.get(id))
      .filter(Boolean);

    const isCurrentRakuchu = Boolean(
      data?.titleen && RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.includes(data.titleen)
    );

    const byobuItems = !isCurrentRakuchu
      ? RAKUCHU_RAKUGAI_CLUSTER_TITLEEN.map((id) => byTitleen.get(id)).filter(
          Boolean
        )
      : [];

    const exclude = new Set([
      data?.titleen,
      ...relatedItems.map((i) => i.titleen),
      ...RAKUCHU_RAKUGAI_CLUSTER_TITLEEN,
    ]);

    const candidatePool =
      rankingList.length > 0
        ? rankingList
        : Array.isArray(all)
          ? all
          : [];

    const scrollTitleenCandidates = [];
    const pushTitleen = (titleen) => {
      if (!titleen || exclude.has(titleen)) return;
      if (scrollTitleenCandidates.includes(titleen)) return;
      scrollTitleenCandidates.push(titleen);
    };

    for (const s of HOME_LATEST_SCROLLS) {
      pushTitleen(s.titleen);
      if (scrollTitleenCandidates.length >= 6) break;
    }

    if (scrollTitleenCandidates.length < 6) {
      const expanded = expandDiscoveryTitleens(
        p.titleens,
        data?.titleen,
        10,
        Boolean(p.noExpand)
      );
      for (const id of expanded) {
        pushTitleen(id);
        if (scrollTitleenCandidates.length >= 6) break;
      }
    }

    if (scrollTitleenCandidates.length < 6) {
      for (const item of candidatePool) {
        pushTitleen(item?.titleen || item?.pathName);
        if (scrollTitleenCandidates.length >= 6) break;
      }
    }

    const scrollItems = scrollTitleenCandidates.slice(0, 6).map((id) => {
      const fromPool = candidatePool.find(
        (item) => (item?.titleen || item?.pathName) === id
      );
      const baseItem = byTitleen.get(id) || fromPool;
      if (!baseItem) return null;
      if (fromPool && typeof fromPool.pageView === "number") {
        return { ...baseItem, pageView: fromPool.pageView };
      }
      return baseItem;
    }).filter(Boolean);

    return { plan: p, relatedItems, byobuItems, scrollItems };
  }, [all, data, rankingList]);

  const hubSlugs = useMemo(() => getHubSlugsForEmaki(data), [data]);
  const primaryHub = useMemo(() => {
    if (!hubSlugs.length) return null;
    return getHubBySlug(hubSlugs[0]);
  }, [hubSlugs]);

  const [relatedBoards, setRelatedBoards] = useState([]);
  const [showAllDiscovery, setShowAllDiscovery] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const isExpanded = isDesktop || showAllDiscovery;

  useEffect(() => {
    setShowAllDiscovery(false);
  }, [data?.titleen]);

  useEffect(() => {
    if (!hubSlugs.length) {
      setRelatedBoards([]);
      return undefined;
    }
    let cancelled = false;
    fetchPublicBoards()
      .then((res) => {
        if (cancelled) return;
        const allBoards = Array.isArray(res) ? res : Array.isArray(res?.boards) ? res.boards : [];
        const seen = new Set();
        const next = [];
        for (const slug of hubSlugs) {
          for (const board of filterBoardsForHubSlug(allBoards, slug)) {
            const key = board?.id ?? board?.slug ?? board?.boardId;
            const dedupeKey =
              key != null ? String(key) : `${slug}:${board?.title ?? ""}`;
            if (seen.has(dedupeKey)) continue;
            seen.add(dedupeKey);
            next.push(board);
          }
        }
        setRelatedBoards(next);
      })
      .catch(() => {
        if (!cancelled) setRelatedBoards([]);
      });
    return () => {
      cancelled = true;
    };
  }, [hubSlugs]);

  const resolvedTitle =
    (data && emakiDisplayTitle(data, locale)) ||
    (!plan.ctaHref && primaryHub
      ? getLocalizedHubTitle(primaryHub, locale)
      : t(plan.titleKey));

  const resolvedCtaHref = plan.ctaHref || primaryHub?.path || null;
  const resolvedCtaLabel = plan.ctaHref
    ? t(plan.ctaKey)
    : HUB_CTA_LABEL[locale] || HUB_CTA_LABEL.en;

  const stopRailAsideBubble = (e) => {
    if (
      expandClickGuardUntilRef?.current &&
      Date.now() < expandClickGuardUntilRef.current
    ) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    e.stopPropagation();
  };

  return (
    <div
      className={`${styles.rail} ${isLtr ? styles.ltr : ""}`}
    >
      {isOpen
        ? onClose && (
            <button
              type="button"
              className={`${styles.railToggleBtn} ${styles.railCloseBtn}`}
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              title={t("discovery.railCollapseAria")}
              aria-label={t("discovery.railCollapseAria")}
            >
              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
            </button>
          )
        : onExpand && (
            <button
              type="button"
              className={`${styles.railToggleBtn} ${styles.railExpandBtn}`}
              onClick={(e) => {
                e.stopPropagation();
                onExpand();
              }}
              title={t("discovery.railExpandAria")}
              aria-label={t("discovery.railExpandAria")}
            >
              <FontAwesomeIcon icon={faTableColumns} aria-hidden="true" />
            </button>
          )}
      <div
        className={styles.head}
      >
        <h2 className={styles.title}>
          {resolvedTitle}
        </h2>
        <div className={styles.headActions}>
          {resolvedCtaHref && (
            <Link href={resolvedCtaHref}>
              <a
                className={styles.hubCta}
                onClick={stopRailAsideBubble}
              >
                {resolvedCtaLabel} →
              </a>
            </Link>
          )}
        </div>
      </div>
      <p className={styles.lead}>
        {t("discovery.railLead")}
      </p>
      {relatedBoards.length > 0 && (
        <div style={{ margin: "6px 0 12px" }}>
          <LinkedPublicBoards
            boards={relatedBoards}
            locale={locale}
            title={RELATED_BOARDS_TITLE[locale] || RELATED_BOARDS_TITLE.en}
            ariaLabel={RELATED_BOARDS_ARIA[locale] || RELATED_BOARDS_ARIA.en}
          />
        </div>
      )}
      {relatedItems.length === 0 &&
      byobuItems.length === 0 &&
      scrollItems.length === 0 ? (
        <p className={styles.empty}>
          {t("discovery.railEmpty")}
        </p>
      ) : (() => {
        // ナッジ設計: 1) 最優先ピック(最大2件) 2) 初期表示の関連・話題作(最大3件) 3) 残りは折りたたみ
        const primaryPicks =
          relatedItems.length > 0
            ? relatedItems.slice(0, 2)
            : scrollItems.slice(0, 1);
        const primaryIds = new Set(primaryPicks.map((i) => i.titleen));
        const secondaryPool = [
          ...relatedItems.slice(2),
          ...scrollItems.filter((i) => !primaryIds.has(i.titleen)),
          ...byobuItems.filter((i) => !primaryIds.has(i.titleen)),
        ];
        const initialSecondary = secondaryPool.slice(0, 3);
        const hiddenSecondary = secondaryPool.slice(3);

        const renderCard = (item, isPrimary = false, keySuffix = "") => (
          <li key={`${item.titleen}${keySuffix ? `-${keySuffix}` : ""}`}>
            <Link href={`/${item.titleen}`} prefetch={false}>
              <a
                className={`${styles.card} ${isPrimary ? styles.primaryNudgeCard : ""}`}
                onClick={(e) => {
                  stopRailAsideBubble(e);
                  onClose?.();
                }}
              >
                {item.thumb && (
                  <span className={styles.thumbWrap}>
                    <Image
                      src={item.thumb}
                      alt=""
                      className="h-full w-full object-cover"
                      width={112}
                      height={63}
                      sizes="112px"
                      loading="lazy"
                    />
                  </span>
                )}
                <span className={styles.body}>
                  <span className={styles.itemTitle}>
                    {emakiDisplayTitle(item, locale)}
                    {locale === "ja" && item.edition ? ` ${item.edition}` : ""}
                  </span>
                  <div className={styles.metaRow}>
                    <span className={styles.hint}>
                      {t("discovery.watchHint")}
                    </span>
                    {typeof item.pageView === "number" && (
                      <span className={styles.viewCount}>
                        <span className={styles.viewIcon} aria-hidden="true">
                          👁
                        </span>
                        {item.pageView.toLocaleString()}
                      </span>
                    )}
                  </div>
                </span>
              </a>
            </Link>
          </li>
        );

        return (
          <>
            <ul className={styles.list}>
              {primaryPicks.map((item) => renderCard(item, true))}
              {initialSecondary.length > 0 && (
                <li className={styles.sectionHeader} aria-hidden="true">
                  <span className={styles.sectionTitle}>
                    {t("discovery.railMoreCards")}
                  </span>
                </li>
              )}
              {initialSecondary.map((item, idx) => renderCard(item, false, idx))}
              {isExpanded &&
                hiddenSecondary.map((item, idx) => renderCard(item, false, idx))}
            </ul>
            {!isDesktop && hiddenSecondary.length > 0 && (
              <button
                type="button"
                className={styles.expandMoreBtn}
                onClick={(e) => {
                  stopRailAsideBubble(e);
                  setShowAllDiscovery((prev) => !prev);
                }}
              >
                {isExpanded
                  ? t("discovery.railShowFewerCards")
                  : t("discovery.railShowAllCards", {
                      count: hiddenSecondary.length,
                    })}
              </button>
            )}
          </>
        );
      })()}
            <Link href="/type/emaki?sort=views" prefetch={false}>
        <a
          className={styles.rankingLink}
          onClick={stopRailAsideBubble}
        >
          {t("discovery.ctaRanking")}
        </a>
      </Link>
    </div>
  );
};

export default ViewerDiscoveryRail;
