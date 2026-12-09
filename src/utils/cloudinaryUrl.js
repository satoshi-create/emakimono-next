/**
 * @deprecated `@/utils/cloudflareImageUrl` へ移行済み。互換 re-export。
 */
export {
  R2_UPLOAD_BASE,
  DISPLAY_WIDTH_MOBILE,
  DISPLAY_WIDTH_DESKTOP,
  buildCloudflareImageUrl as buildCloudinaryUrl,
  cloudflareThumbLoader as cloudinaryThumbLoader,
  createCloudflareHeroLoader as createCloudinaryHeroLoader,
  toCloudflareUploadRedirect as toCloudinaryUploadRedirect,
  isCdnImageConfig,
  isCloudflareDeliveredUrl,
  isCloudflareImageTransformEnabled,
  bucketDisplayWidth,
} from "./cloudflareImageUrl";
