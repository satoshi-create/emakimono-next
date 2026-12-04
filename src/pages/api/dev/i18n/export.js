import { assertDevOnly, parseLocaleParam } from "@/libs/dev/assertDevOnly";
import { buildI18nExportPackage, parseTargetSet } from "@/libs/dev/i18nBatch";

export default async function handler(req, res) {
  if (!assertDevOnly(res)) return;

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const locale = parseLocaleParam(req.query.locale);
  if (!locale) {
    return res.status(400).json({ error: "Invalid or missing locale" });
  }

  const modeRaw = req.query.mode;
  const mode = modeRaw === "all" ? "all" : "missing";

  const targets = parseTargetSet(req.query.targets);

  try {
    const pkg = await buildI18nExportPackage({ locale, targets, mode });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="i18n-export-${locale}-${mode}.json"`
    );
    return res.status(200).json(pkg);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export failed";
    return res.status(500).json({ error: message });
  }
}