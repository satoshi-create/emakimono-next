import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import Title from "@/components/ui/Title";
import EmakiEraTimeline from "@/components/chronology/EmakiEraTimeline";
import {
  en as enTimelineSimple,
  ja as jaTimelineSimple,
} from "@/data/chronology/emakiTimelineSimple";
import {
  default as enData,
  default as jaData,
} from "@/data/scroll-metadata";
import { removeNestedEmakisObj } from "@/utils/func";
import { getLocalizedField } from "@/utils/emakiDisplayTitle";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { getLiveSlugs } from "@/utils/getLiveSlugs";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useTranslation } from "next-i18next";

const Emaki = ({
  taxonomyMeta,
  posts,
  slug,
  liveSlugs,
  hasTimeline,
}) => {
  const { locale } = useRouter();
  const { t } = useTranslation("common");
  const name = getLocalizedField(taxonomyMeta, "era", locale);
  const pageTitle = t("taxonomy.eraGalleryTitle", { name });
  const pageDesc = t("taxonomy.eraPageDesc", { name });
  const timelineEraName = name;

  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={pageDesc} />
      <Header slug={`era/${slug}`} />
      <Breadcrumbs name={name} />
      {hasTimeline && (
        <section className="section-grid section-padding">
          <Title
            sectiontitle={t("timeline.embedEraTitle", { era: timelineEraName })}
          />
          <EmakiEraTimeline eraen={slug} liveSlugs={liveSlugs} t={t} />
        </section>
      )}
      <CardA
        emakis={posts}
        columns={"three"}
        sectionname={"recommend"}
        pagetitle={name}
        sectiontitle={pageTitle}
      />
      <Footer />
    </>
  );
};

export default Emaki;

export const getStaticPaths = async (context) => {
  const { locale, locales } = context;
  const tEmakisData = locale === "en" ? enData : jaData;
  const slugs = [
    ...new Set(
      tEmakisData
        .map(({ eraen }) => eraen)
        .filter(
          (slug) => typeof slug === "string" && slug.trim().length > 0
        )
    ),
  ];
  const paths = buildI18nStaticPaths(slugs);
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const eraslug = context.params.slug;
  const { locale, locales } = context;
  const tEmakisData = locale === "en" ? enData : jaData;

  const sample = tEmakisData.find(({ eraen }) => eraen === eraslug) || {};
  const taxonomyMeta = {
    era: sample.era,
    eraen: sample.eraen,
    era_zh: sample.era_zh,
    era_fr: sample.era_fr,
  };
  const removeNestedArrayObj = tEmakisData.map((item) => {
    return removeNestedEmakisObj(item);
  });
  const filterdEmakisData = removeNestedArrayObj.filter(
    (item) => item.eraen === eraslug
  );

  const matchedTimelineEra = (
    locale === "en" ? enTimelineSimple : jaTimelineSimple
  ).find((era) => era.eraen === eraslug);

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      taxonomyMeta,
      posts: filterdEmakisData,
      slug: eraslug,
      liveSlugs: getLiveSlugs(tEmakisData),
      hasTimeline: Boolean(matchedTimelineEra),
    },
  };
};