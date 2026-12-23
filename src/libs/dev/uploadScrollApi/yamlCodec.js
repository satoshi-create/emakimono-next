import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

export function yamlQuote(str) {
  const s = String(str);
  const escaped = s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n");
  return `"${escaped}"`;
}

export function yamlScalar(value) {
  if (value === null || value === undefined) {
    return '""';
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "string") {
    return yamlQuote(value);
  }
  return yamlQuote(String(value));
}

export function yamlLine(key, value, indent) {
  const pad = " ".repeat(indent);
  return `${pad}${key}: ${yamlScalar(value)}`;
}

export function serializeYamlValue(value, indent) {
  if (value === null || value === undefined) {
    return `${" ".repeat(indent)}${yamlScalar("")}`;
  }
  if (typeof value === "boolean" || typeof value === "number") {
    return `${" ".repeat(indent)}${yamlScalar(value)}`;
  }
  if (typeof value === "string") {
    return `${" ".repeat(indent)}${yamlScalar(value)}`;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return `${" ".repeat(indent)}[]`;
    }
    const isPrimitiveArray = value.every(
      (v) =>
        v === null ||
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean"
    );
    if (isPrimitiveArray) {
      const inner = value.map((v) => yamlScalar(v)).join(", ");
      return `${" ".repeat(indent)}[${inner}]`;
    }
    const lines = [];
    for (const item of value) {
      lines.push(`${" ".repeat(indent)}- ${serializeYamlObjectBody(item, indent + 2).trimStart()}`);
    }
    return lines.join("\n");
  }
  if (typeof value === "object") {
    return serializeYamlObject(value, indent);
  }
  return `${" ".repeat(indent)}${yamlScalar(String(value))}`;
}

export function serializeYamlObjectBody(obj, indent) {
  const lines = [];
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    if (
      val !== null &&
      typeof val === "object" &&
      !Array.isArray(val)
    ) {
      lines.push(`${" ".repeat(indent)}${key}:`);
      lines.push(serializeYamlObject(val, indent + 2));
    } else if (Array.isArray(val)) {
      lines.push(`${" ".repeat(indent)}${key}:`);
      lines.push(serializeYamlValue(val, indent + 2));
    } else {
      lines.push(yamlLine(key, val, indent));
    }
  }
  return lines.join("\n");
}

export function serializeYamlObject(obj, indent) {
  return serializeYamlObjectBody(obj, indent);
}

export function serializeScene(scene) {
  const lines = [];
  lines.push("  - id: " + yamlScalar(scene.id));
  if (scene.title != null) lines.push(yamlLine("title", scene.title, 4));
  if (scene.titleen != null) lines.push(yamlLine("titleen", scene.titleen, 4));
  if (scene.range != null) {
    const range = Array.isArray(scene.range) ? scene.range : [scene.range];
    const inner = range.map((n) => yamlScalar(n)).join(", ");
    lines.push(`    range: [${inner}]`);
  }
  if (scene.text != null && scene.text !== "") {
    lines.push(yamlLine("text", scene.text, 4));
  }
  return lines.join("\n");
}

export function buildScrollConfigYaml(scrollId, metadata, scenes) {
  const meta = metadata && typeof metadata === "object" ? metadata : {};
  const volumeNum = meta.volume_num != null ? meta.volume_num : 1;
  const folder = meta.folder != null ? meta.folder : "emakimono";

  const parts = [];
  parts.push(`scroll_id: ${yamlScalar(scrollId)}`);
  parts.push(`volume_num: ${yamlScalar(volumeNum)}`);
  if (meta.theme_id != null) {
    parts.push(`theme_id: ${yamlScalar(meta.theme_id)}`);
  }
  parts.push(`folder: ${yamlScalar(folder)}`);
  parts.push("");
  parts.push("metadata:");
  parts.push(serializeYamlObject(meta, 2));
  parts.push("");
  parts.push("scenes:");
  const sceneList = Array.isArray(scenes) ? scenes : [];
  if (sceneList.length === 0) {
    parts.push("  []");
  } else {
    for (const scene of sceneList) {
      parts.push(serializeScene(scene));
    }
  }
  return parts.join("\n") + "\n";
}

