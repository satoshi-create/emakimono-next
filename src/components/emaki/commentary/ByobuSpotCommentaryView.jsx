/**
 * 屏風モード専用 UI 断片（目次・カテゴリ・本文・前後ナビ）。
 */
import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import CommentarySectionIndex from "@/components/emaki/commentary/CommentarySectionIndex";
import { resolveByobuSpotLinkChips } from "@/components/emaki/commentary/useByobuSpotCommentary";
import { getLocalizedSpotName } from "@/utils/emakiDisplayTitle";

export const BYOBU_TEXT_LINK = {
  padding: 0,
  border: "none",
  background: "transparent",
  color: "var(--era-text)",
  fontSize: "inherit",
  fontWeight: 500,
  textDecoration: "underline",
  textUnderlineOffset: "2px",
  cursor: "pointer",
  lineHeight: 1.5,
};

/** 解説本文（SceneCommentaryBar .bodyText / .gendaibun）と同一 */
const BYOBU_BODY_TEXT = {
  fontSize: "0.85rem",
  lineHeight: 1.45,
  fontFamily: "var(--font-story)",
};

const BYOBU_NAV_BTN = {
  ...BYOBU_TEXT_LINK,
  ...BYOBU_BODY_TEXT,
  textDecoration: "none",
  display: "inline-flex",
  alignItems: "center",
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const BYOBU_NAV_BTN_NEXT = {
  ...BYOBU_NAV_BTN,
};

const EDITION_CHIP_STYLE = {
  display: "inline-flex",
  alignItems: "center",
  gap: "3px",
  padding: "2px 8px",
  borderRadius: 2,
  fontSize: "11.5px",
  lineHeight: 1.4,
  textDecoration: "none",
  backgroundColor: "var(--era-soft-bg)",
  border: "1px solid var(--era-border)",
  color: "var(--era-text)",
};

const HUB_CHIP_STYLE = {
  display: "inline-flex",
  alignItems: "center",
  gap: "3px",
  padding: "2px 8px",
  borderRadius: 2,
  fontSize: "11.5px",
  lineHeight: 1.4,
  textDecoration: "none",
  backgroundColor: "transparent",
  border: "1px solid var(--bar-border)",
  color: "var(--bar-text-muted)",
};

function ByobuSpotLinkChipRow({
  crossEditionLinks,
  hubComparisonLink,
  locale,
}) {
  if (!crossEditionLinks?.length && !hubComparisonLink) return null;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "6px",
        marginTop: "8px",
        width: "100%",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {crossEditionLinks?.length ? (
        <span
          style={{
            fontSize: "11px",
            color: "var(--bar-text-muted)",
            flexShrink: 0,
          }}
        >
          {locale === "en" ? "Editions:" : "他伝本:"}
        </span>
      ) : null}
      {crossEditionLinks?.map((item) => (
        <Link key={item.key} href={item.href} passHref>
          <a
            style={EDITION_CHIP_STYLE}
            onClick={(e) => e.stopPropagation()}
          >
            {`${item.label} ↗`}
          </a>
        </Link>
      ))}
      {hubComparisonLink ? (
        <Link href={hubComparisonLink.href} passHref>
          <a
            style={HUB_CHIP_STYLE}
            onClick={(e) => e.stopPropagation()}
          >
            {hubComparisonLink.label}
          </a>
        </Link>
      ) : null}
    </div>
  );
}

// 1. スポット目次（段構成一覧の屏風版）
export function ByobuSpotIndexSection({
  viewMode,
  isByobuSpotMode,
  spotActiveIndex,
  spotIndexRows,
  handleNavigateSpot,
  t,
}) {
  if (viewMode !== "index" || !isByobuSpotMode) return null;
  return (
    <CommentarySectionIndex
      activeIndex={spotActiveIndex}
      indexRows={spotIndexRows}
      onNavigate={handleNavigateSpot}
      t={t}
    />
  );
}

