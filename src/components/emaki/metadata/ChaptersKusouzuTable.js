import Title from "@/components/ui/Title";
import AllKusouzuChapters from "@/data/scroll-texts/kusouzu-chapters";
import styles from "@/styles/ChaptersTable.module.css";
import { getLocalizedField, isJa } from "@/utils/emakiDisplayTitle";
import { faCircle, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";

const ChaptersKusouzuTable = ({
  sectiontitle,
  sectiontitleen,
  KusouzuArrObj,
}) => {
  const { t } = useTranslation("common");
  const { locale } = useRouter();
  const ja = isJa(locale);

  const chapterKusouzuMatching = (contentTitle, stageId) =>
    KusouzuArrObj.filter((item) => item.title === contentTitle).some((item) =>
      item.kusouzuslug?.some((slug) => slug.id === stageId)
    );

  return (
    <section className={`section-grid section-padding `}>
      <Title sectiontitle={sectiontitle} sectiontitleen={sectiontitleen} />
      <table className={styles.table}>
        <colgroup>
          {/* <col span="2" className={styles.col1} />
          <col span="3" className={styles.col2} /> */}
        </colgroup>
        <thead className={styles.thead}>
          <tr>
            <th>{t("kusouzuHub.tableStage")}</th>
            <th>{t("kusouzuHub.tableTitle")}</th>
            <th>{t("kusouzuHub.tableDesc")}</th>
            <th>{t("kusouzuHub.tableModern")}</th>
            {KusouzuArrObj.map((item, i) => {
              return (
                <th key={i} className={styles.contents}>
                  {getLocalizedField(item, "title", locale) ||
                    item.titleen ||
                    item.title}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {AllKusouzuChapters.map((item, i) => {
            const {
              stage_en,
              stage_ch,
              title,
              titleen,
              ruby,
              slug,
              desc,
              descen,
              gendaibun,
            } = item;
            const displayTitle =
              getLocalizedField(item, "title", locale) || titleen || title;
            const displayDesc =
              getLocalizedField(item, "desc", locale) || descen || desc;
            return (
              <tr key={i}>
                <td className={styles.chapter}>
                  {t("kusouzuHub.tableStageLabel", { stage: stage_ch })}
                </td>
                <td>
                  {ja ? (
                    <ruby>
                      {title} <rp>(</rp>
                      <rt>{ruby}</rt>
                      <rp>)</rp>
                    </ruby>
                  ) : (
                    displayTitle
                  )}
                </td>
                <td className={styles.summary}>
                  <p
                    dangerouslySetInnerHTML={{
                      __html: displayDesc,
                    }}
                  ></p>
                </td>
                <td className={styles.gendaibun}>
                  <p
                    dangerouslySetInnerHTML={{
                      __html: ja ? gendaibun : "",
                    }}
                  ></p>
                </td>
                {KusouzuArrObj.map((item, i) => {
                  return (
                    <td key={i}>
                      {chapterKusouzuMatching(item.title, stage_en) ? (
                        <Link href={`/kusouzu/${slug}`}>
                          <a className={styles.link}>
                            <FontAwesomeIcon icon={faCircle} />
                          </a>
                        </Link>
                      ) : (
                        <span>
                          <FontAwesomeIcon icon={faXmark} />
                        </span>
                      )}
                    </td>
                  );
                })}
                {/* <td>
                  {chapterKusouzuMatching("九相図巻", stage_en) ? (
                    <Link href={`/kusouzu/${titleen}`}>
                      <a className={styles.link}>
                        <FontAwesomeIcon icon={faCircle} />
                      </a>
                    </Link>
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faXmark} />
                    </span>
                  )}
                </td> */}
                {/* <td>
                  {chapterKusouzuMatching("九相図", stage_en) ? (
                    <Link href={`/kusouzu/${titleen}`}>
                      <a className={styles.link}>
                        <FontAwesomeIcon icon={faCircle} />
                      </a>
                    </Link>
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faXmark} />
                    </span>
                  )}
                </td>
                <td>
                  {chapterKusouzuMatching("九相詩絵巻", stage_en) ? (
                    <Link href={`/kusouzu/${titleen}`}>
                      <a className={styles.link}>
                        <FontAwesomeIcon icon={faCircle} />
                      </a>
                    </Link>
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faXmark} />
                    </span>
                  )}
                </td>
                <td>
                  {chapterKusouzuMatching("檀林皇后九相観", stage_en) ? (
                    <Link href={`/kusouzu/${titleen}`}>
                      <a className={styles.link}>
                        <FontAwesomeIcon icon={faCircle} />
                      </a>
                    </Link>
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faXmark} />
                    </span>
                  )}
                </td> */}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};

export default ChaptersKusouzuTable;
