import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { devQuizApiMessage, pickLocale } from "@/libs/dev/devApiMessages";

const execFileAsync = promisify(execFile);

export default async function handler(req, res) {
  const locale = pickLocale(req);
  if (process.env.NODE_ENV !== "development") {
    return res
      .status(403)
      .json({ error: devQuizApiMessage(locale, "developmentOnly") });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const scriptPath = path.join(
    process.cwd(),
    "scripts",
    "analytics",
    "sync_quiz_cumulative.py"
  );

  try {
    const { stdout, stderr } = await execFileAsync("python3", [scriptPath], {
      cwd: process.cwd(),
      env: { ...process.env, PYTHONUTF8: "1" },
      timeout: 30000,
    });
    return res.status(200).json({
      ok: true,
      message: (stdout || "").trim() || "Synced GA4 cumulative stats",
      stderr: (stderr || "").trim() || null,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.stderr || err?.message || "GA4 sync failed",
    });
  }
}