import Keywords from "@/components/emaki/metadata/Keywords";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import ExtractingListData from "@/utils/ExtractingListData";
import { keywordItem, useLocaleData } from "@/utils/func";
import "lazysizes";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const KeywordsComp = () => {
  useLocaleData();
  const { t } = useTranslation("common");
  const removeNestedArrayObj = ExtractingListData();

  const allKeywords = keywordItem(removeNestedArrayObj);
  const pageTitle = t("keywordList.pageTitle");
  const pageDesc = t("keywordList.pageDesc");
  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={pageDesc} />
      <Header />
      <Breadcrumbs name={pageTitle} />

      <Keywords
        sectiontitle={t("keywordList.sectionTitle")}
        sectiontitleen={t("keywordList.sectionTitle")}
        allTags={allKeywords}
      />
      <Footer />
    </>
  );
};

export const getStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
    },
  };
};

export default KeywordsComp;
