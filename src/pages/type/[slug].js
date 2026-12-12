import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import {
  default as enData,
  default as jaData,
} from "@/data/scroll-metadata";
import { removeNestedEmakisObj } from "@/utils/func";
import { getLocalizedField } from "@/utils/emakiDisplayTitle";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useTranslation } from "next-i18next";

const Type = ({ taxonomyMeta, posts, slug }) => {
  const { locale } = useRouter();
  const { t } = useTranslation("common");
  const name = getLocalizedField(taxonomyMeta, "type", locale);
  const pageTitle = t("taxonomy.typeGalleryTitle", { name });
  const pageDesc = t("taxonomy.typePageDesc", { name });

  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={pageDesc} />
      <Header />
      <Breadcrumbs name={name} />
      <CardA
        emakis={posts}
        columns={"three"}
        sectionname={"recommend"}
        sectiontitle={pageTitle}
      />
      <Footer />
    </>
  );
};

export default Type;

export const getStaticPaths = async (context) => {
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const validSlugs = [
    ...new Set(
      tEmakisData
        .map(({ typeen }) => typeen)
        .filter((slug) => typeof slug === "string" && slug.trim().length > 0)
        .map((slug) => slug.trim())
    ),
  ];
  const paths = buildI18nStaticPaths(validSlugs);
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const catslug = context.params.slug;
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const sample = tEmakisData.find(({ typeen }) => typeen === catslug) || {};
  const taxonomyMeta = {
    type: sample.type ?? null,
    typeen: sample.typeen ?? null,
    type_zh: sample.type_zh ?? null,
    type_fr: sample.type_fr ?? null,
  };
  const removeNestedArrayObj = tEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });
  const filterdEmakisData = removeNestedArrayObj.filter(
    (item) => item.typeen === catslug
  );

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      taxonomyMeta,
      posts: filterdEmakisData,
      slug: catslug,
    },
  };
};