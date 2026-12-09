import Image from "next/image";
import Title from "@/components/ui/Title";
import styles from "@/styles/KusouzuHub.module.css";
import {
  buildCloudflareImageUrl,
  isCloudflareDeliveredUrl,
} from "@/utils/cloudflareImageUrl";
import { getLocalizedField, isJa } from "@/utils/emakiDisplayTitle";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";

const IMG_PROPS = { width: 533, height: 300, loading: "lazy" };
const IMG_SIZES = "(max-width: 768px) 100vw, 280px";

const EDITION_LABEL_KEYS = {
  kusouzumaki: "kusouzuHub.editionKamakura",
  kusouzu_kobayasieieitaku: "kusouzuHub.editionEitaku",
  "nine-stages-of-decay-empress-danrin": "kusouzuHub.editionDanrin",
};

const StageThumb = ({ stage }) => {
  const alt = stage.title;

  if (stage.thumbCloudinary) {
    const src = buildCloudflareImageUrl(stage.thumbCloudinary, [], {
      purpose: "display",
      requestWidth: 800,
    });
    return (
      <Image
        src={src}
        alt={alt}
        {...IMG_PROPS}
        sizes={IMG_SIZES}
        className={styles.stageThumb}
        unoptimized
      />
    );
  }

  if (stage.thumb) {
    return (
      <Image
        src={stage.thumb}
        alt={alt}
        {...IMG_PROPS}
        sizes={IMG_SIZES}
        className={styles.stageThumb}
        unoptimized={isCloudflareDeliveredUrl(stage.thumb)}
      />
    );
  }

  return null;
};

const editionLabel = (edition, locale, t) => {
  const key = EDITION_LABEL_KEYS[edition.titleen];
  if (key) return t(key);
  return (
    getLocalizedField(edition, "title", locale) ||
    edition.titleen ||
    edition.title
  );
};

const KusouzuStageGrid = ({ stages }) => {
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const ja = isJa(locale);

  return (
    <section className={`section-grid section-padding ${styles.stageSection}`}>
      <Title sectiontitle={t("kusouzuHub.stageSectionTitle")} />
      <ul className={styles.stageGrid}>
        {stages.map((stage) => {
          const displayTitle =
            getLocalizedField(stage, "title", locale) ||
            stage.titleen ||
            stage.title;
          const displayDesc =
            getLocalizedField(stage, "desc", locale) ||
            stage.descen ||
            stage.desc;
          const editions = stage.editions ?? [];
          const hasImage = stage.thumbCloudinary || stage.thumb;

          return (
            <li key={stage.slug}>
              <article className={styles.stageCard}>
                <Link href={`/kusouzu/${stage.slug}`}>
                  <a className={styles.stageCardMain}>
                    {hasImage && (
                      <div className={styles.stageThumbWrap}>
                        <StageThumb stage={stage} />
                      </div>
                    )}
                    <div className={styles.stageCardBody}>
                      <span className={styles.stageLabel}>
                        {t("kusouzuHub.stageNumber", {
                          stage: stage.stage_ch,
                        })}
                      </span>
                      <h3 className={styles.stageTitle}>
                        {ja ? (
                          <ruby>
                            {stage.title} <rp>(</rp>
                            <rt>{stage.ruby}</rt>
                            <rp>)</rp>
                          </ruby>
                        ) : (
                          displayTitle
                        )}
                      </h3>
                      {displayDesc && (
                        <p className={styles.stageDesc}>{displayDesc}</p>
                      )}
                    </div>
                  </a>
                </Link>
                <div className={styles.stageCtaRow}>
                  {editions.length > 0 ? (
                    editions.map((edition) => (
                      <Link key={edition.titleen} href={edition.href}>
                        <a className={styles.stageCta}>
                          {t("kusouzuHub.stageViewIn", {
                            scroll: editionLabel(edition, locale, t),
                          })}
                        </a>
                      </Link>
                    ))
                  ) : (
                    <span className={styles.stageMetaEmpty}>
                      {t("kusouzuHub.stageNoScrolls")}
                    </span>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default KusouzuStageGrid;
