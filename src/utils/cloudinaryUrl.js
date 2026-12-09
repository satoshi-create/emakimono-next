/**
 * @deprecated `@/utils/cloudflareImageUrl` へ移行済み。互換 re-export。
 */
export {
  R2_UPLOAD_BASE,
  buildCloudflareImageUrl as buildCloudinaryUrl,
  cloudflareThumbLoader as cloudinaryThumbLoader,
  createCloudflareHeroLoader as createCloudinaryHeroLoader,
  toCloudflareUploadRedirect as toCloudinaryUploadRedirect,
  isCdnImageConfig,
  isCloudflareImageTransformEnabled,
  bucketDisplayWidth,
} from "./cloudflareImageUrl";
