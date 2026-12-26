import styles from "@/components/ui/cardCStyles";
import { isCloudflareDeliveredUrl } from "@/utils/cloudflareImageUrl";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";

const SingleCardC = ({ item, i, variant }) => {
  const { locale } = useRouter();
  const { titleen, title, thumb, edition, author } = item;
  const displayTitle = emakiDisplayTitle(item, locale) || title;
  const boxClass =
    variant === "editionlink"
      ? `${styles.box} ${styles.boxEdition}`
      : styles.box;
  return (
    <div key={i} className={boxClass}>
      <Link href={`/${titleen}`}>
        <a>
          <Image
            src={thumb}
            width={233}
            height={130}
            alt={displayTitle}
            className={styles.image}
            loading="lazy"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkmF/vAwADMQFs4YXxygAAAABJRU5ErkJggg=="
            unoptimized={isCloudflareDeliveredUrl(thumb)}
          />
        </a>
      </Link>
      <Link href={`/${titleen}`}>
        <a>
          <div className={styles.metadata}>
            <h3 className={styles.title}>
              {displayTitle}
              <div>{locale == "ja" && edition}</div>
            </h3>
          </div>
        </a>
      </Link>
    </div>
  );
};

export default SingleCardC;
