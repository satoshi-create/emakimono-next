import { getLocalizedEntityName } from "@/utils/emakiDisplayTitle";
import CustomTagCloud from "@/components/keyword/CustomTagCloud";
import Button from "@/components/ui/Button";
import Title from "@/components/ui/Title";
import styles from "@/styles/KeywordList.module.css";
import { useRouter } from "next/router";

const Keywords = ({ sectiontitle, sectiontitleen, path, allTags }) => {
  const { locale } = useRouter();
  return (
    <section className={`section-grid section-padding `}>
      <Title sectiontitle={sectiontitle} sectiontitleen={sectiontitleen} />

      <div className={`${styles.tags} ${locale === "ja" && styles.jatags}`}>
        <CustomTagCloud tags={allTags} />
        {/* {allTags.map((item, index) => {
          const { name, id, slug, total, ruby } = item;

          return (
            <Link href={`/keyword/${slug}`} key={index}>
              <a className={styles.title}>
                <p>
                  {getLocalizedEntityName(item, locale)}
                  <span className={styles.total}>{`(${total})`}</span>
                </p>
              </a>
            </Link>
          );
        })} */}
      </div>
      {path && (
        <Button
          title={
            locale === "en"
              ? "View a list of keywords !!"
              : locale === "ko" ? "전체 키워드 보기" : locale === "es" ? "Ver todas las palabras clave" : locale === "fr" ? "Voir tous les mots-clés" : locale === "zh-Hans" ? "查看全部关键词" : locale === "ja" ? "キーワード一覧を見る" : "View all keywords"
          }
          path={path}
          style={"tag"}
        />
      )}
    </section>
  );
};

export default Keywords;
