import EmakiTimelineSimple from "@/components/chronology/EmakiTimelineSimple";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import Title from "@/components/ui/Title";
import { getTimelineSimpleForLocale } from "@/data/chronology/emakiTimelineSimple";
import { buildTimelineJsonLd } from "@/utils/buildTimelineJsonLd";
import { getLiveSlugs } from "@/utils/getLiveSlugs";
import { useLocaleMeta } from "@/utils/func";
import styles from "@/styles/EmakiTimeline.module.css";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const Timeline = ({ simpleRows, liveSlugs }) => {
  const { t } = useTranslation("common");
  const { t: meta } = useLocaleMeta();
  const { locale, defaultLocale } = useRouter();

  // 絵巻ページ/時代ページからのアンカーリンク（#simple-{eraen} / #{eraen}）先へスクロール
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const rawId = hash.slice(1);
    const el =
      document.getElementById(rawId) ||
      document.getElementById(`simple-${rawId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const jsonLd = buildTimelineJsonLd({
    locale,
    defaultLocale,
    pageName: t("timeline.pagetitle"),
    pageDescription: t("timeline.metaDesc"),
    siteTitle: meta.siteTitle,
    rows: simpleRows,
  });

  return (
    <>
      <Head
        pagetitle={t("timeline.pagetitle")}
        pageDesc={t("timeline.metaDesc")}
        jsonLd={jsonLd}
      />
      <Header fixed={false} />
      <Breadcrumbs name={t("timeline.breadcrumb")} />
      <section className="section-grid section-padding">
        <Title sectiontitle={t("timeline.sectionTitle")} />
        <p className={styles.lead}>{t("timeline.lead")}</p>
        <EmakiTimelineSimple rows={simpleRows} liveSlugs={liveSlugs} t={t} />
        <p className={styles.note}>{t("timeline.note")}</p>
      </section>
      <Footer />
    </>
  );
};

export default Timeline;

export const getStaticProps = async ({ locale }) => {
  const simpleRows = getTimelineSimpleForLocale(locale);
  const liveSlugs = getLiveSlugs();

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      simpleRows,
      liveSlugs,
    },
  };
};
