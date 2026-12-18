import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";

/**
 * OGP画像フォールバック（ローカルサムネが存在しない絵巻）。
 * Cloudflare R2 の画像 URL から 1200×630 の OGP 画像を解決する。
 * key: titleen（URLスラッグ）
 */
const OGP_IMAGE_FALLBACKS = {
  jigokusoushi_masuda_kou: buildCloudflareImageUrl(
    "emakimono/jigokusoushi_masuda_kou__jigokusoushi_masuda_kou_1_01__02.jpg",
    ["f_jpg,w_1200,h_630,c_fill"]
  ),
  "eshi-no-soshi_tohaku": buildCloudflareImageUrl(
    "emakimono/eshi-no-soshi__eshi-no-soshi_1_01__04.jpg",
    ["f_jpg,w_1200,h_630,c_fill"]
  ),
};

export { OGP_IMAGE_FALLBACKS };
