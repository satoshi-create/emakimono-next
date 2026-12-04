import { assertDevOnly, parseLocaleParam } from "@/libs/dev/assertDevOnly";
import { applyI18nImportPackage, validateImportPackage } from "@/libs/dev/i18nBatch";

export const config = {
  api: { bodyParser: { sizeLimit: "20mb" } },
};

export default async function handler(req, res) {
  if (!assertDevOnly(res)) return;

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body ?? {};
  const validated = validateImportPackage(body);
  if (!validated.ok) {
    return res.status(400).json({ error: validated.error });
  }

  const localeBody = parseLocaleParam(validated.pkg.locale);
  if (!localeBody) {
    return res.status(400).json({ error: "Invalid locale on package" });
  }

  const queryLocale = parseLocaleParam(req.query?.locale);
  if (queryLocale && queryLocale !== localeBody) {
    return res.status(400).json({
      error: "Query locale does not match package locale",
    });
  }

  const dryRun = body.dryRun === true || req.query?.dryRun === "true";

  try {
    const result = applyI18nImportPackage({ pkg: validated.pkg, dryRun });
    return res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Import failed";
    return res.status(500).json({ error: message });
  }
}