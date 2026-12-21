import EmakiTimelineSimple from "@/components/chronology/EmakiTimelineSimple";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import Title from "@/components/ui/Title";
import { getTimelineSimpleForLocale } from "@/data/chronology/emakiTimelineSimple";
import { buildTimelineJsonLd } from "@/utils/buildTimelineJsonLd";
import { getLiveSlugs } from "@/utils/getLiveSlugs";
import emakisData from "@/data/scroll-metadata";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";

const ERA_ALIAS = { "azuchi-momoyama-edo": "aduchimomoyama" };
import { useLocaleMeta } from "@/utils/func";
import styles from "@/styles/EmakiTimeline.module.css";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const Timeline = ({ simpleRows, liveSlugs, worksByEra }) => {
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
        <EmakiTimelineSimple rows={simpleRows} liveSlugs={liveSlugs} worksByEra={worksByEra} t={t} />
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
  const liveSet = new Set(liveSlugs);
  const worksByEra = {};
  for (const item of emakisData) {
    if (!liveSet.has(item.titleen)) continue;
    const rawEra = ERA_ALIAS[item.eraen] || item.eraen;
    if (!rawEra) continue;
    const name = emakiDisplayTitle(item, locale) || item.title || item.titleen;
    (worksByEra[rawEra] ||= []).push({
      titleen: item.titleen,
      name,
      edition: item.edition || "",
    });
  }
  for (const eraen of Object.keys(worksByEra)) {
    const counts = {};
    for (const w of worksByEra[eraen]) {
      counts[w.name] = (counts[w.name] || 0) + 1;
    }
    worksByEra[eraen] = worksByEra[eraen].map((w) => ({
      titleen: w.titleen,
      name:
        counts[w.name] > 1 && w.edition ? `${w.name}（${w.edition}）` : w.name,
    }));
  }

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      simpleRows,
      liveSlugs,
      worksByEra,
    },
  };
};
