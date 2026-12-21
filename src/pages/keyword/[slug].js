import { emakiDisplayTitle, getLocalizedField } from "@/utils/emakiDisplayTitle";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import { default as emakisData } from "@/data/scroll-metadata";
import { keywordItem, removeNestedEmakisObj } from "@/utils/func";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

function resolveKeywordDisplayName({ locale, name, nameen, name_zh, name_fr, name_es, name_ko }) {
  return getLocalizedField({ name, nameen, name_zh, name_fr, name_es, name_ko }, "name", locale) || nameen || name || "";
}

const Emaki = ({ name, posts, nameen, name_zh, name_fr, name_es, name_ko, slug }) => {
  const { locale } = useRouter();
  const { t } = useTranslation("common");
  const keywordName = resolveKeywordDisplayName({
    locale,
    name,
    nameen,
    name_zh,
    name_fr,
    name_es,
    name_ko,
  });
  const count = posts?.length ?? 0;
  const sampleItems = (posts ?? []).slice(0, 4);
  const sampleTitles = sampleItems
    .map((item) => emakiDisplayTitle(item, locale))
    .filter(Boolean)
    .join(
      locale === "en" ||
        locale === "es" ||
        locale === "fr" ||
        locale === "ko"
        ? ", "
        : locale === "zh-Hans"
          ? "、"
          : "・"
    );

  const pagetitle =
    count > 0
      ? t("keywordDetail.metaTitleWithCount", { name: keywordName, count })
      : t("keywordDetail.metaTitleEmpty", { name: keywordName });

  const samplesFragment = sampleTitles
    ? locale === "en"
      ? `, including ${sampleTitles}`
      : locale === "es"
        ? `, incluyendo ${sampleTitles}`
        : locale === "fr"
          ? `, dont ${sampleTitles}`
          : locale === "ko"
            ? ` (${sampleTitles} 등)`
            : locale === "zh-Hans"
              ? `『${sampleTitles}』等`
              : `『${sampleTitles}』などの`
    : "";

  const pageDesc =
    count > 0
      ? t("keywordDetail.metaDescWithCount", {
          name: keywordName,
          count,
          samples: samplesFragment,
        })
      : t("keywordDetail.metaDescEmpty", { name: keywordName });

  const sectionTitle = t("keywordDetail.sectionTitle", { name: keywordName });

  return (
    <>
      <Head pagetitle={pagetitle} pageDesc={pageDesc} />
      <Header slug={`keyword/${slug}`} />
      <Breadcrumbs
        name={keywordName}
        test={t("keywordList.breadcrumb")}
        testen={"keyword/keywordlist"}
      />
      <CardA
        emakis={posts}
        columns={"three"}
        sectionname={"recommend"}
        sectiontitle={sectionTitle}
        sectiontitleen={sectionTitle}
      />
      <Footer />
    </>
  );
};

export const getStaticPaths = async () => {
  const paths = buildI18nStaticPaths(
    keywordItem(emakisData).map(({ slug }) => slug)
  );
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const keywordslug = context.params.slug;
  const { locale } = context;
  const keyword = keywordItem(emakisData).find(
    ({ slug }) => slug === keywordslug
  );

  if (!keyword) {
    return { notFound: true };
  }

  const filterdEmakisData = emakisData.filter((x) => {
    if (x.keyword) {
      const filterdTag = x.keyword.some((y) => y.slug === keywordslug);
      return filterdTag;
    }
  });

  const removeNestedArrayObj = filterdEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      name: keyword.name ?? null,
      nameen: keyword.id ?? null,
      name_zh: keyword.name_zh ?? null,
      name_fr: keyword.name_fr ?? null,
      name_es: keyword.name_es ?? null,
      name_ko: keyword.name_ko ?? null,
      posts: removeNestedArrayObj,
      slug: keywordslug,
    },
  };
};

export default Emaki;