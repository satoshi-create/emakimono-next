import { AppContext } from "@/context/AppContext";
import EmakiMetaBadges from "@/components/ui/EmakiMetaBadges";
import { getAllHubPages, getHubSlugsForEmaki } from "@/libs/hubPages";
import styles from "@/styles/CardA.module.css";
import {
  emakiDisplayTitle,
  formatEraBadgeLabel,
  formatTypeLabel,
  getLocalizedField,
} from "@/utils/emakiDisplayTitle";
import { eraColor } from "@/utils/func";
import { faEye, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import emakisData from "@/data/scroll-metadata";
import { resolveRotatingThumb } from "@/data/thumbRotationConfig";
import { isCloudflareDeliveredUrl } from "@/utils/cloudflareImageUrl";
import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { useContext, useMemo } from "react";

const normalizePath = (path) => {
  if (!path) return "/";
  const withoutQuery = path.split("?")[0].split("#")[0];
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery || "/";
};

const SingleCardA = ({
  item,
  sectiontitle,
  columns,
  needdesc,
  variant,
  onNavigateStart,
}) => {
  const { locale, asPath } = useRouter();
  const { t } = useTranslation("common");
  const { closeSearchModal, rankingData } = useContext(AppContext);
  const resolvedThumbInfo = useMemo(() => {
    const fullRecord = Array.isArray(emakisData)
      ? emakisData.find((e) => e && e.titleen === item?.titleen)
      : null;
    return resolveRotatingThumb(fullRecord || item);
  }, [item]);
  const {
    titleen,
    title,
    thumb,
    thumbObjectPosition,
    edition,
    author,
    authoren,
    era,
    eraen,
    desc,
    typeen,
    type,
    subtype,
    keyword,
  } = item;

  // ランキング順位・閲覧数を検索
  const rankInfo = useMemo(() => {
    const index = rankingData.findIndex((r) => r.titleen === titleen);
    if (index < 0) return null;
    return { rank: index + 1, pageView: rankingData[index].pageView };
  }, [rankingData, titleen]);

  const viewerHref = item.viewerHref || `/${titleen}`;
  const polaroidClipHref = viewerHref.includes("?")
    ? `${viewerHref}&polaroid=1`
    : `${viewerHref}?polaroid=1`;
  const candidateHubs = useMemo(() => {
    const slugs = getHubSlugsForEmaki(item);
    if (!slugs.length) return [];
    const bySlug = new Map(getAllHubPages().map((h) => [h.slug, h]));
    return slugs.map((s) => bySlug.get(s)).filter(Boolean);
  }, [item]);
  const filterDesc = typeof desc === "string" ? desc.substring(0, 40) : "";
  const descTemp = `${title} ${
    author && `（${author}）`
  }の全シーンを、縦書き、横スクロールで楽しむことができます。`;

  const baseUrl =
    "https://res.cloudinary.com/dw2gjxrrf/image/upload/fl_progressive";

  const handleDevDeleteScroll = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const confirmed = window.confirm(
      `開発環境: 「${title || titleen}」（${titleen}）のローカルJSON・画像・サムネイルを削除しますか？`
    );
    if (!confirmed) return;
    try {
      const res = await fetch("/api/dev/delete-scroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titleen }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        window.location.reload();
      } else {
        alert(
          data.error ||
            data.message ||
            `削除に失敗しました (${res.status})`
        );
      }
    } catch (err) {
      alert(err?.message || String(err));
    }
  };

  const handleCardClick = (e) => {
    if (!onNavigateStart) {
      closeSearchModal();
      return;
    }
    const anchor = e.target.closest("a");
    const href = anchor?.getAttribute("href");
    if (!href || href.startsWith("#")) {
      closeSearchModal();
      return;
    }
    if (normalizePath(href) === normalizePath(asPath)) {
      closeSearchModal();
      return;
    }
    onNavigateStart();
  };

  return (
    <div className={styles.cardOuter} onClick={handleCardClick}>
      {sectiontitle === "さまざまな絵巻" && (
        <h4 className={styles.subtype} id="alart" value="test">
          {sectiontitle === "さまざまな絵巻" && `${subtype}絵巻`}
          {sectiontitle === "横スクロールで楽しむワイド美術" && type}
        </h4>
      )}
      <div className={styles.card} style={{ position: "relative" }}>
        {process.env.NODE_ENV === "development" && titleen ? (
          <button
            type="button"
            aria-label="開発: 作品削除"
            onClick={handleDevDeleteScroll}
            className="absolute top-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-md border border-red-700/50 bg-red-600/90 p-0 text-white cursor-pointer"
          >
            <FontAwesomeIcon icon={faTrash} className="text-[14px]" />
          </button>
        ) : null}
        <div className={styles.single} style={{ position: "relative" }}>
          <Link href={viewerHref}>
            <a className={styles.singleLink}>
              <Image
                src={resolvedThumbInfo.thumb || thumb}
                alt={title}
                layout="fill"
                objectFit="cover"
                objectPosition={resolvedThumbInfo.thumbObjectPosition || thumbObjectPosition || "center center"}
                sizes="(max-width: 767px) 50vw, (max-width: 1200px) 25vw, 300px"
                loading="lazy"
                placeholder="blur"
                blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkmF/vAwADMQFs4YXxygAAAABJRU5ErkJggg=="
                unoptimized={isCloudflareDeliveredUrl(
                  resolvedThumbInfo.thumb || thumb
                )}
              />
            </a>
          </Link>
        </div>
        <div className={styles.footer}>
          <EmakiMetaBadges
            className={styles.cat}
            typeLabel={
              formatTypeLabel(typeen, locale) ||
              getLocalizedField(item, "type", locale) ||
              type
            }
            typeHref={typeen ? `/type/${typeen}` : undefined}
            isByobu={typeen === "byobu"}
            eraLabel={
              locale === "ja"
                ? formatEraBadgeLabel(era, eraen)
                : getLocalizedField(item, "era", locale) || `${eraen} period`
            }
            eraHref={eraen ? `/era/${eraen}` : undefined}
            eraColor={eraColor(era)}
            rankLabel={
              rankInfo ? t("rank.badge", { rank: rankInfo.rank }) : undefined
            }
            rankHref={rankInfo ? "/type/emaki?sort=views" : undefined}
            showRankIcon={Boolean(rankInfo)}
          />
          <div className={styles.contentBlock}>
            <Link href={viewerHref}>
              <a>
                <h3 className={styles.title}>
                  {emakiDisplayTitle(item, locale)}{" "}
                  {locale === "ja" && edition}
                </h3>
              </a>
            </Link>
            {author ? (
              <Link href={`/author/${authoren}`}>
                <a className={styles.authorLink}>
                  <h4 className={styles.author}>
                    {getLocalizedField(item, "author", locale)}
                  </h4>
                </a>
              </Link>
            ) : (
              <div className={styles.authorSpacer} aria-hidden="true" />
            )}
          </div>
          <div className={styles.keywordRow}>
            {rankInfo && (
              <span className={styles.viewCount}>
                <FontAwesomeIcon icon={faEye} />
                {` ${Number(rankInfo.pageView).toLocaleString()}`}
              </span>
            )}
            {keyword && (
              <div className={styles.keyword}>
                {keyword.slice(0, 3).map((item, index) => {
                  const { name, slug, id } = item;
                  return (
                    <Link href={`/keyword/${slug}`} key={index}>
                      <a className={styles.keywordLink}>
                        {locale === "ja"
                          ? name
                          : getLocalizedField(item, "name", locale) || id || name}
                      </a>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SingleCardA;
