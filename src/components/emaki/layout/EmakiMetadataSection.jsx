import { getLocalizedField } from "@/utils/emakiDisplayTitle";
/**
 * 絵巻ページのメタ情報セクション（紹介文・時代/カテゴリ・ハブリンク・出典・参考文献）。
 *
 * EmakiLandscapContent / EmakiPortraitContent の metadataB を共通化したもの。
 * metadataA（タイトル・ランキング・author・操作ボタン）は各レイアウトに残す。
 *
 * 差分は props で吸収:
 * - descContent: 紹介文のレンダリング結果（段落分割 or parse は呼び出し側で決める）
 * - eraTagTextColor: Landscape のみ（era タグの文字色を白/黒に強制）
 * - showRepresentativeLink: Landscape のみ（九相図代表巻リンク）
 * - tagCloud: Portrait のみ（metadataB 内 compact タグクラウド。Landscape は subgrid 側に配置）
 */
import KusouzuModelLink from "@/components/emaki/kusouzu/KusouzuModelLink";
import EmakiPersonLinks from "@/components/emaki/metadata/EmakiPersonLinks";
import ChojuGigaHubLink from "@/components/emaki/chouju-giga/ChojuGigaHubLink";
import HyakkiHubLink from "@/components/emaki/hyakki/HyakkiHubLink";
import SourceAttribution from "@/components/emaki/metadata/SourceAttribution";
import MangaRootsEmakiLink from "@/components/manga-roots/MangaRootsEmakiLink";
import { isKusouzuScroll } from "@/utils/buildKusouzuHubData";
import { isChojuGigaScroll } from "@/utils/buildChojuGigaHubData";
import { isHyakkiClusterScroll } from "@/utils/buildHyakkiHubData";
import { eraColor } from "@/utils/func";
import { resolveReferenceUrl } from "@/utils/amazonUrl";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "next-i18next";
import { LinkedPublicBoards } from "@/components/hub/LinkedPublicBoards";
import { fetchPublicBoards } from "@/libs/api/ugcApi";
import { getHubSlugsForEmaki } from "@/libs/hubPages";
import { filterBoardsForHubSlug } from "@/libs/hubPublicBoards";

