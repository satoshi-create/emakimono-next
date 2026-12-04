import fs from "fs";
import path from "path";

import { assertDevOnly, LOCALE_PARAM_RE, parseLocaleParam } from "@/libs/dev/assertDevOnly";
import { atomicWriteJsonFile } from "@/libs/dev/i18nBatch";

const PROJECT_ROOT = process.cwd();
const NEXT_I18N_CONFIG = path.join(PROJECT_ROOT, "next-i18next.config.js");
const EMAKI_FAQ = path.join(PROJECT_ROOT, "src", "data", "faq", "emakiFaq.js");
const I18N_KEYS_PY = path.join(PROJECT_ROOT, "scripts", "scroll_checks", "i18n_keys.py");

/** @param {string} locale */
export function localeToLanguageSwitcherKey(locale) {
  if (locale === "zh-Hans") return "zhHans";
  return locale.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

/** @param {string} locale */
function localeLiteralInJs(locale) {
  return locale.includes("-") ? `"${locale}"` : locale;
}

/** @param {string} filePath @param {string} content */
function atomicWriteTextFile(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`
  );
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, filePath);
}

/**
 * @param {string} text
 * @param {string} constName
 * @param {string} locale
 */
function hasLocaleBlockInConst(text, constName, locale) {
  const marker = `const ${constName} = {`;
  const objStart = text.indexOf(marker);
  if (objStart < 0) return false;
  const keyRe = new RegExp(
    `(^|\\n)\\s*(?:"${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"|${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\s*:\\s*`,
    "m"
  );
  const slice = text.slice(objStart);
  return keyRe.test(slice);
}

/**
 * @param {string} text
 * @param {string} constName
 * @param {string} locale
 * @returns {string | null}
 */
function extractLocaleBlock(text, constName, locale) {
  const marker = `const ${constName} = {`;
  const objStart = text.indexOf(marker);
  if (objStart < 0) return null;
  const body = text.slice(objStart + marker.length);
  const keyRe = new RegExp(
    `(^|\\n)(\\s*)(?:"${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"|${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\s*:\\s*`,
    "m"
  );
  const m = keyRe.exec(body);
  if (!m) return null;
  const valueStart = m.index + m[0].length;
  const open = body[valueStart];
  if (open !== "{" && open !== "[") return null;
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let i = valueStart;
  for (; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) {
        return body.slice(valueStart, i + 1);
      }
    }
  }
  return null;
}

/**
 * @param {string} text
 * @param {string} constName
 * @param {string} newLocale
 * @param {string} enBlock
 */
function insertLocaleBlockBeforeObjectEnd(text, constName, newLocale, enBlock) {
  const marker = `const ${constName} = {`;
  const objStart = text.indexOf(marker);
  if (objStart < 0) throw new Error(`Missing ${constName} in emakiFaq.js`);
  let depth = 0;
  let objEnd = -1;
  for (let i = objStart + marker.length - 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        objEnd = i;
        break;
      }
    }
  }
  if (objEnd < 0) throw new Error(`Could not close ${constName}`);
  const indent = "  ";
  const key = localeLiteralInJs(newLocale);
  const insertion = `\n${indent}${key}: ${enBlock},\n`;
  return `${text.slice(0, objEnd)}${insertion}${text.slice(objEnd)}`;
}

/**
 * @param {string} content
 * @param {string} locale
 */
function appendToLocalesArray(content, locale) {
  const re = /const LOCALES = \[([\s\S]*?)\]/;
  const m = content.match(re);
  if (!m) throw new Error("LOCALES array not found");
  const lit = JSON.stringify(locale);
  if (m[1].includes(lit)) return content;
  const replaced = content.replace(re, (_full, inner) => {
    const trimmed = inner.trimEnd();
    const needsComma = trimmed.length > 0 && !trimmed.endsWith(",");
    return `const LOCALES = [${trimmed}${needsComma ? "," : ""} ${lit}]`;
  });
  return replaced;
}

/**
 * @param {string} content
 * @param {string} locale
 */
function appendToNextI18nLocales(content, locale) {
  const re = /locales:\s*\[([\s\S]*?)\]/;
  const m = content.match(re);
  if (!m) throw new Error("i18n.locales not found in next-i18next.config.js");
  const lit = `"${locale}"`;
  if (new RegExp(`["']${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`).test(m[1])) {
    return content;
  }
  return content.replace(re, (_full, inner) => {
    const trimmed = inner.trimEnd();
    const needsComma = trimmed.length > 0 && !trimmed.endsWith(",");
    return `locales: [${trimmed}${needsComma ? "," : ""} ${lit}]`;
  });
}

/**
 * @param {string} locale
 */
function localeSuffixForPython(locale) {
  if (locale === "zh-Hans") return "_zh";
  if (locale === "zh-Hant") return "_zh-Hant";
  return `_${locale}`;
}

/**
 * @param {string} content
 * @param {string} locale
 */
function patchI18nKeysPy(content, locale) {
  let out = content;
  const suffix = localeSuffixForPython(locale);
  const mapKey = locale.includes("-") ? `"${locale}"` : locale;
  if (!out.includes(`${mapKey}: "${suffix}"`) && !out.includes(`${mapKey}: '${suffix}'`)) {
    const mapRe = /(LOCALE_TO_SUFFIX:\s*dict\[str,\s*str\]\s*=\s*\{)([\s\S]*?)(\n\})/;
    out = out.replace(mapRe, (_f, head, body, tail) => {
      if (body.includes(`${mapKey}:`)) return _f;
      const trimmed = body.trimEnd();
      const needsComma = trimmed.length > 0 && !trimmed.endsWith(",");
      return `${head}${body}${needsComma ? "," : ""}\n    ${mapKey}: "${suffix}",${tail}`;
    });
  }
  {
    const extraRe = /(EXTRA_LOCALE_SUFFIXES:\s*tuple\[str,\s*\.\.\.\]\s*=\s*\()([\s\S]*?)(\))/;
    out = out.replace(extraRe, (_f, head, body, tail) => {
      if (body.includes(`"${suffix}"`)) return _f;
      const trimmed = body.trimEnd();
      const needsComma = trimmed.length > 0 && !trimmed.endsWith(",");
      return `${head}${body}${needsComma ? "," : ""} "${suffix}"${tail}`;
    });
  }
  return out;
}

/**
 * @param {string} locale
 */
function hubFieldCap(locale) {
  return locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
}

export default async function handler(req, res) {
  if (!assertDevOnly(res)) return;

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body ?? {};
  const locale = parseLocaleParam(body.locale);
  const label = typeof body.label === "string" ? body.label.trim() : "";
  const shortCode = typeof body.shortCode === "string" ? body.shortCode.trim() : "";

  if (!locale) {
    return res.status(400).json({ error: "Invalid locale (expected e.g. ko, es, zh-Hans)" });
  }
  if (!LOCALE_PARAM_RE.test(locale)) {
    return res.status(400).json({ error: "Invalid locale format" });
  }
  if (!label || !shortCode) {
    return res.status(400).json({ error: "label and shortCode are required" });
  }

  const nextConfigText = fs.readFileSync(NEXT_I18N_CONFIG, "utf8");
  const localesMatch = nextConfigText.match(/locales:\s*\[([\s\S]*?)\]/);
  if (
    localesMatch &&
    new RegExp(`["']${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`).test(
      localesMatch[1]
    )
  ) {
    return res.status(409).json({ error: `Locale already registered: ${locale}` });
  }

  const updatedFiles = [];
  const skipped = [];

  try {
    let nextConfig = fs.readFileSync(NEXT_I18N_CONFIG, "utf8");
    const beforeNext = nextConfig;
    nextConfig = appendToNextI18nLocales(nextConfig, locale);
    if (nextConfig !== beforeNext) {
      atomicWriteTextFile(NEXT_I18N_CONFIG, nextConfig);
      updatedFiles.push("next-i18next.config.js");
    } else {
      skipped.push("next-i18next.config.js (locale already listed)");
    }

    const enCommonPath = path.join(PROJECT_ROOT, "public", "locales", "en", "common.json");
    const newCommonPath = path.join(PROJECT_ROOT, "public", "locales", locale, "common.json");
    if (!fs.existsSync(newCommonPath)) {
      const enCommon = JSON.parse(fs.readFileSync(enCommonPath, "utf8"));
      const ns = localeToLanguageSwitcherKey(locale);
      if (!enCommon.languageSwitcher) enCommon.languageSwitcher = {};
      enCommon.languageSwitcher[ns] = { short: shortCode, ariaLabel: label };
      atomicWriteJsonFile(newCommonPath, enCommon);
      updatedFiles.push(`public/locales/${locale}/common.json`);
    } else {
      skipped.push(`public/locales/${locale}/common.json (already exists)`);
    }

    let faqContent = fs.readFileSync(EMAKI_FAQ, "utf8");
    const faqBefore = faqContent;
    faqContent = appendToLocalesArray(faqContent, locale);

    for (const constName of ["meta", "guideSections", "faqItems"]) {
      if (hasLocaleBlockInConst(faqContent, constName, locale)) {
        skipped.push(`emakiFaq.js ${constName}.${locale} (exists)`);
        continue;
      }
      const enBlock = extractLocaleBlock(faqContent, constName, "en");
      if (!enBlock) {
        throw new Error(`Could not extract en block for ${constName}`);
      }
      faqContent = insertLocaleBlockBeforeObjectEnd(
        faqContent,
        constName,
        locale,
        enBlock
      );
      updatedFiles.push(`src/data/faq/emakiFaq.js (${constName})`);
    }

    if (faqContent !== faqBefore) {
      atomicWriteTextFile(EMAKI_FAQ, faqContent);
      if (!updatedFiles.some((f) => f.startsWith("src/data/faq"))) {
        updatedFiles.push("src/data/faq/emakiFaq.js");
      }
    }

    let pyContent = fs.readFileSync(I18N_KEYS_PY, "utf8");
    const pyBefore = pyContent;
    pyContent = patchI18nKeysPy(pyContent, locale);
    if (pyContent !== pyBefore) {
      atomicWriteTextFile(I18N_KEYS_PY, pyContent);
      updatedFiles.push("scripts/scroll_checks/i18n_keys.py");
    } else {
      skipped.push("scripts/scroll_checks/i18n_keys.py (already patched)");
    }

    const cap = hubFieldCap(locale);
    const manualFollowUps = [
      `src/data/hubPages.ts: 各 HUB に title${cap} / description${cap} を追加`,
      "src/data/chronology/: 必要ならロケール別年表データを追加（ダッシュボードは ja フォールバック表示）",
      `public/locales/${locale}/common.json: 英語コピーから実訳へ更新`,
      `src/data/faq/emakiFaq.js: ${locale} の meta / guideSections / faqItems を英語プレースホルダから翻訳`,
    ];

    return res.status(200).json({
      ok: true,
      locale,
      label,
      shortCode,
      updatedFiles,
      skipped,
      manualFollowUps,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "add-locale failed";
    return res.status(500).json({ error: message });
  }
}