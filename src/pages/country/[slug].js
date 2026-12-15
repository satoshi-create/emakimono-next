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
import {
  formatCountryLabel,
  getLocalizedField,
} from "@/utils/emakiDisplayTitle";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useTranslation } from "next-i18next";

const Country = ({ taxonomyMeta, posts, slug }) => {
  const { locale } = useRouter();
  const { t } = useTranslation("common");
  const name =
    formatCountryLabel(taxonomyMeta.countryen, locale) ||
    getLocalizedField(taxonomyMeta, "country", locale);
  const pageTitle = t("taxonomy.countryGalleryTitle", { name });
  const pageDesc = t("taxonomy.countryPageDesc", { name });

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

export default Country;

export const getStaticPaths = async (context) => {
  const { locale } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const validSlugs = [
    ...new Set(
      tEmakisData
        .map(({ countryen }) =>
          typeof countryen === "string" ? countryen.trim().toLowerCase() : ""
        )
        .filter((slug) => slug.length > 0)
    ),
  ];
  const paths = buildI18nStaticPaths(validSlugs);
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const catslug = String(context.params.slug || "").trim().toLowerCase();
  const { locale } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;

  const sample =
    tEmakisData.find(
      ({ countryen }) =>
        String(countryen || "").trim().toLowerCase() === catslug
    ) || {};
  const taxonomyMeta = {
    country: sample.country ?? null,
    countryen: sample.countryen ?? null,
    country_zh: sample.country_zh ?? null,
    country_fr: sample.country_fr ?? null,
  };
  const removeNestedArrayObj = tEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });
  const filterdEmakisData = removeNestedArrayObj.filter(
    (item) => String(item.countryen || "").trim().toLowerCase() === catslug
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
