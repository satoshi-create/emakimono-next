import CardA from "@/components/ui/CardA";
import styles from "@/styles/HomeSectionLink.module.css";
import sectionStyles from "@/styles/TopRanking.module.css";
import Link from "next/link";
import { useTranslation } from "next-i18next";

/**
 * ホーム「いま人気の絵巻」。
 * emakis は index getStaticProps（ISR）から渡し、初回 HTML に載せて CLS を防ぐ。
 */
const TopRanking = ({ emakis = [], bcg = "var(--clr-surface)" }) => {
  const { t } = useTranslation("common");
  const top4 = emakis.slice(0, 4);

  if (top4.length === 0) return null;

  const isSurface = bcg === "var(--clr-surface)";

  return (
    <section
      className={sectionStyles.popularSection}
      style={!isSurface ? { backgroundColor: bcg } : undefined}
    >
      <div className={sectionStyles.popularGrid}>
        <CardA
          emakis={top4}
          columns="four"
          sectiontitle={t("home.popularSectionTitle")}
          sectiontitleen={t("home.popularSectionTitle")}
          bcg={bcg}
          listChrome="contentOnly"
          forceLtrGrid
        />
      </div>
      <div
        className={`section-grid ${styles.wrap} ${
          isSurface ? styles.wrapSurface : ""
        }`}
      >
        <Link href="/ranking">
          <a>
            <button type="button" className={styles.btn}>
              {t("home.popularMoreLink")}
            </button>
          </a>
        </Link>
      </div>
    </section>
  );
};

export default TopRanking;
