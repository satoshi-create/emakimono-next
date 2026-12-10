import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import AllKusouzuChapters from "@/data/scroll-texts/kusouzu-chapters";
import {
  default as enData,
  default as jaData,
} from "@/data/scroll-metadata";
import { kusouzuStageHref } from "@/utils/buildKusouzuHubData";
import { removeNestedEmakisObj } from "@/utils/func";
import { buildI18nStaticPaths } from "@/utils/i18nStaticPaths";
import { useRouter } from "next/router";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const Kusouzu = ({ title, titleen, posts, slug }) => {
  const { locale } = useRouter();
  const pageTitle =
    locale === "en"
      ? `"${titleen}" — Kusōzu (Nine Stages of Decay) Handscrolls`
      : locale === "zh-Hans"
        ? `九相图「${title}（${titleen}）」赏析与场景一览`
        : `九相図「${title}」の解説・場面一覧｜横スクロール鑑賞`;
  const tPageDesc =
    locale === "en"
      ? `Explore "${titleen}" scenes across Japanese Kusōzu (Nine Stages of Decay) handscrolls with interactive horizontal scrolling, high-resolution zoom, and Buddhist art commentary.`
      : locale === "zh-Hans"
        ? `在线横向滚动欣赏九相图「${title}（${titleen}）」相关绘卷场景，支持高清细节缩放与佛教无常观艺术解说。`
        : `九相図の「${title}」を描いた絵巻場面を横スクロールと高精細ズームで鑑賞できます。仏教における無常観の表現や各絵巻の描写の違いを解説付きで比較・閲覧できます。`;
  return (
    <>
      <Head pagetitle={pageTitle} pageDesc={tPageDesc} />
      <Header />
      <Breadcrumbs
        name={locale === "en" ? titleen : title}
        test={
          locale === "en" ? "list of the Nine stages of decay" : "九相図一覧"
        }
        testen={"kusouzu/chapters-kusouzu"}
      />
      <CardA
        emakis={posts}
        columns={"three"}
        sectionname={"recommend"}
        pagetitle={title}
        sectiontitle={
          locale === "en"
            ? `" ${titleen} " list of the Nine stages of decay`
            : `九相図一覧より「${title}」`
        }
        sectiontitleen={
          locale === "en"
            ? `九相図一覧より「${title}」`
            : `" ${titleen} " list of the Nine stages of decay`
        }
      />
      <Footer />
    </>
  );
};

export const getStaticPaths = async () => {
  const paths = buildI18nStaticPaths(
    AllKusouzuChapters.map(({ slug }) => slug)
  );
  return {
    paths: paths,
    fallback: false,
  };
};

export const getStaticProps = async (context) => {
  const kusouzuslugname = context.params.slug;
  const { locale } = context;
  const tEmakisData = locale === "en" ? enData : jaData;

  const chapterkusouzu = AllKusouzuChapters.find(
    (item) => item.slug === kusouzuslugname
  );

  if (!chapterkusouzu) {
    return { notFound: true };
  }

  const filterdEmakisData = tEmakisData.filter((item) =>
    Boolean(kusouzuStageHref(item, chapterkusouzu.stage_en))
  );

  const removeNestedArrayObj = filterdEmakisData.map((item) => {
    const viewerHref = kusouzuStageHref(item, chapterkusouzu.stage_en);
    return { ...removeNestedEmakisObj(item), viewerHref };
  });

  return {
    props: {
      ...(await serverSideTranslations(locale, ["common"])),
      title: chapterkusouzu.title || null,
      titleen: chapterkusouzu.titleen || null,
      posts: removeNestedArrayObj,
      slug: kusouzuslugname || null,
    },
  };
};

export default Kusouzu;
