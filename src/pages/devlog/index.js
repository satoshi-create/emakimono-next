import LegalPageLayout from "@/components/layout/LegalPageLayout";
import styles from "@/styles/DevlogPage.module.css";
import Link from "next/link";
import devlogEntries from "@/data/devlog/entries.json";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const Devlog = ({ entries }) => {
  const { t } = useTranslation("common");

  return (
    <LegalPageLayout
      pagetitle={t("devlog.pagetitle")}
      pageDesc={t("devlog.metaDesc")}
      breadcrumbName={t("devlog.breadcrumb")}
      sectionTitle={t("devlog.pagetitle")}
      showRelated={false}
    >
      <p className={styles.lead}>{t("devlog.lead")}</p>
      {entries.length === 0 ? (
        <p className={styles.empty}>{t("devlog.empty")}</p>
      ) : (
        <ol className={styles.list}>
          {entries.map((entry, index) => (
            <li
              key={`${entry.date}-${entry.title}-${index}`}
              className={styles.item}
            >
              <time className={styles.date} dateTime={entry.date}>
                {entry.date}
              </time>
              <h3 className={styles.title}>{entry.title}</h3>
              {entry.description && (
                <p className={styles.description}>{entry.description}</p>
              )}
              {Array.isArray(entry.tags) && entry.tags.length > 0 && (
                <ul className={styles.tags}>
                  {entry.tags.map((tag) => (
                    <li key={tag} className={styles.tag}>
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
              {entry.page_url && (
                <Link href={entry.page_url}>
                  <a className={styles.pageLink}>{t("devlog.viewPage")}</a>
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
    </LegalPageLayout>
  );
};

export default Devlog;

export const getStaticProps = async ({ locale }) => {
  const entries = Array.isArray(devlogEntries) ? devlogEntries : [];

  return {
    props: {
      entries,
      ...(await serverSideTranslations(locale, ["common"])),
    },
  };
};
