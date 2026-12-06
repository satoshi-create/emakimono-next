import { resolvePublicBoardLocale } from "@/utils/resolvePublicBoardLocale";
import { useTranslation } from "next-i18next";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import emakisData from "@/data/scroll-metadata";
import { filterEmakisForHub, getAllHubPages, getHubHref } from "@/libs/hubPages";
import {
  getBoardPermissions,
  isClientBoardAdmin,
  parseOdaiMeta,
} from "./polaroidBoardPolicy";
import { usePolaroidBoardMeta } from "./usePolaroidBoardMeta";

export function PolaroidBoardInfoCard({
  isEn,
  locale,
  isCollabMode,
  isSharedMode,
  collabBoard,
  setCollabBoard,
  roomParam,
  personalParam,
  items,
  collabTitleDraft: collabTitleDraftProp,
  setCollabTitleDraft: setCollabTitleDraftProp,
  collabDescription: collabDescriptionProp,
  onSaveCollabTitle: onSaveCollabTitleProp,
  onSaveCollabDescription: onSaveCollabDescriptionProp,
  personalMeta: personalMetaProp,
  setPersonalMeta: setPersonalMetaProp,
  onSavePersonalTitle: onSavePersonalTitleProp,
  onSavePersonalDescription: onSavePersonalDescriptionProp,
  relatedHubSlugs: relatedHubSlugsProp,
  onChangeRelatedHubSlugs: onChangeRelatedHubSlugsProp,
  onSaveSharedToMyBoard,
  roomError,
  setRoomError,
  authorName,
  onAuthorNameChange,
  isRefreshing,
  refreshSuccess,
  onRefreshRoom,
}) {
  const router = useRouter();
  const { t } = useTranslation("common");
  const internalMeta = usePolaroidBoardMeta({
    router,
    isCollabMode,
    roomParam,
    personalParam,
    collabBoard,
    setCollabBoard,
    setRoomError,
  });

  const collabTitleDraft = collabTitleDraftProp ?? internalMeta.collabTitleDraft;
  const setCollabTitleDraft = setCollabTitleDraftProp ?? internalMeta.setCollabTitleDraft;
  const collabDescription =
    collabDescriptionProp ?? internalMeta.parsedCollab.cleanDescription;
  const onSaveCollabTitle = onSaveCollabTitleProp ?? internalMeta.handleSaveCollabTitle;
  const onSaveCollabDescription =
    onSaveCollabDescriptionProp ?? internalMeta.handleSaveCollabDescription;
  const personalMeta = personalMetaProp ?? internalMeta.personalMeta;
  const setPersonalMeta = setPersonalMetaProp ?? internalMeta.setPersonalMeta;
  const onSavePersonalTitle =
    onSavePersonalTitleProp ?? internalMeta.handleSavePersonalTitle;
  const onSavePersonalDescription =
    onSavePersonalDescriptionProp ?? internalMeta.handleSavePersonalDescription;
  const relatedHubSlugs =
    relatedHubSlugsProp ??
    (isCollabMode
      ? internalMeta.parsedCollab.relatedHubs
      : internalMeta.personalMeta?.relatedHubs || []);
  const onChangeRelatedHubSlugs =
    onChangeRelatedHubSlugsProp ??
    (isCollabMode
      ? internalMeta.handleSaveCollabRelatedHubs
      : internalMeta.handleSavePersonalRelatedHubs);

  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef(null);
  const allHubs = getAllHubPages();
  const selectedHubs = allHubs.filter((h) => relatedHubSlugs.includes(h.slug));
  const unselectedHubs = allHubs.filter((h) => !relatedHubSlugs.includes(h.slug));

  const relatedEmakis = useMemo(() => {
    if (!selectedHubs.length) return [];
    const seen = new Set();
    const list = [];
    for (const hub of selectedHubs) {
      for (const emaki of filterEmakisForHub(emakisData, hub)) {
        const slug = emaki?.slug || emaki?.titleen;
        if (!slug || seen.has(slug)) continue;
        seen.add(slug);
        list.push({
          slug,
          titleJa: `${emaki.title ?? ""}${emaki.edition ? ` ${emaki.edition}` : ""}`.trim(),
          titleEn: `${emaki.titleen ?? slug}`.trim(),
        });
      }
    }
    return list;
  }, [selectedHubs]);

  const displayTitle = isCollabMode
    ? collabTitleDraft || collabBoard?.title || ""
    : personalMeta?.title || "";

  const isBoardAdmin = isClientBoardAdmin();
  const { canEditBoardMeta } = getBoardPermissions({
    isCollabMode,
    isSharedMode,
    isBoardAdmin,
    isBoardOwner: Boolean(collabBoard?.isOwner),
  });

  const odaiMeta = useMemo(() => {
    const rawDesc = isCollabMode
      ? collabBoard?.description
      : personalMeta?.description;
    if (!rawDesc) return null;
    const parsed = parseOdaiMeta(rawDesc);
    return parsed.prompt ? parsed : null;
  }, [isCollabMode, collabBoard?.description, personalMeta?.description]);

  const locCollab = useMemo(
    () => (isCollabMode ? resolvePublicBoardLocale(collabBoard, locale) : null),
    [isCollabMode, collabBoard, locale]
  );

  const fallbackPromptText = useMemo(() => {
    if (isCollabMode && locCollab) {
      return locCollab.prompt || locCollab.description || locCollab.title || "";
    }
    if (odaiMeta?.prompt) return odaiMeta.prompt;
    const desc = isCollabMode ? collabDescription : personalMeta?.description;
    if (typeof desc === "string" && desc.trim()) {
      return desc.replace(/<!--[\s\S]*?-->/g, "").trim();
    }
    return displayTitle || "";
  }, [isCollabMode, locCollab, odaiMeta, collabDescription, personalMeta?.description, displayTitle]);

  const currentItemCount = items?.length ?? collabBoard?.items?.length ?? 0;

  useEffect(() => {
    if (!expanded) return;
    const handleMouseDown = (e) => {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [expanded]);

  const pillBtnStyle = {
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    color: "#475569",
    borderRadius: 8,
    height: 28,
    padding: "0 10px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    whiteSpace: "nowrap",
    fontFamily: "inherit",
  };

  if (!expanded) {
    const targetDone =
      odaiMeta?.targetCount > 0 && currentItemCount >= odaiMeta.targetCount;
    const countLabel = odaiMeta?.targetCount > 0 ? (targetDone ? t("polaroidBoard.completed") : t("polaroidBoard.countProgress", { current: currentItemCount, target: odaiMeta.targetCount })) : t("polaroidBoard.countItems", { count: currentItemCount });

    const odaiModeLabel = odaiMeta
      ? (() => {
          const m = odaiMeta.mode;
          const base = m === "coop" ? t("polaroidBoard.modeCoop") : m === "utaawase" ? t("polaroidBoard.modeUtaawase") : m === "unique" ? t("polaroidBoard.modeUnique") : m || "";
          if (!base) return "";
          return odaiMeta.onePerUser ? `${base}${t("polaroidBoard.onePerUserSuffix")}` : base;
        })()
      : "";

    const ellipsisText = {
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      minWidth: 0,
    };

    return (
      <aside
        ref={cardRef}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          top: 14,
          left: 14,
          zIndex: 25,
          height: 32,
          background: "rgba(255, 255, 255, 0.97)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(15, 23, 42, 0.14)",
          borderRadius: 999,
          boxShadow: "0 6px 20px rgba(15, 23, 42, 0.1)",
          padding: "0 10px 0 12px",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          whiteSpace: "nowrap",
          maxWidth: "calc(100% - 28px)",
          overflow: "hidden",
        }}
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          title={
            (isCollabMode ? (locCollab?.prompt || locCollab?.title) : displayTitle) || t("polaroidBoard.boardDefaultTitle")
          }
          style={{
            border: "none",
            background: "transparent",
            padding: 0,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            flex: odaiMeta ? "1 1 auto" : undefined,
            fontFamily: "inherit",
            overflow: "hidden",
          }}
        >
          <span style={{ fontSize: 13, flexShrink: 0 }}>
            {isCollabMode ? "🌐" : "🔒"}
          </span>
            {fallbackPromptText ? (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#0f172a",
                  ...ellipsisText,
                }}
              >
                {fallbackPromptText}
              </span>
            ) : null}
          </button>

          {isCollabMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (typeof window !== "undefined" && collabBoard?.id) {
                  try {
                    window.sessionStorage.setItem(
                      "emakimono_active_collab_room_v1",
                      JSON.stringify({ id: collabBoard.id, title: collabBoard.title || "" })
                    );
                  } catch {}
                }
                const singleEmaki = relatedEmakis.length === 1 ? relatedEmakis[0] : null;
                const primaryHub = selectedHubs.length > 0 ? selectedHubs[0] : null;
                const targetPath = singleEmaki?.slug
                  ? `/emaki/${encodeURIComponent(singleEmaki.slug)}`
                  : primaryHub
                  ? getHubHref(primaryHub)
                  : "/emaki-hub";
                router.push(targetPath, undefined, { locale: router.locale });
              }}
              style={{
                border: "none",
                background: "#8a6d3b",
                color: "#ffffff",
                borderRadius: 999,
                height: 24,
                padding: "0 11px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                whiteSpace: "nowrap",
                fontFamily: "inherit",
                boxShadow: "0 1px 4px rgba(138, 109, 59, 0.25)",
              }}
            >
              {t("polaroidBoard.exploreScrollsForTheme")}
            </button>
          )}

          {canEditBoardMeta && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            style={pillBtnStyle}
          >
            {t("polaroidBoard.editBtn")}
          </button>
        )}

        {selectedHubs.map((hub) => (
          <Link
            href={getHubHref(hub)}
            key={hub.slug}
            locale={locale}
            passHref
          >
            <a
              title={
                t("polaroidBoard.openHubTitle", { title: locale === "ko" ? (hub.titleKo || hub.titleEn || hub.titleJa) : locale === "es" ? (hub.titleEs || hub.titleEn || hub.titleJa) : locale === "fr" ? (hub.titleFr || hub.titleEn || hub.titleJa) : locale === "zh-Hans" ? (hub.titleZh || hub.titleEn || hub.titleJa) : isEn ? (hub.titleEn || hub.titleJa) : (hub.titleJa || hub.titleEn) })
              }
              style={{
                display: "inline-flex",
                alignItems: "center",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 9px",
                borderRadius: 999,
                background: "#ecfdf5",
                color: "#047857",
                border: "1px solid #6ee7b7",
                flexShrink: 0,
                whiteSpace: "nowrap",
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              {locale === "ko" ? (hub.titleKo || hub.titleEn || hub.titleJa) : locale === "es" ? (hub.titleEs || hub.titleEn || hub.titleJa) : locale === "fr" ? (hub.titleFr || hub.titleEn || hub.titleJa) : locale === "zh-Hans" ? (hub.titleZh || hub.titleEn || hub.titleJa) : isEn ? (hub.titleEn || hub.titleJa) : (hub.titleJa || hub.titleEn)}
            </a>
          </Link>
        ))}

        {isSharedMode && (
          <button
            type="button"
            onClick={onSaveSharedToMyBoard}
            title={t("polaroidBoard.saveToPersonalTitle")}
            style={pillBtnStyle}
          >
            {t("polaroidBoard.saveBtn")}
          </button>
        )}
      </aside>
    );
  }


  return (
    <aside
      ref={cardRef}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        position: "absolute",
        top: 14,
        left: 14,
        zIndex: 25,
        width: "min(340px, calc(100vw - 32px))",
        background: "rgba(255, 255, 255, 0.96)",
        backdropFilter: "blur(6px)",
        border: "1px solid rgba(15, 23, 42, 0.12)",
        borderRadius: 12,
        boxShadow: "0 6px 20px rgba(15, 23, 42, 0.08)",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: isCollabMode ? "#dcfce7" : "#f1f5f9",
              color: isCollabMode ? "#166534" : "#334155",
              flexShrink: 0,
            }}
          >
            <span>{isCollabMode ? "🌐" : "🔒"}</span>
            <span>
              {isCollabMode ? t("polaroidBoard.publicTab") : t("polaroidBoard.personalTab")}
            </span>
          </span>
        </div>

        <button
          type="button"
          title={t("polaroidBoard.closePanel")}
          onClick={() => setExpanded(false)}
          style={{
            border: "1px solid #e2e8f0",
            background: "#f8fafc",
            color: "#475569",
            borderRadius: 6,
            height: 26,
            padding: "0 8px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            whiteSpace: "nowrap",
            fontFamily: "inherit",
          }}
        >
          {t("polaroidBoard.closeBtn")}
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {isCollabMode ? (
          <input
            type="text"
            value={collabTitleDraft}
            onChange={(e) => setCollabTitleDraft(e.target.value)}
            onBlur={onSaveCollabTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            placeholder={t("polaroidBoard.themeTitlePlaceholder")}
            style={{
              width: "100%",
              fontSize: 15,
              fontWeight: 700,
              color: "#0f172a",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 7,
              padding: "6px 9px",
              fontFamily: "inherit",
            }}
          />
        ) : (
          <input
            type="text"
            value={personalMeta?.title || ""}
            onChange={(e) =>
              setPersonalMeta((prev) => ({ ...prev, title: e.target.value }))
            }
            onBlur={(e) => onSavePersonalTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            placeholder={t("polaroidBoard.personalTitlePlaceholder")}
            style={{
              width: "100%",
              fontSize: 15,
              fontWeight: 700,
              color: "#0f172a",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 7,
              padding: "6px 9px",
              fontFamily: "inherit",
            }}
          />
        )}

        {isCollabMode ? (
          <textarea
            rows={2}
            defaultValue={collabDescription || ""}
            key={`${collabBoard?.id || "room"}-${collabDescription || ""}`}
            onBlur={(e) => onSaveCollabDescription(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            placeholder={
              t("polaroidBoard.themeDescPlaceholder")
            }
            style={{
              width: "100%",
              fontSize: 12.5,
              lineHeight: 1.45,
              color: "#475569",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 7,
              padding: "5px 9px",
              resize: "vertical",
              fontFamily: "inherit",
            }}
          />
        ) : (
          <textarea
            rows={2}
            value={personalMeta?.description || ""}
            onChange={(e) =>
              setPersonalMeta((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            onBlur={(e) => onSavePersonalDescription(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            placeholder={
              t("polaroidBoard.boardMemoPlaceholder")
            }
            style={{
              width: "100%",
              fontSize: 12.5,
              lineHeight: 1.45,
              color: "#475569",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 7,
              padding: "5px 9px",
              resize: "vertical",
              fontFamily: "inherit",
            }}
          />
        )}

        {roomError && (
          <div style={{ fontSize: 11, fontWeight: 700, color: "#dc2626" }}>
            {roomError}
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>
            {t("polaroidBoard.relatedThemeHubs")}
          </span>
          {unselectedHubs.length > 0 && onChangeRelatedHubSlugs && (
            <select
              value=""
              onChange={(e) => {
                const slug = e.target.value;
                if (slug && !relatedHubSlugs.includes(slug)) {
                  onChangeRelatedHubSlugs([...relatedHubSlugs, slug]);
                }
              }}
              style={{
                fontSize: 11.5,
                padding: "3px 6px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                maxWidth: 185,
              }}
            >
              <option value="">
                {t("polaroidBoard.addHubBtn")}
              </option>
              {unselectedHubs.map((h) => (
                <option key={h.slug} value={h.slug}>
                  {locale === "ko" ? (h.titleKo || h.titleEn || h.titleJa) : locale === "es" ? (h.titleEs || h.titleEn || h.titleJa) : locale === "fr" ? (h.titleFr || h.titleEn || h.titleJa) : locale === "zh-Hans" ? (h.titleZh || h.titleEn || h.titleJa) : isEn ? (h.titleEn || h.titleJa) : h.titleJa}
                </option>
              ))}
            </select>
          )}
        </div>

        {selectedHubs.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {selectedHubs.map((hub) => (
              <span
                key={hub.slug}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "2px 7px",
                  borderRadius: 999,
                  background: "#ecfdf5",
                  color: "#047857",
                  border: "1px solid #a7f3d0",
                }}
              >
                <Link href={hub.path} locale={locale} passHref>
                  <a style={{ color: "inherit", textDecoration: "none" }}>
                    {locale === "ko" ? (hub.titleKo || hub.titleEn || hub.titleJa) : locale === "es" ? (hub.titleEs || hub.titleEn || hub.titleJa) : locale === "fr" ? (hub.titleFr || hub.titleEn || hub.titleJa) : locale === "zh-Hans" ? (hub.titleZh || hub.titleEn || hub.titleJa) : isEn ? (hub.titleEn || hub.titleJa) : hub.titleJa}
                  </a>
                </Link>
                {onChangeRelatedHubSlugs && (
                  <button
                    type="button"
                    aria-label="Remove hub"
                    onClick={() =>
                      onChangeRelatedHubSlugs(
                        relatedHubSlugs.filter((s) => s !== hub.slug)
                      )
                    }
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#059669",
                      fontSize: 11,
                      cursor: "pointer",
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        {relatedEmakis.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
            {relatedEmakis.map((emaki) => (
              <Link
                href={`/${emaki.slug}`}
                key={emaki.slug}
                locale={locale}
                passHref
              >
                <a
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "2px 7px",
                    borderRadius: 999,
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    border: "1px solid #bfdbfe",
                    textDecoration: "none",
                  }}
                >
                  📜 {isEn ? emaki.titleEn : emaki.titleJa}
                </a>
              </Link>
            ))}
          </div>
        )}
      </div>

      {isCollabMode ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            paddingTop: 6,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11.5,
              color: "#475569",
              flex: 1,
              minWidth: 0,
            }}
          >
            <span style={{ whiteSpace: "nowrap" }}>
              {t("polaroidBoard.authorLabel")}
            </span>
            <input
              type="text"
              maxLength={30}
              value={authorName}
              onChange={(e) => onAuthorNameChange(e.target.value)}
              placeholder={t("polaroidBoard.authorPlaceholder")}
              style={{
                width: "100%",
                fontSize: 12,
                padding: "4px 7px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
              }}
            />
          </label>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={onRefreshRoom}
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              padding: "5px 10px",
              borderRadius: 6,
              border: "1px solid #f59e0b",
              background: "#fffbeb",
              color: "#b45309",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {isRefreshing
              ? "..."
              : refreshSuccess ? t("polaroidBoard.updatedDone") : t("polaroidBoard.refreshLatest")}
          </button>
        </div>
      ) : isSharedMode ? (
        <button
          type="button"
          onClick={onSaveSharedToMyBoard}
          style={{
            width: "100%",
            padding: "6px 10px",
            borderRadius: 7,
            border: "none",
            background: "#0f172a",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {isEn ? "Save to Personal Board" : "個人ボードに保存する"}
        </button>
      ) : null}
    </aside>
  );
}
