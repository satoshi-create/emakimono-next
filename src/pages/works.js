import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import ExtractingListData from "@/utils/ExtractingListData";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const AllWorksGalleryPage = () => {
  const { t } = useTranslation("common");
  const allWorks = ExtractingListData();

  const pageTitle = t("home.galleryLink", "All Works");
  const pageDesc = t(
    "allWorks.metaDesc",
    "Browse all horizontal scrolls, folding screens, handscrolls, and narrative tapestries in one place."
  );

  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={pageDesc} />
      <Header />
      <Breadcrumbs name={pageTitle} />
      <CardA
        emakis={allWorks}
        columns="three"
        sectionname="all-works"
        sectiontitle={pageTitle}
      />
      <Footer />
    </>
  );
};

export default AllWorksGalleryPage;

export async function getStaticProps({ locale }) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "ja", ["common"])),
    },
  };
}