const EmakiMetadataSection = ({
  data,
  locale,
  styles,
  descContent,
  eraTagTextColor = false,
  showRepresentativeLink = false,
  tagCloud = null,
}) => {
  const { t } = useTranslation("common");
  const {
    type,
    typeen,
    eraen,
    era,
    era_zh,
    era_fr,
    type_zh,
    type_fr,
    title,
    titleen,
    sourceImage,
    sourceImage_zh,
    sourceImage_fr,
    sourceImageUrl,
    sourceAuthor,
    sourceAuthor_zh,
    sourceAuthor_fr,
    sourceCollection,
    sourceLicense,
    reference,
    personname,
  } = data;

  const isKusouzu = isKusouzuScroll(data);
  const isChojuGiga = isChojuGigaScroll(data);
  const isHyakki = isHyakkiClusterScroll(data);

  const hubSlugs = useMemo(() => getHubSlugsForEmaki(data), [data]);
  const [relatedBoards, setRelatedBoards] = useState([]);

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

  const introTitleByType = {
    emaki: { ja: "絵巻の紹介", en: "Introduction to Emaki", "zh-Hans": "绘卷简介", fr: "Présentation du emaki", es: "Introducción al emaki", ko: "그림 두루마리(에마키) 소개" },
    byobu: { ja: "屏風の紹介", en: "Introduction to Byobu", "zh-Hans": "屏风简介", fr: "Présentation du byōbu", es: "Introducción al biombo (byōbu)", ko: "병풍화(뵤부) 소개" },
    birdseye: { ja: "鳥瞰図の紹介", en: "Introduction to Bird's-Eye View", "zh-Hans": "鸟瞰图简介", fr: "Présentation de la vue aérienne", es: "Introducción a la vista panorámica", ko: "조감도 소개" },
    tapestry: { ja: "タペストリーの紹介", en: "Introduction to Tapestry", "zh-Hans": "挂毯简介", fr: "Présentation de la tapisserie", es: "Introducción al tapiz", ko: "태피스트리 소개" },
  };
  const fallbackIntroTitle = {
    ja: type ? `${type}の紹介` : "作品の紹介",
    en: "About This Work",
    "zh-Hans": "作品简介",
    fr: "À propos de cette œuvre",
    es: "Sobre esta obra",
    ko: "작품 소개",
    ko: "작품 소개",
  };
  const currentIntroTitles = introTitleByType[typeen] || fallbackIntroTitle;

  return (
    <div className={styles.metadataB}>
      {/* 作品の紹介（タイプ別） */}
      <h4
        className={styles.metaBtitle}
        style={{
          "--border-color": eraColor(era) || "black", // カスタムプロパティを渡す
        }}
      >
        {currentIntroTitles[locale] || (locale === "ja" ? currentIntroTitles.ja : currentIntroTitles.en)}
      </h4>
      <div className={styles.desc}>{descContent}</div>
      {/*カテゴリー・時代タグ（紹介文の直後に置く）*/}
      <div className={styles.cat}>
        <Link href={`/era/${eraen}`}>
          <a
            className={styles.era}
            style={{
              border: eraColor(era),
              backgroundColor: eraColor(era),
              ...(eraTagTextColor
                ? { color: eraColor(era) ? "white" : "black" }
                : {}),
            }}
          >
            {locale === "ja"
              ? era
              : getLocalizedField(data, "era", locale) || `${eraen} period`}
          </a>
        </Link>
        <Link href={`/type/${typeen}`} className={styles.type}>
          <a>
            {locale === "ja"
              ? type
              : getLocalizedField(data, "type", locale) || typeen}
          </a>
        </Link>
      </div>
      <span
        className={styles.borderline}
        style={{ margin: "1rem 0 0.5rem 0" }}
      ></span>
      {isKusouzu && (
        <>
          {/* ハブ主導線はコメンタリーバー内ピルへ移設。下部はモデル・代表作のみ */}
          <KusouzuModelLink personname={personname} />
          {showRepresentativeLink && (
            <Link href="/kusouzumaki">
              <a className={styles.representativeLink}>
                {t("kusouzuHub.representativeLinkLabel")}
              </a>
            </Link>
          )}
        </>
      )}
      {!isKusouzu && <EmakiPersonLinks personname={personname} />}
      {isChojuGiga && <ChojuGigaHubLink variant="banner" />}
      {isHyakki && <HyakkiHubLink variant="banner" />}
      {relatedBoards.length > 0 && (
        <LinkedPublicBoards
          boards={relatedBoards}
          locale={locale}
          title={
            locale === "ja"
              ? "関連する公開ボード"
              : locale === "es"
                ? "Tableros públicos relacionados"
                : locale === "fr"
                  ? "Tableaux publics associés"
                  : locale === "zh-Hans"
                    ? "相关公开画板"
                    : locale === "ko" ? "관련 공개 보드" : locale === "ko" ? "관련 공개 보드" : "Related Polaroid Public Boards"
          }
          ariaLabel={
            locale === "ja"
              ? "関連する公開ボード一覧"
              : locale === "es"
                ? "Lista de tableros públicos relacionados"
                : locale === "ko" ? "관련 공개 보드 목록" : locale === "ko" ? "관련 공개 보드 목록" : "Related public boards list"
          }
        />
      )}
      <MangaRootsEmakiLink titleen={titleen} locale={locale} />
      {tagCloud}
      {/*メタ情報（出典・参考文献は折りたたみ表示）*/}
      <details className={styles.authority}>
        <summary className={styles.authoritySummary}>
          {locale === "ja"
            ? "出典・参考文献"
            : locale === "zh-Hans"
              ? "出处与参考文献"
              : locale === "fr"
                ? "Source et références"
                : locale === "es"
                  ? "Fuentes y referencias"
                  : locale === "ko" ? "출처 및 참고문헌" : locale === "ko" ? "출처 및 참고문헌" : "Source & References"}
        </summary>
        <SourceAttribution
          sourceImageUrl={sourceImageUrl}
          sourceImage={getLocalizedField(data, "sourceImage", locale) || sourceImage}
          sourceTitle={title}
          sourceTitleen={titleen}
          sourceAuthor={getLocalizedField(data, "sourceAuthor", locale) || sourceAuthor}
          sourceCollection={sourceCollection}
          license={sourceLicense}
          linkClassName={styles.sourceLink}
          showGuide={false}
        />
        {reference?.length > 0 && (
          <>
            <p className={styles.refLabel}>
              {locale === "ja" ? "参考文献" : locale === "es" ? "Referencias" : locale === "fr" ? "Références" : locale === "zh-Hans" ? "参考文献" : locale === "ko" ? "참고문헌" : locale === "ko" ? "참고문헌" : "References"}
            </p>
            <ul>
              {reference.map((item, i) => {
                const isAmazon =
                  item.type === "amazon" ||
                  /amazon\.(co\.jp|com)/i.test(item.url ?? "");
                return (
                  <li key={i}>
                    <a
                      href={resolveReferenceUrl(item) || "/"}
                      target="_blank"
                      rel={
                        isAmazon
                          ? "noopener noreferrer sponsored"
                          : "noopener noreferrer"
                      }
                      className={styles.sourceLink}
                    >
                      {item.title}
                      {isAmazon && (
                        <span
                          className={styles.refPr}
                          aria-label="PR"
                          style={{
                            fontSize: "0.75rem",
                            color: "#b45309",
                            backgroundColor: "#fef3c7",
                            padding: "1px 4px",
                            borderRadius: "3px",
                            marginLeft: "6px",
                            verticalAlign: "middle",
                            display: "inline-block",
                          }}
                        >
                          [PR]
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </details>
    </div>
  );
};

export default EmakiMetadataSection;
