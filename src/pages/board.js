import React from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { PolaroidBoardView } from "@/components/emaki/viewer/board/PolaroidBoardView";

export default function PolaroidBoardPage() {
  const router = useRouter();
  const { t } = useTranslation("common");
  const pageTitle = t("polaroidBoard.pageTitle");
  const pageDesc = t("polaroidBoard.pageDesc");

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDesc} />
        <meta name="robots" content="noindex" />
      </Head>
      <PolaroidBoardView/>
    </>
  );
}

export async function getStaticProps({ locale }) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "ja", ["common"])),
    },
  };
}