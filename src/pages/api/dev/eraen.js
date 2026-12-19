import fs from "fs";
import path from "path";

// 許可リストの唯一の正本（Python / TS からも参照）
const ERAEN_JSON_PATH = path.join(process.cwd(), "src", "data", "knownEraen.json");
const ERAEN_CODE_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function readEraens() {
  try {
    const raw = fs.readFileSync(ERAEN_JSON_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function writeEraens(eraens) {
  const sorted = [...new Set(eraens)].sort((a, b) => a.localeCompare(b));
  fs.writeFileSync(ERAEN_JSON_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
  return sorted;
}

export default function handler(req, res) {
  if (process.env.NODE_ENV !== "development") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  if (req.method === "GET") {
    res.status(200).json({ eraens: readEraens() });
    return;
  }

  if (req.method === "POST") {
    const rawCode = typeof req.body?.code === "string" ? req.body.code : "";
    const code = rawCode.trim().toLowerCase();
    if (!code || !ERAEN_CODE_RE.test(code)) {
      res.status(400).json({
        error: "eraen は小文字のケバブケースで入力してください（例: classical-greece）",
      });
      return;
    }
    const current = readEraens();
    if (current.includes(code)) {
      res.status(200).json({ eraens: current, added: false, code });
      return;
    }
    const next = writeEraens([...current, code]);
    res.status(200).json({ eraens: next, added: true, code });
    return;
  }

  res.status(405).json({ error: "Method Not Allowed" });
}
