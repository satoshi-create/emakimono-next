import { NextRequest, NextResponse } from "next/server";
import { toCloudinaryUploadRedirect } from "@/utils/cloudinaryUrl";

const VALID_LOCALES = new Set(["ja", "en", "zh-Hans", "fr", "es", "ko"]);
const DEFAULT_LOCALE = "en";

function resolveLocaleFromCookie(request: NextRequest): string | null {
  const value = request.cookies.get("NEXT_LOCALE");
  return value && VALID_LOCALES.has(value) ? value : null;
}

function resolveLocaleFromAcceptLanguage(acceptLanguage: string): string {
  const preferred =
    acceptLanguage.split(",")[0]?.split(";")[0]?.trim().toLowerCase() || "";
  if (preferred.startsWith("ja")) return "ja";
  if (preferred.startsWith("zh")) return "zh-Hans";
  if (preferred.startsWith("ko")) return "ko";
  if (preferred.startsWith("fr")) return "fr";
  return DEFAULT_LOCALE;
}

/** LanguageSwitcher と同様: defaultLocale (en) は URL プレフィックスなし */
function pathnameForLocale(locale: string): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}

export function middleware(request: NextRequest) {
  const { pathname, locale } = request.nextUrl;

  const cloudinaryUrl = toCloudinaryUploadRedirect(pathname);
  if (cloudinaryUrl) {
    return NextResponse.redirect(cloudinaryUrl, 308);
  }

  // ルートURLかつロケール未指定（= default のときだけ実行）
  if (pathname === "/" && locale === "default") {
    const cookieLocale = resolveLocaleFromCookie(request);
    const acceptLang = request.headers.get("accept-language") || "";
    const detectedLocale =
      cookieLocale ?? resolveLocaleFromAcceptLanguage(acceptLang);
    const targetPath = pathnameForLocale(detectedLocale);
    if (targetPath === pathname) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/kusouzu/:path*", "/en/kusouzu/:path*", "/ja/kusouzu/:path*"],
};

