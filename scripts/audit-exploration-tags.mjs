import fs from "node:fs";
import path from "node:path";

const scrollsDir = "src/data/scroll-metadata/scrolls";
const orderPath = "src/data/scroll-metadata/scrolls/_order.json";
const knownEraPath = "src/data/knownEraen.json";

const knownEras = new Set(JSON.parse(fs.readFileSync(knownEraPath, "utf8")));
const files = fs.readdirSync(scrollsDir).filter((f) => f.endsWith(".json") && f !== "_order.json");

if (fs.existsSync(orderPath)) {
  const order = JSON.parse(fs.readFileSync(orderPath, "utf8"));
  console.log(`_order.json: ${order.length} / scrolls/*.json: ${files.length}`);
} else {
  console.log(`_order.json: (not found at ${orderPath}) / scrolls/*.json: ${files.length}`);
}

const slugNames = new Map();
const issues = [];

for (const file of files) {
  const id = file.replace(/\.json$/, "");
  const d = JSON.parse(fs.readFileSync(path.join(scrollsDir, file), "utf8"));

  if (!d.country || !d.countryen) issues.push(`[missing country] ${id}`);
  if (!d.type || !d.typeen) issues.push(`[missing type] ${id}`);
  if (!d.eraen || !knownEras.has(d.eraen)) {
    issues.push(`[unknown eraen] ${id}: ${d.eraen}`);
  }

  for (const kw of d.keyword || []) {
    if (!kw.slug) {
      issues.push(`[missing kw.slug] ${id}: ${kw.name}`);
      continue;
    }
    if (!slugNames.has(kw.slug)) slugNames.set(kw.slug, new Set());
    slugNames.get(kw.slug).add(kw.name);

    for (const key of ["name", "nameen", "name_zh", "name_fr", "name_es", "name_ko"]) {
      if (!kw[key]) issues.push(`[missing kw.${key}] ${id} (${kw.slug})`);
    }
  }
}

for (const [slug, names] of slugNames.entries()) {
  if (names.size > 1) {
    issues.push(`[duplicate slug names] ${slug}: ${[...names].join(" / ")}`);
  }
}

console.log(`\nIssues found: ${issues.length}`);
for (const line of issues) console.log(" -", line);
