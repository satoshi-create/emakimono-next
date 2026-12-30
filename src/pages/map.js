import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import Title from "@/components/ui/Title";
import WorldScrollMap from "@/components/world-map/WorldScrollMap";
import { buildWorldMapEntries } from "@/lib/worldMap/buildWorldMapEntries";
import {
  emakiDisplayTitle,
  formatCountryLabel,
} from "@/utils/emakiDisplayTitle";
import styles from "@/components/world-map/worldMapStyles";
import { useEffect } from "react";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { trackMapView } from "@/libs/api/measurementUtils";

const WorldMapPage = ({ mapEntries }) => {
  const { t } = useTranslation("common");

  useEffect(() => {
    trackMapView({ map_scope: "world" });
  }, []);

  return (
    <>
      <Head pagetitle={t("worldMap.pagetitle")} pageDesc={t("worldMap.metaDesc")} />
      <Header fixed={false} />
      <Breadcrumbs name={t("worldMap.breadcrumb")} />
      <section className="section-grid section-padding">
        <Title as="h1" sectiontitle={t("worldMap.sectionTitle")} />
        <p className={styles.lead}>{t("worldMap.lead")}</p>
        <WorldScrollMap entries={mapEntries} t={t} />
      </section>
      <Footer />
    </>
  );
};

export default WorldMapPage;

function localizeCountry(meta, locale) {
  if (!meta) return "";
  if (locale === "ja") return meta.country || "";
  if (locale === "zh-Hans" && meta.country_zh) return meta.country_zh;
  if (locale === "fr" && meta.country_fr) return meta.country_fr;
  return formatCountryLabel(meta.countryen, locale) || meta.countryen || "";
}

export async function getStaticProps({ locale }) {
  const resolvedLocale = locale ?? "en";
  const raw = buildWorldMapEntries();
  const mapEntries = raw.map(
    ({ meta, countryen, readingDirection, ...rest }) => ({
      ...rest,
      countryen,
      readingDirection,
      displayTitle: emakiDisplayTitle(meta, resolvedLocale),
      countryLabel: localizeCountry(meta, resolvedLocale),
    })
  );

  return {
    props: {
      mapEntries,
      ...(await serverSideTranslations(resolvedLocale, ["common"])),
    },
  };
}