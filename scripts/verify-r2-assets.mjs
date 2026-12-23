#!/usr/bin/env node
/**
 * scroll-metadata の画像 src を R2 公開 URL に対して HEAD 検証する。
 * Usage: node scripts/verify-r2-assets.mjs [--limit N]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const R2_UPLOAD_BASE = "https://assets.emakimono.com";
const SCROLLS_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/data/scroll-metadata/scrolls",
);
const CONCURRENCY = 8;

function normalizeR2Key(key) {
  let r2Key = String(key || "")
    .replace(/^\//, "")
    .replace(/^v\d+\//, "")
    .replace(/\.(jpg|jpeg|png)$/i, ".webp");
  if (!r2Key.startsWith("emakimono/")) {
    r2Key = `emakimono/${r2Key}`;
  }
  return r2Key;
}

function shouldSkipSrc(src) {
  if (typeof src !== "string" || !src.trim()) return true;
  if (
    src.startsWith("/dev-scroll-images/") ||
    src.replace(/^\//, "").startsWith("dev-scroll-images/")
  ) {
    return true;
  }
  if (/^https?:\/\//i.test(src)) {
    if (src.includes("assets.emakimono.com")) return false;
    return true;
  }
  return false;
}

function srcToR2Key(src) {
  if (/^https?:\/\//i.test(src) && src.includes("assets.emakimono.com")) {
    const u = new URL(src);
    return normalizeR2Key(u.pathname);
  }
  return normalizeR2Key(src);
}

function collectSrcFromObject(node, fileName, out) {
  if (node == null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectSrcFromObject(item, fileName, out);
    return;
  }
  if (typeof node.src === "string" && !shouldSkipSrc(node.src)) {
    out.push({
      file: fileName,
      src: node.src,
      key: srcToR2Key(node.src),
    });
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") {
      collectSrcFromObject(value, fileName, out);
    }
  }
}

function parseArgs(argv) {
  let limit = Infinity;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--limit" && argv[i + 1]) {
      limit = Number(argv[++i]);
      if (!Number.isFinite(limit) || limit < 1) {
        console.error("--limit must be a positive number");
        process.exit(2);
      }
    }
  }
  return { limit };
}

async function headStatus(url) {
  const res = await fetch(url, { method: "HEAD", redirect: "follow" });
  return res.status;
}

async function runPool(items, worker, concurrency) {
  const results = [];
  let index = 0;
  async function runOne() {
    while (index < items.length) {
      const i = index++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, runOne),
  );
  return results;
}

async function main() {
  const { limit } = parseArgs(process.argv);
  const files = fs
    .readdirSync(SCROLLS_DIR)
    .filter((f) => f.endsWith(".json") && f !== "_order.json")
    .sort();

  const entries = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(SCROLLS_DIR, file), "utf8");
    const data = JSON.parse(raw);
    collectSrcFromObject(data, file, entries);
  }

  const uniqueByKey = new Map();
  for (const e of entries) {
    if (!uniqueByKey.has(e.key)) uniqueByKey.set(e.key, e);
  }
  let keys = [...uniqueByKey.keys()];
  const totalKeys = keys.length;
  if (Number.isFinite(limit)) keys = keys.slice(0, limit);

  console.log(
    `Checking ${keys.length} R2 key(s) (${totalKeys} unique total, concurrency=${CONCURRENCY})…`,
  );

  const failures = await runPool(keys, async (key) => {
    const url = `${R2_UPLOAD_BASE}/${key}`;
    const meta = uniqueByKey.get(key);
    try {
      const status = await headStatus(url);
      if (status >= 200 && status < 300) return null;
      return {
        key,
        file: meta.file,
        src: meta.src,
        status,
      };
    } catch (err) {
      return {
        key,
        file: meta.file,
        src: meta.src,
        status: `error: ${err?.message || err}`,
      };
    }
  }, CONCURRENCY);

  const bad = failures.filter(Boolean);
  if (bad.length === 0) {
    console.log("All checked assets returned 2xx.");
    process.exit(0);
  }

  console.error(`\n${bad.length} problem(s):\n`);
  for (const row of bad) {
    console.error(
      `  [${row.status}] ${row.key}\n    file: ${row.file}\n    src:  ${row.src}\n`,
    );
  }
  process.exit(1);
}

main();