// 2. 選択スポットのカテゴリラベル
export function ByobuSpotCategoryLine({
  isByobuSpotMode,
  activeByobuSpot,
  categoryLabel,
}) {
  if (!isByobuSpotMode || !activeByobuSpot || !categoryLabel) return null;
  return (
    <p
      style={{
        margin: "4px 0 0",
        padding: "0 14px",
        color: "var(--bar-text-muted)",
        fontSize: "12px",
        fontWeight: 500,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {categoryLabel}
    </p>
  );
}

/** line-clamp 対象（2行制限）の本文のみ */
export function ByobuSpotClampText({
  isByobuSpotMode,
  activeByobuSpot,
  locale,
  spotDisplay,
}) {
  const { t } = useTranslation("common");
  if (!isByobuSpotMode || !activeByobuSpot) return null;

  if (!spotDisplay?.spotBody) {
    const emptyLabel = spotDisplay?.spotTitle
      ? t("viewer.spotBodyEmptyNamed", { name: spotDisplay.spotTitle })
      : t("viewer.spotBodyEmpty");
    return (
      <span
        style={{
          color: "var(--bar-text-muted)",
          display: "inline-block",
          minHeight: "2.5em",
        }}
      >
        {emptyLabel}
      </span>
    );
  }

  return (
    <span style={{ color: "var(--bar-text)" }}>{spotDisplay.spotBody}</span>
  );
}

/** 折りたたみ時も常時表示（クランプ外） */
export function ByobuSpotPersistentActions({
  isByobuSpotMode,
  activeByobuSpot,
  locale,
  spotDisplay,
  crossEditionLinks: crossEditionLinksProp,
  hubComparisonLink: hubComparisonLinkProp,
  titleen: titleenProp,
  onClearSelectedSpot = null,
}) {
  const { t } = useTranslation("common");
  const router = useRouter();
  const titleen =
    titleenProp ||
    (typeof router.query.slug === "string" ? router.query.slug : undefined);

  const linkSpotId = activeByobuSpot?.id;

  const { crossEditionLinks, hubComparisonLink } = useMemo(() => {
    if (crossEditionLinksProp != null || hubComparisonLinkProp != null) {
      return {
        crossEditionLinks: crossEditionLinksProp ?? [],
        hubComparisonLink: hubComparisonLinkProp ?? null,
      };
    }
    if (!linkSpotId) {
      return { crossEditionLinks: [], hubComparisonLink: null };
    }
    return resolveByobuSpotLinkChips(linkSpotId, titleen, locale);
  }, [
    crossEditionLinksProp,
    hubComparisonLinkProp,
    linkSpotId,
    titleen,
    locale,
  ]);

  if (!isByobuSpotMode) return null;

  const backLabel = t("viewer.backToSectionCommentary", {
    defaultValue:
      locale === "ja"
        ? "段の解説に戻る"
        : locale === "zh-Hans"
          ? "返回段落解说"
          : locale === "fr"
            ? "Retour au commentaire de section"
            : locale === "es"
              ? "Volver al comentario de la sección"
              : locale === "ko"
                ? "단 해설로 돌아가기"
                : "Back to section commentary",
  });

  const backToSceneNode =
    typeof onClearSelectedSpot === "function" ? (
      <span
        role="button"
        tabIndex={0}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          marginTop: "6px",
          padding: "4px 10px",
          borderRadius: "var(--radius-control, 6px)",
          border: "1px solid var(--bar-border)",
          backgroundColor: "var(--era-soft-bg, rgba(0, 0, 0, 0.03))",
          color: "var(--bar-text)",
          fontSize: "12px",
          fontWeight: 600,
          lineHeight: 1.4,
          cursor: "pointer",
          textDecoration: "none",
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClearSelectedSpot();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          e.stopPropagation();
          onClearSelectedSpot();
        }}
      >
        {`← ${backLabel}`}
      </span>
    ) : null;

  if (!activeByobuSpot) return backToSceneNode;

  if (!spotDisplay) return backToSceneNode;

  const hasComparisonChips =
    (Array.isArray(crossEditionLinks) && crossEditionLinks.length > 0) ||
    Boolean(hubComparisonLink);
  if (!hasComparisonChips) return backToSceneNode;

  return (
    <>
      <ByobuSpotLinkChipRow
        crossEditionLinks={crossEditionLinks}
        hubComparisonLink={hubComparisonLink}
        locale={locale}
      />
      {backToSceneNode}
    </>
  );
}

// 3. 本文: 未選択ガイド / 選択時スポット解説（後方互換）
export function ByobuSpotBodyContent(props) {
  return (
    <>
      <ByobuSpotClampText
        isByobuSpotMode={props.isByobuSpotMode}
        activeByobuSpot={props.activeByobuSpot}
        locale={props.locale}
        spotDisplay={props.spotDisplay}
      />
      <ByobuSpotPersistentActions {...props} />
    </>
  );
}

