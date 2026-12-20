/**
 * デバイス判定の共通ヘルパー（SSR 安全）。
 * iPadOS は Macintosh UA + maxTouchPoints > 1 で判定する。
 */

export function isIPadOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}

export function isPhone() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPod/i.test(ua)) return true;
  return /Android/i.test(ua) && /Mobile/i.test(ua);
}

export function isTablet() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPad/i.test(ua) || isIPadOS()) return true;
  return /Android/i.test(ua) && !/Mobile/i.test(ua);
}

export function isDesktop() {
  return !isPhone() && !isTablet();
}

/** iOS スマホのみ（iPad / iPadOS を含めない） */
export function isIOSPhone() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPhone|iPod/i.test(ua);
}
