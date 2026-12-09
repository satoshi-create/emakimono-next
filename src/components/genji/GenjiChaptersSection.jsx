import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import Title from "@/components/ui/Title";
import styles from "@/styles/GenjiHub.module.css";
import { pureImageUrl } from "@/utils/buildGenjiHubData";
import { getLocalizedField, isJa } from "@/utils/emakiDisplayTitle";
import { isCloudflareDeliveredUrl } from "@/utils/cloudflareImageUrl";

const filterBtnBase = {
  fontFamily: "var(--font-ui)",
  fontSize: "0.875rem",
  padding: "0.5rem 0.875rem",
  borderRadius: "4px",
  border: "1px solid rgb(211 211 211 / 0.8)",
  cursor: "pointer",
  background: "var(--clr-bg)",
  color: "var(--clr-text)",
};

export default function GenjiChaptersSection({ chapters = [] }) {
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const ja = isJa(locale);
  const [onlyWithScroll, setOnlyWithScroll] = useState(true);
  const scrollChaptersCount = chapters.filter((c) => c.hasScroll).length;
  const visibleChapters = onlyWithScroll
    ? chapters.filter((c) => c.hasScroll)
    : chapters;

  return (
    <section className={`section-grid section-padding ${styles.chapterSection}`}>
      <Title sectiontitle={t("genjiHub.chapterSectionTitle")} />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "1.25rem",
        }}
      >
        <button
          type="button"
          aria-pressed={onlyWithScroll}
          onClick={() => setOnlyWithScroll(true)}
          style={{
            ...filterBtnBase,
            ...(onlyWithScroll
              ? {
                  borderColor: "var(--clr-accent-green)",
                  background: "rgb(84 137 106 / 0.12)",
                  fontWeight: 600,
                }
              : {}),
          }}
        >
          {t("genjiHub.filterChaptersWithScroll", {
            count: scrollChaptersCount,
          })}
        </button>
        <button
          type="button"
          aria-pressed={!onlyWithScroll}
          onClick={() => setOnlyWithScroll(false)}
          style={{
            ...filterBtnBase,
            ...(!onlyWithScroll
              ? {
                  borderColor: "var(--clr-accent-green)",
                  background: "rgb(84 137 106 / 0.12)",
                  fontWeight: 600,
                }
              : {}),
          }}
        >
          {t("genjiHub.filterChaptersAll", {
            count: chapters.length,
          })}
        </button>
      </div>
      {visibleChapters.length === 0 ? (
        <p className={styles.chapterEmpty}>{t("genjiHub.noResult")}</p>
      ) : (
        <ul className={styles.chapterGrid}>
          {visibleChapters.map((chapter) => {
            const thumbSrc =
              pureImageUrl(chapter.thumbnailUrl) || pureImageUrl(chapter.thumb);
            const displayTitle =
              getLocalizedField(chapter, "title", locale) ||
              chapter.titleen ||
              chapter.title;
            const displayDesc =
              (ja ? chapter.summary : null) ||
              getLocalizedField(chapter, "desc", locale) ||
              chapter.descen ||
              chapter.summary ||
              "";
            const chapterNum = ja ? chapter.chapter_ch : chapter.chapter_en;
            return (
              <li key={chapter.slug}>
                <Link href={`/genji/${chapter.slug}`}>
                  <a className={styles.chapterCard}>
                    {thumbSrc && (
                      <span className={styles.chapterThumbWrap}>
                        <Image
                          className={styles.chapterThumb}
                          src={thumbSrc}
                          alt={displayTitle}
                          layout="fill"
                          sizes="(max-width: 768px) 100vw, 25vw"
                          unoptimized={isCloudflareDeliveredUrl(thumbSrc)}
                        />
                      </span>
                    )}
                    <span className={styles.chapterCardBody}>
                      <span
                        className={`${styles.chapterNumberBadge} ${
                          ja ? "" : styles.chapterNumberBadgeEn
                        }`}
                      >
                        {t("genjiHub.chapterNumber", { chapter: chapterNum })}
                      </span>
                      <h2 className={styles.chapterTitle}>{displayTitle}</h2>
                      {ja && (
                        <span className={styles.chapterRuby}>
                          {chapter.ruby}
                        </span>
                      )}
                      <span className={styles.chapterDesc}>{displayDesc}</span>
                      <span
                        className={
                          chapter.hasScroll
                            ? styles.chapterMeta
                            : styles.chapterMetaEmpty
                        }
                      >
                        {chapter.hasScroll
                          ? t("genjiHub.scrollAvailable", {
                              count: chapter.scrollTitleens.length,
                            })
                          : t("genjiHub.scrollNone")}
                      </span>
                    </span>
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}