const RAW_YAML_SCROLL_ID_RE = /scroll_id:\s*["']?([a-zA-Z0-9_-]+)["']?/;
const RAW_YAML_TITLEEN_RE = /titleen:\s*["']?([a-zA-Z0-9_-]+)["']?/;
export function extractScrollIdFromRawYaml(rawYaml) {
  const m = rawYaml.match(RAW_YAML_SCROLL_ID_RE);
  return m ? m[1] : null;
}

export function extractTitleenFromRawYaml(rawYaml) {
  const m = rawYaml.match(RAW_YAML_TITLEEN_RE);
  return m ? m[1] : null;
}

const PY_YAML_LOAD = `
import json, sys, yaml
doc = yaml.safe_load(sys.stdin.read())
if doc is None:
    doc = {}
if not isinstance(doc, dict):
    raise SystemExit("YAML root must be a mapping")
print(json.dumps(doc, ensure_ascii=False))
`;

/** unquoted スカラー値内の ": " による PyYAML ScannerError を自動クォート補正 */
export function sanitizeYamlScalars(raw) {
  const lines = String(raw ?? "").split(/\r?\n/);
  let inBlock = false;
  let blockIndent = 0;
  return lines
    .map((line) => {
      const indentMatch = line.match(/^(\s*)/);
      const indent = indentMatch ? indentMatch[1].length : 0;
      if (inBlock) {
        if (line.trim() === "" || indent > blockIndent) return line;
        inBlock = false;
      }
      const kv = line.match(/^(\s*(?:-\s+)?[a-zA-Z0-9_-]+:\s*)(.+)$/);
      if (!kv) return line;
      const [, prefix, val] = kv;
      const trimmed = val.trim();
      if (/^[|>]/.test(trimmed)) {
        inBlock = true;
        blockIndent = indent;
        return line;
      }
      if (
        (trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
        trimmed.startsWith("[") ||
        trimmed.startsWith("{")
      ) {
        return line;
      }
      if (trimmed.includes(": ")) {
        const escaped = trimmed.replace(/\\/g, "\\\\").replace(/\"/g, "\\\"");
        return `${prefix}"${escaped}"`;
      }
      return line;
    })
    .join("\n");
}

/** PyYAML (yaml.safe_load) → JSON 一本化。表記ゆれは Python 側で吸収。 */
export function parseYamlViaPyYaml(raw) {
  const sanitized = sanitizeYamlScalars(raw);
  const out = execFileSync("/usr/bin/python3", ["-c", PY_YAML_LOAD], {
    input: sanitized,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  return JSON.parse(out);
}

function normalizeScenesFromDoc(rawScenes) {
  const scenes = [];
  if (!Array.isArray(rawScenes)) return scenes;
  for (const scene of rawScenes) {
    if (!scene || typeof scene !== "object") continue;
    if (scene.id == null || scene.id === "") continue;
    if (!Array.isArray(scene.range)) continue;
    scenes.push(scene);
  }
  return scenes;
}

function normalizePanelsFromDoc(rawPanels) {
  const panels = [];
  if (!Array.isArray(rawPanels)) return panels;
  for (const panel of rawPanels) {
    if (!panel || typeof panel !== "object") continue;
    if (panel.id == null || panel.id === "") continue;
    const sliceRange = panel.slice_range || panel.range;
    if (!Array.isArray(sliceRange)) continue;
    panels.push(panel);
  }
  return panels;
}

export function readScrollConfigForLocal(scrollId) {
  const configPath = path.join(
    process.cwd(),
    "scrolls",
    scrollId,
    "scroll_config.yaml"
  );
  if (!fs.existsSync(configPath)) {
    return { metadata: {}, scenes: [], panels: [] };
  }
  const raw = fs.readFileSync(configPath, "utf8");
  const doc = parseYamlViaPyYaml(raw);
  const metadata =
    doc.metadata && typeof doc.metadata === "object" && !Array.isArray(doc.metadata)
      ? doc.metadata
      : {};
  const originalStructure =
    doc.originalStructure &&
    typeof doc.originalStructure === "object" &&
    !Array.isArray(doc.originalStructure)
      ? doc.originalStructure
      : undefined;
  return {
    metadata,
    scenes: normalizeScenesFromDoc(doc.scenes),
    panels: normalizePanelsFromDoc(doc.panels),
    ...(originalStructure ? { originalStructure } : {}),
  };
}
