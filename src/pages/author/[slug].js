import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import {
  default as enData,
  default as jaData,
} from "@/data/scroll-metadata";
import { authorItem, removeNestedEmakisObj } from "@/utils/func";
import { getLocalizedField } from "@/utils/emakiDisplayTitle";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useTranslation } from "next-i18next";

const Author = ({ taxonomyMeta, posts, slug }) => {
  const { locale } = useRouter();
  const { t } = useTranslation("common");
  const rawName = getLocalizedField(taxonomyMeta, "author", locale);
  const name =
    locale === "en" &&
    typeof rawName === "string" &&
    /^[a-z0-9]+(-[a-z0-9]+)+$/.test(rawName)
      ? rawName
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : rawName;
  const count = posts?.length || 1;
  const featured =
    getLocalizedField(posts?.[0], "title", locale) || name;
  const pageTitle = t("taxonomy.authorGalleryTitle", { name, count });
  const pageDesc = t("taxonomy.authorPageDesc", { name, count, featured });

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

export const getStaticPaths = async (context) => {
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;
  const paths = buildI18nStaticPaths(
    authorItem(tEmakisData).map(({ authoren }) => authoren)
  );
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const authorslug = context.params.slug;
  const { locale, locales } = context;
  const tEmakisData = locale === "ja" ? jaData : enData;
  const sample =
    tEmakisData.find(({ authoren }) => authoren === authorslug) || {};
  const taxonomyMeta = {
    author: sample.author ?? null,
    authoren: sample.authoren ?? null,
    author_zh: sample.author_zh ?? null,
    author_fr: sample.author_fr ?? null,
  };

  const removeNestedArrayObj = tEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });

  const filterdEmakisData = removeNestedArrayObj.filter(
    ({ authoren }) => authoren === authorslug
  );

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      taxonomyMeta,
      posts: filterdEmakisData,
      slug: authorslug,
    },
  };
};

export default Author;