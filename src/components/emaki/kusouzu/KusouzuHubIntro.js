import Image from "next/image";
import styles from "@/styles/KusouzuHub.module.css";
import {
  buildCloudflareImageUrl,
  isCloudflareDeliveredUrl,
} from "@/utils/cloudflareImageUrl";
import { useTranslation } from "next-i18next";

const KusouzuHubIntro = ({ heroThumb, heroCloudinary }) => {
  const { t } = useTranslation("common");
  const heroSrc = heroCloudinary
    ? buildCloudflareImageUrl(heroCloudinary, [], {
        purpose: "display",
        requestWidth: 1600,
      })
    : heroThumb;

  return (
    <>
      {heroSrc && (
        <div className={styles.heroImageWrap}>
          <Image
            src={heroSrc}
            alt={t("kusouzuHub.introTitle")}
            width={heroCloudinary ? 1600 : 800}
            height={heroCloudinary ? 900 : 450}
            sizes="100vw"
            priority
            className={styles.heroImage}
            unoptimized={isCloudflareDeliveredUrl(heroSrc)}
          />
        </div>
      )}
    </>
  );
};

export default KusouzuHubIntro;