function resolveAdjacentSpots(allSpots, spotActiveIndex, locale, prevSpot, nextSpot) {
  const titleForRow = (row) => {
    const spot = row?.spot;
    if (!spot) return "";
    return getLocalizedSpotName(spot, locale);
  };
  const prev =
    prevSpot ??
    (spotActiveIndex > 0
      ? {
          index: spotActiveIndex - 1,
          title: titleForRow(allSpots[spotActiveIndex - 1]),
        }
      : null);
  const next =
    nextSpot ??
    (spotActiveIndex < allSpots.length - 1
      ? {
          index: spotActiveIndex + 1,
          title: titleForRow(allSpots[spotActiveIndex + 1]),
        }
      : null);
  return { prev, next };
}

// 4. フッター前後スポットナビ
export function ByobuSpotFooterNav({
  isByobuSpotMode,
  activeByobuSpot,
  allSpots,
  spotActiveIndex,
  locale,
  handleNavigateSpot,
  prevSpot,
  nextSpot,
}) {
  if (!isByobuSpotMode || !activeByobuSpot || allSpots.length === 0) {
    return null;
  }

  const { prev, next } = resolveAdjacentSpots(
    allSpots,
    spotActiveIndex,
    locale,
    prevSpot,
    nextSpot
  );

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flex: 1,
        minWidth: 0,
        gap: "6px",
        marginRight: "auto",
        maxWidth: "100%",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        style={{
          flex: "1 1 0",
          minWidth: 0,
          maxWidth: "42%",
          display: "flex",
          justifyContent: "flex-start",
        }}
      >
        <span
          role="button"
          tabIndex={next ? 0 : -1}
          aria-disabled={!next}
          aria-label={
            next
              ? locale === "en"
                ? `Next spot: ${next.title}`
                : `次のスポット: ${next.title}`
              : locale === "en"
                ? "No next spot"
                : "次のスポットなし"
          }
          title={
            next
              ? locale === "en"
                ? `Go to next spot: ${next.title}`
                : `次のスポットへ: ${next.title}`
              : undefined
          }
          style={{
            ...BYOBU_NAV_BTN,
            opacity: next ? 1 : 0.4,
            cursor: next ? "pointer" : "default",
            color: "var(--bar-text)",
            maxWidth: "100%",
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (next) handleNavigateSpot(next.index);
          }}
          onKeyDown={(e) => {
            if (!next) return;
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            e.stopPropagation();
            handleNavigateSpot(next.index);
          }}
        >
          {next
            ? `← ${next.title}`
            : locale === "en"
              ? "← Next"
              : "← 次へ"}
        </span>
      </div>
      <span
        style={{
          fontSize: "12px",
          fontWeight: 500,
          color: "var(--bar-text-muted)",
          flex: "0 0 auto",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {`${spotActiveIndex + 1} / ${allSpots.length}`}
      </span>
      <div
        style={{
          flex: "1 1 0",
          minWidth: 0,
          maxWidth: "42%",
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <span
          role="button"
          tabIndex={prev ? 0 : -1}
          aria-disabled={!prev}
          aria-label={
            prev
              ? locale === "en"
                ? `Previous spot: ${prev.title}`
                : `前のスポット: ${prev.title}`
              : locale === "en"
                ? "No previous spot"
                : "前のスポットなし"
          }
          title={
            prev
              ? locale === "en"
                ? `Go to previous spot: ${prev.title}`
                : `前のスポットへ: ${prev.title}`
              : undefined
          }
          style={{
            ...BYOBU_NAV_BTN_NEXT,
            opacity: prev ? 1 : 0.4,
            cursor: prev ? "pointer" : "default",
            color: "var(--bar-text)",
            maxWidth: "100%",
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (prev) handleNavigateSpot(prev.index);
          }}
          onKeyDown={(e) => {
            if (!prev) return;
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            e.stopPropagation();
            handleNavigateSpot(prev.index);
          }}
        >
          {prev
            ? `${prev.title} →`
            : locale === "en"
              ? "Previous →"
              : "前へ →"}
        </span>
      </div>
    </div>
  );
}