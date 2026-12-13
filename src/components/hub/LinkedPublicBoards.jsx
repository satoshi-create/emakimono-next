import Link from "next/link";
import { parseOdaiMeta } from "@/components/emaki/viewer/board/polaroidBoardPolicy";
import { resolvePublicBoardLocale } from "@/utils/resolvePublicBoardLocale";

const FALLBACK_UNTITLED = {
  ja: "みんなのポラロイドボードを見る・貼る",
  en: "View Community Polaroid Board",
  "zh-Hans": "查看社区拍立得画板",
  fr: "Voir le tableau polaroid communautaire",
  es: "Ver el tablero polaroid comunitario",
  ko: "커뮤니티 폴라로이드 보드 보기",
};

function pickTrimmed(...candidates) {
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim();
  }
  return "";
}

function resolveBoardTitle(board, locale) {
  if (!board || typeof board !== "object") return "";
  const resolved = resolvePublicBoardLocale(board, locale);
  if (resolved && resolved.title && resolved.title !== String(board.title || "").trim()) {
    return resolved.title;
  }
  const odai =
    typeof board.description === "string"
      ? parseOdaiMeta(board.description)
      : null;

  if (locale === "ja") {
    return pickTrimmed(board.title, board.titleJa, odai?.title);
  }

  const locKey = `title_${locale}`;
  const camel =
    locale === "zh-Hans"
      ? "titleZh"
      : `title${locale.charAt(0).toUpperCase()}${locale.slice(1)}`;

  return pickTrimmed(
    board[locKey],
    board[camel],
    odai?.[locKey],
    odai?.[camel],
    board.titleEn,
    board.title_en,
    odai?.titleEn,
    odai?.title_en,
    board.title,
    odai?.title
  );
}

function formatItemCount(count, itemCountLabel, locale) {
  if (typeof itemCountLabel === "function") {
    return itemCountLabel(count);
  }
  if (typeof itemCountLabel === "string") {
    return itemCountLabel;
  }
  return locale === "ja" ? `（${count}枚）` : ` (${count})`;
}

function buildBoardLabel(board, locale, untitledLabel, itemCountLabel) {
  const untitled =
    untitledLabel ||
    FALLBACK_UNTITLED[locale] ||
    FALLBACK_UNTITLED.en;
  const base = resolveBoardTitle(board, locale) || untitled;
  const hasCount =
    board.itemCount != null &&
    board.itemCount !== "" &&
    Number.isFinite(Number(board.itemCount));
  const countPart = hasCount
    ? formatItemCount(Number(board.itemCount), itemCountLabel, locale)
    : "";
  return `📌 ${base}${countPart} →`;
}

const linkStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "2px 0",
  borderRadius: 4,
  background: "transparent",
  border: "none",
  color: "var(--clr-link, #065fd4)",
  fontSize: 13,
  fontWeight: 500,
  textDecoration: "none",
};

const wrapStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  alignItems: "flex-start",
};

const titleStyle = {
  margin: 0,
  width: "100%",
  fontSize: 13,
  fontWeight: 600,
  color: "rgb(114 114 114)",
};

export function LinkedPublicBoards({
  boards,
  locale,
  title,
  ariaLabel,
  itemCountLabel,
  untitledLabel,
  className,
}) {
  if (!Array.isArray(boards) || boards.length === 0) {
    return null;
  }

  const navFallback = {
    ja: "公開ポラロイドボードへのリンク",
    en: "Linked public polaroid boards",
    "zh-Hans": "相关公开拍立得画板链接",
    fr: "Liens vers les tableaux polaroid publics",
    es: "Enlaces a tableros polaroid públicos",
    ko: "공개 폴라로이드 보드 링크",
  };
  const navLabel =
    ariaLabel || title || navFallback[locale] || navFallback.en;

  return (
    <nav aria-label={navLabel} className={className} style={wrapStyle}>
      {title ? <p style={titleStyle}>{title}</p> : null}
      {boards.map((board) => {
        if (!board || typeof board.id !== "string" || !board.id) {
          return null;
        }
        const label = buildBoardLabel(
          board,
          locale,
          untitledLabel,
          itemCountLabel
        );
        const href = `/board?room=${encodeURIComponent(board.id)}`;
        return (
          <Link key={board.id} href={href} locale={locale} passHref>
            <a style={linkStyle}>{label}</a>
          </Link>
        );
      })}
    </nav>
  );
}