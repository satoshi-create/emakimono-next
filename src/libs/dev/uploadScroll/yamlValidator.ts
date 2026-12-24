// === 1. 定数（研究用語 NG・slot 許可・LocalStorage キー） ===
// アップロード画面と同期パイプラインで共有する検証用定数

import knownEraen from "@/data/knownEraen.json";
import { scrollIdGuardMessage } from "@/libs/dev/uploadScroll/invalidScrollIds";

const KNOWN_ERAEN_SET = new Set<string>(knownEraen as string[]);

export function extractYamlScalar(yaml: string, key: string): string {
  const re = new RegExp(`^\\s*${key}:\\s*["']?([^"'\\n#]+)["']?\\s*$`, "m");
  const m = yaml.match(re);
  if (!m) return "";
  return m[1].trim().replace(/^["']|["']$/g, "");
}

/** metadata: ブロック内のスカラーのみ（scenes 内の同名キーと区別） */
export function extractMetadataScalar(yaml: string, key: string): string {
  const re = new RegExp(
    `^metadata:[\\s\\S]*?^\\s*${key}:\\s*["']?([^"'\\n#]+)["']?\\s*$`,
    "m"
  );
  const m = yaml.match(re);
  if (!m) return "";
  return m[1].trim().replace(/^["']|["']$/g, "");
}

export const NG_RESEARCH_WORDS = [
  "AC型",
  "Cモジュール",
  "請求記号",
  "真珠庵系",
  "系譜",
  "モジュール脱落",
  "AC-lineage",
  "C-module",
  "call number",
  "Shinju-an lineage",
];

export const ALLOWED_SLOT_TYPES = new Set(["image", "ekotoba"]);

export const UPLOAD_RESULT_STORAGE_KEY = "emakimono_dev_last_upload_result";

// === 2. YAML スカラー・メタ抽出 ===
// scroll 設定 YAML から id / range 終端などを正規表現で抽出

export function formatUploadTimestamp(ts: string | number | Date | null | undefined): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("ja-JP");
  } catch {
    return String(ts);
  }
}

export function extractYamlNumericId(yaml: string): number | null {
  const m = yaml.match(/^metadata:[\s\S]*?^\s*id:\s*(\d+)/m);
  if (m) return parseInt(m[1], 10);
  const m2 = yaml.match(/^\s*id:\s*(\d+)\s*$/m);
  return m2 ? parseInt(m2[1], 10) : null;
}

export function extractMaxRangeEnd(yaml: string): number {
  let max = 0;
  const re = /range:\s*\[\s*(\d+)\s*,\s*(\d+)\s*\]/g;
  let m;
  while ((m = re.exec(yaml))) {
    const end = parseInt(m[2], 10);
    if (Number.isFinite(end) && end > max) max = end;
  }
  return max;
}

// === 3. scroll YAML 総合検証 ===
// 必須キー・研究用語・既存 scroll との id/titleen 衝突・range と画像枚数の警告

type ExistingScrollMeta = { id?: number; titleen?: string; title?: string };

export type ValidateScrollYamlResult = {
  errors: string[];
  warnings: string[];
  overwriteMode: boolean;
};

export function validateScrollYaml(
  yaml: string,
  {
    existingScrolls = [],
    imageCount = 0,
    yamlTitleen = "",
    knownEraens = [],
  }: {
    existingScrolls?: ExistingScrollMeta[];
    imageCount?: number;
    yamlTitleen?: string;
    knownEraens?: string[];
  } = {}
): ValidateScrollYamlResult {
  const errors = [];
  const warnings = [];
  const trimmed = (yaml || "").trim();
  if (!trimmed) return { errors, warnings, overwriteMode: false };

  const required: Array<[string, RegExp]> = [
    ["scroll_id", /^scroll_id:/m],
    ["volume_num", /^volume_num:/m],
    ["folder", /^folder:/m],
    ["metadata", /^metadata:/m],
    ["id", /^\s*id:/m],
    ["title", /^\s*title:/m],
    ["titleen", /^\s*titleen:/m],
    ["desc", /^\s*desc:/m],
    ["descen", /^\s*descen:/m],
    ["scenes", /^scenes:/m],
    ["range", /^\s*range:/m],
  ];
  for (const [label, pattern] of required) {
    if (!pattern.test(trimmed)) errors.push(`必須キーがありません: ${label}`);
  }

  const yamlScrollId = extractYamlScalar(trimmed, "scroll_id");
  const scrollIdErr = scrollIdGuardMessage(yamlScrollId);
  if (scrollIdErr) errors.push(scrollIdErr);

  const eraenSet =
    Array.isArray(knownEraens) && knownEraens.length > 0
      ? new Set(knownEraens)
      : KNOWN_ERAEN_SET;
  const yamlEraen = extractMetadataScalar(trimmed, "eraen");
  if (yamlEraen && !eraenSet.has(yamlEraen)) {
    errors.push(
      `metadata.eraen「${yamlEraen}」は既知の eraen に含まれていません（許可: ${[...eraenSet].sort().join(", ")}）`
    );
  }

  if (trimmed.includes("\t")) {
    warnings.push("YAML にタブ文字が含まれています（インデントはスペースのみ推奨）");
  }

  for (const word of NG_RESEARCH_WORDS) {
    if (trimmed.includes(word)) errors.push(`研究用語 NG ワード: 「${word}」`);
  }

  const slotRe = /slot_types:\s*\[([^\]]+)\]/g;
  let sm;
  while ((sm = slotRe.exec(trimmed))) {
    const tokens = sm[1]
      .split(",")
      .map((t) => t.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
    for (const token of tokens) {
      if (!ALLOWED_SLOT_TYPES.has(token)) {
        errors.push(`不正な slot_types: 「${token}」（許可: image, ekotoba）`);
      }
    }
  }

  const yamlId = extractYamlNumericId(trimmed);
  const titleen = yamlTitleen || extractYamlScalar(trimmed, "titleen");
  let overwriteMode = false;
  if (yamlId != null && existingScrolls.length > 0) {
    const conflict = existingScrolls.find(
      (s) => Number(s.id) === yamlId && String(s.titleen || "") !== String(titleen || "")
    );
    if (conflict) {
      errors.push(
        `id ${yamlId} は既存「${conflict.titleen || conflict.title || "?"}」で使用中です`
      );
    }
  }
  if (titleen) {
    const same = existingScrolls.find((s) => String(s.titleen) === String(titleen));
    if (same) overwriteMode = true;
  }

  const maxRangeEnd = extractMaxRangeEnd(trimmed);
  if (maxRangeEnd > 0 && imageCount > 0 && maxRangeEnd !== imageCount) {
    warnings.push(
      `画像枚数（${imageCount}）と scenes の range 最大終端（${maxRangeEnd}）が一致しません`
    );
  }

  const scenesHead = trimmed.match(/^scenes:\s*([\s\S]*)/m);
  if (scenesHead) {
    const scenesOnly = scenesHead[1].split(/\n(?=^[a-z][\w]*:)/)[0];
    const sceneIdRe = /^\s*(?:-\s*)?id:\s*["']?([^"'\s#]+)["']?/gm;
    let sceneIdMatch;
    while ((sceneIdMatch = sceneIdRe.exec(scenesOnly))) {
      const sceneId = sceneIdMatch[1].trim();
      if (!/^\d+$/.test(sceneId)) {
        errors.push(`scenes の id は整数のみ（sync_scroll 互換）: 「${sceneId}」`);
      }
    }
  }

  return { errors, warnings, overwriteMode };
}

// === 4. 画像枚数と scenes 雛形の自動同期 ===

function buildDefaultSceneBlock(i: number): string {
  return [
    `  - id: ${i}`,
    `    chapter_number: ${i}`,
    `    chapter_label: 第${i}段`,
    `    chapter_label_en: Scene ${i}`,
    `    chapter_label_zh: 第${i}段`,
    `    chapter_label_fr: Scène ${i}`,
    `    chapter_label_es: Escena ${i}`,
    `    chapter_label_ko: 제${i}단`,
    `    title: 第${i}段：場面タイトル`,
    `    titleen: "Scene ${i}: Scene Title"`,
    `    title_zh: 第${i}段：场景标题`,
    `    title_fr: "Scène ${i} : Titre de la scène"`,
    `    title_es: "Escena ${i}: Título de la escena"`,
    `    title_ko: "제${i}단: 장면 제목"`,
    `    range: [${i}, ${i}]`,
    `    text:`,
    `      desc: |`,
    `        第${i}段の解説文（日本語）。`,
    `      descen: |`,
    `        Description of Scene ${i} in English.`,
    `      desc_zh: |`,
    `        第${i}段场景说明（简体中文）。`,
    `      desc_fr: |`,
    `        Description de la scène ${i} en français.`,
    `      desc_es: |`,
    `        Descripción de la escena ${i} en español.`,
    `      desc_ko: |`,
    `        제${i}단 장면 해설 (한국어).`,
  ].join("\n");
}

function updateMetadataReadingDirection(rawYaml: string, isRtl: boolean): string {
  const dir = isRtl ? "rtl" : "ltr";
  const lines = rawYaml.split(/\r?\n/);
  let inMetadata = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^metadata:\s*(?:#.*)?$/.test(line)) {
      inMetadata = true;
      continue;
    }
    if (!inMetadata) continue;
    if (/^[A-Za-z_][\w-]*\s*:/.test(line)) {
      inMetadata = false;
      continue;
    }
    const m = line.match(/^([ \t]+reading_direction[ \t]*:).*$/);
    if (m) {
      lines[i] = `${m[1]} ${dir}`;
    }
  }
  return lines.join("\n");
}

function extractSceneEntries(lines: string[]): Map<number, string> {
  const result = new Map<number, string>();
  let itemIndent: number | null = null;
  let current: string[] = [];

  const flush = () => {
    if (!current.length) return;
    const block = current.join("\n").replace(/\s+$/, "");
    const idMatch = block.match(
      /^[ \t]*(?:-[ \t]+)?(?:id|scene_id)[ \t]*:[ \t]*["']?(\d+)["']?/m
    );
    if (idMatch) result.set(parseInt(idMatch[1], 10), block);
    current = [];
  };

  for (const line of lines) {
    const itemMatch = line.match(/^([ \t]*)-\s+/);
    if (itemMatch) {
      const indent = itemMatch[1].length;
      if (itemIndent == null) itemIndent = indent;
      if (indent === itemIndent) {
        flush();
        current.push(line);
        continue;
      }
    }
    if (current.length > 0) current.push(line);
  }
  flush();
  return result;
}

function rewriteSceneRange(block: string, id: number): string {
  const blockRangeRe =
    /^([ \t]*)range[ \t]*:[ \t]*\r?\n(?:[ \t]*-[ \t]*\d+[ \t]*(?:\r?\n|$))+/m;
  if (blockRangeRe.test(block)) {
    return block
      .replace(blockRangeRe, `$1range: [${id}, ${id}]\n`)
      .replace(/\s+$/, "");
  }
  const inlineRangeRe = /^([ \t]*)range[ \t]*:.*$/m;
  if (inlineRangeRe.test(block)) {
    return block.replace(inlineRangeRe, `$1range: [${id}, ${id}]`);
  }
  const idLineRe = /^([ \t]*(?:-[ \t]+)?id[ \t]*:[^\n]*)$/m;
  if (idLineRe.test(block)) {
    return block.replace(idLineRe, `$1\n    range: [${id}, ${id}]`);
  }
  return block;
}

export function syncYamlScenesWithImageCount(
  rawYaml: string,
  imageCount: number,
  isRtl: boolean
): string {
  if (!rawYaml || imageCount <= 0) return rawYaml;

  const updated = updateMetadataReadingDirection(rawYaml, isRtl);
  const hadTrailingNewline = /\r?\n$/.test(updated);
  const lines = updated.split(/\r?\n/);
  if (hadTrailingNewline && lines[lines.length - 1] === "") lines.pop();

  let scenesStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^scenes:\s*(?:#.*)?$/.test(lines[i])) {
      scenesStart = i;
      break;
    }
  }

  let scenesEnd = lines.length;
  if (scenesStart >= 0) {
    for (let i = scenesStart + 1; i < lines.length; i++) {
      if (/^[A-Za-z_][\w-]*\s*:/.test(lines[i])) {
        scenesEnd = i;
        break;
      }
    }
  }

  const existing =
    scenesStart >= 0
      ? extractSceneEntries(lines.slice(scenesStart + 1, scenesEnd))
      : new Map<number, string>();

  const sceneLines: string[] = ["scenes:"];
  for (let i = 1; i <= imageCount; i++) {
    const kept = existing.get(i);
    const block = kept ? rewriteSceneRange(kept, i) : buildDefaultSceneBlock(i);
    sceneLines.push(...block.split("\n"));
  }

  const nextLines =
    scenesStart >= 0
      ? [...lines.slice(0, scenesStart), ...sceneLines, ...lines.slice(scenesEnd)]
      : [...lines, ...sceneLines];

  const out = nextLines.join("\n");
  return hadTrailingNewline ? `${out}\n` : out;
}