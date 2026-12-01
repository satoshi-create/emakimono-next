import fs from "fs";
import path from "path";
import { getQuizByIdForDev } from "@/data/quiz";
import { QUIZ_TYPESCRIPT_SOURCE_FILE } from "@/data/quiz/quizSourceRegistry";
import { getTypescriptQuizFilePath } from "@/libs/quiz/quizTsTargetPatch";

const QUIZ_DATA_DIR = path.join(process.cwd(), "src/data/quiz");
const QUIZ_DIR = path.join(process.cwd(), "src/data/quiz");
const REGISTRY_PATH = path.join(QUIZ_DIR, "quizSourceRegistry.ts");
const INDEX_PATH = path.join(QUIZ_DIR, "index.ts");
const RESOLVE_PATH = path.join(process.cwd(), "src/libs/quiz/resolveQuizId.js");

function tsString(value) {
  return JSON.stringify(String(value ?? ""));
}

function stripQuizSuffix(raw) {
  return String(raw ?? "")
    .trim()
    .replace(/-quiz$/i, "");
}

function slugToCamelBase(slug) {
  const parts = stripQuizSuffix(slug).split(/[-_]+/).filter(Boolean);
  if (!parts.length) return "custom";
  return parts
    .map((part, index) => {
      const lower = part.toLowerCase();
      if (index === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join("");
}

export function deriveQuizCodegenNames({ id, titleen }) {
  const base = titleen?.trim() || stripQuizSuffix(id);
  const camelBase = slugToCamelBase(base);
  const fileName = `${camelBase}Quiz.ts`;
  const constName = `${stripQuizSuffix(base).replace(/-/g, "_").toUpperCase()}_QUIZ`;
  const moduleBase = fileName.replace(/\.ts$/, "");
  return { fileName, constName, moduleBase, camelBase };
}

function defaultRanks(questionCount) {
  const n = Math.max(1, Number(questionCount) || 1);
  const observerMin = Math.max(1, Math.ceil(n / 2));
  const observerMax = Math.max(observerMin, n - 1);
  const beginnerMax = Math.max(0, observerMin - 1);
  return [
    {
      id: "master",
      minCorrect: n,
      maxCorrect: n,
      labelJa: "マスター",
      labelEn: "Master",
    },
    {
      id: "observer",
      minCorrect: observerMin,
      maxCorrect: observerMax,
      labelJa: "観察者",
      labelEn: "Observer",
    },
    {
      id: "beginner",
      minCorrect: 0,
      maxCorrect: beginnerMax,
      labelJa: "見習い行者",
      labelEn: "Novice Practitioner",
    },
  ];
}

function defaultResultLinks(titleen) {
  const key = String(titleen ?? "").trim();
  return [
    {
      type: "scroll",
      titleen: key,
      labelJa: "もう一度絵巻を見る",
      labelEn: "View Scroll Again",
    },
    {
      type: "path",
      path: "/catalog",
      labelJa: "絵巻一覧に戻る",
      labelEn: "Back to List",
    },
  ];
}

function mergeQuizPayloadWithExisting(payload, existing) {
  if (!existing) {
    return {
      ...payload,
      version: payload.version ?? 1,
      ranks: payload.ranks ?? defaultRanks(payload.questions?.length),
      resultLinks: payload.resultLinks ?? defaultResultLinks(payload.titleen),
    };
  }

  const byId = new Map();
  for (const q of existing.questions ?? []) {
    byId.set(q.id, q);
  }

  const questions = (payload.questions ?? []).map((q) => {
    const prev = byId.get(q.id);
    return {
      ...q,
      target: q.target ?? prev?.target,
      jump: q.jump ?? prev?.jump,
      jumpLabelJa: q.jumpLabelJa ?? prev?.jumpLabelJa,
      jumpLabelEn: q.jumpLabelEn ?? prev?.jumpLabelEn,
    };
  });

  let ranks = payload.ranks ?? existing.ranks;
  const count = questions.length;
  if (!ranks?.length) {
    ranks = defaultRanks(count);
  } else if (ranks[0]?.id === "master" && ranks[0].maxCorrect !== count) {
    ranks = ranks.map((rank) =>
      rank.id === "master"
        ? { ...rank, minCorrect: count, maxCorrect: count }
        : rank,
    );
  }

  return {
    ...existing,
    ...payload,
    version: existing.version ?? payload.version ?? 1,
    ranks,
    questions,
    resultLinks: existing.resultLinks ?? payload.resultLinks ?? defaultResultLinks(payload.titleen),
  };
}

function emitChoices(choices, indent) {
  const lines = [`${indent}choices: [`];
  for (const choice of choices ?? []) {
    lines.push(`${indent}  {`);
    lines.push(`${indent}    id: ${tsString(choice.id)},`);
    lines.push(`${indent}    labelJa: ${tsString(choice.labelJa ?? "")},`);
    lines.push(`${indent}    labelEn: ${tsString(choice.labelEn ?? "")},`);
    lines.push(`${indent}  },`);
  }
  lines.push(`${indent}],`);
  return lines;
}

function emitTarget(target, indent) {
  if (!target || typeof target !== "object") return [];
  const { x, y, w, h, scale } = target;
  const scalePart =
    scale != null && !Number.isNaN(Number(scale)) ? `, scale: ${Number(scale)}` : "";
  return [
    `${indent}target: { x: ${x}, y: ${y}, w: ${w}, h: ${h}${scalePart} },`,
  ];
}

function emitJump(jump, jumpLabelJa, jumpLabelEn, indent) {
  const lines = [];
  if (jump && typeof jump === "object") {
    const entries = Object.entries(jump);
    if (entries.length) {
      lines.push(`${indent}jump: {`);
      for (const [key, value] of entries) {
        const rendered =
          typeof value === "number" ? value : tsString(value);
        lines.push(`${indent}  ${key}: ${rendered},`);
      }
      lines.push(`${indent}},`);
    }
  }
  if (jumpLabelJa) lines.push(`${indent}jumpLabelJa: ${tsString(jumpLabelJa)},`);
  if (jumpLabelEn) lines.push(`${indent}jumpLabelEn: ${tsString(jumpLabelEn)},`);
  return lines;
}

function emitQuestion(question) {
  const indent = "      ";
  const lines = [`${indent}{`];
  lines.push(`${indent}  id: ${tsString(question.id)},`);
  lines.push(`${indent}  order: ${Number(question.order) || 1},`);
  if (question.promptJa) lines.push(`${indent}  promptJa: ${tsString(question.promptJa)},`);
  if (question.promptEn) lines.push(`${indent}  promptEn: ${tsString(question.promptEn)},`);
  lines.push(...emitChoices(question.choices, `${indent}  `));
  if (typeof question.correctIndex === "number") {
    lines.push(`${indent}  correctIndex: ${question.correctIndex},`);
  }
  if (question.explanationJa) {
    lines.push(`${indent}  explanationJa: ${tsString(question.explanationJa)},`);
  }
  if (question.explanationEn) {
    lines.push(`${indent}  explanationEn: ${tsString(question.explanationEn)},`);
  }
  lines.push(...emitTarget(question.target, `${indent}  `));
  lines.push(
    ...emitJump(question.jump, question.jumpLabelJa, question.jumpLabelEn, `${indent}  `),
  );
  lines.push(`${indent}},`);
  return lines;
}

function emitRanks(ranks) {
  const lines = ["  ranks: ["];
  for (const rank of ranks ?? []) {
    lines.push("    {");
    lines.push(`      id: ${tsString(rank.id)},`);
    lines.push(`      minCorrect: ${rank.minCorrect},`);
    lines.push(`      maxCorrect: ${rank.maxCorrect},`);
    lines.push(`      labelJa: ${tsString(rank.labelJa)},`);
    lines.push(`      labelEn: ${tsString(rank.labelEn)},`);
    lines.push("    },");
  }
  lines.push("  ],");
  return lines;
}

function emitResultLinks(links) {
  const lines = ["  resultLinks: ["];
  for (const link of links ?? []) {
    lines.push("    {");
    for (const [key, value] of Object.entries(link)) {
      lines.push(`      ${key}: ${typeof value === "number" ? value : tsString(value)},`);
    }
    lines.push("    },");
  }
  lines.push("  ],");
  return lines;
}

export function renderQuizDefinitionSource(constName, quiz) {
  const lines = [
    'import type { QuizDefinition } from "@/types/quiz";',
    "",
    `export const ${constName}: QuizDefinition = {`,
    `  id: ${tsString(quiz.id)},`,
    `  titleen: ${tsString(quiz.titleen)},`,
  ];
  if (quiz.titleJa) lines.push(`  titleJa: ${tsString(quiz.titleJa)},`);
  if (quiz.titleEn) lines.push(`  titleEn: ${tsString(quiz.titleEn)},`);
  if (quiz.status) lines.push(`  status: ${tsString(quiz.status)},`);
  if (quiz.status === "scheduled" && quiz.publishAt) {
    lines.push(`  publishAt: ${tsString(quiz.publishAt)},`);
  }
  lines.push(`  version: ${quiz.version ?? 1},`);
  if (quiz.ranks?.length) lines.push(...emitRanks(quiz.ranks));
  lines.push("  questions: [");
  for (const question of quiz.questions ?? []) {
    lines.push(...emitQuestion(question));
  }
  lines.push("  ],");
  if (quiz.resultLinks?.length) lines.push(...emitResultLinks(quiz.resultLinks));
  lines.push("};");
  lines.push("");
  return lines.join("\n");
}

function extractConstName(source) {
  const match = /export const (\w+): QuizDefinition = \{/.exec(source);
  return match ? match[1] : null;
}

function patchQuizSourceFile(quizId, quiz) {
  const fileName = QUIZ_TYPESCRIPT_SOURCE_FILE[quizId];
  if (!fileName) return { ok: false, error: "typescript_source_not_found" };

  const filePath = path.join(QUIZ_DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: "typescript_file_missing" };
  }

  const source = fs.readFileSync(filePath, "utf8");
  const constName = extractConstName(source);
  if (!constName) return { ok: false, error: "quiz_const_not_found" };

  const exportStart = source.indexOf(`export const ${constName}: QuizDefinition = {`);
  if (exportStart < 0) return { ok: false, error: "quiz_const_not_found" };

  const next = renderQuizDefinitionSource(constName, quiz);
  fs.writeFileSync(filePath, next, "utf8");
  return { ok: true, id: quizId, path: filePath, constName };
}

export function applyQuizDefinitionUpdatesToTypescript(quizId, payload) {
  const existing = getQuizByIdForDev(quizId);
  const merged = mergeQuizPayloadWithExisting(payload, existing);
  if (!merged.questions?.length) {
    return { ok: false, error: "empty_questions" };
  }
  return patchQuizSourceFile(quizId, merged);
}

function appendRegistryEntry(quizId, fileName) {
  let source = fs.readFileSync(REGISTRY_PATH, "utf8");
  const key = `${JSON.stringify(quizId)}: ${JSON.stringify(fileName)}`;
  if (source.includes(key)) return { ok: true, changed: false };
  const replaced = source.replace(
    /(\n\};\n\nexport function isTypescriptQuizId)/,
    `\n  ${key},$1`,
  );
  if (replaced === source) return { ok: false, error: "registry_patch_failed" };
  fs.writeFileSync(REGISTRY_PATH, replaced, "utf8");
  return { ok: true, changed: true };
}

function patchIndexTs(constName, moduleBase, quizId, titleen) {
  let source = fs.readFileSync(INDEX_PATH, "utf8");
  let changed = false;

  const importLine = `import { ${constName} } from "./${moduleBase}";`;
  if (!source.includes(importLine)) {
    source = source.replace(
      /(\nexport \{ getQuizRank \})/,
      `\n${importLine}$1`,
    );
    changed = true;
  }

  const baseListLine = `  ${constName},`;
  if (!source.includes(baseListLine)) {
    const listReplaced = source.replace(
      /(];)(\n\nfunction buildMergedQuizzes\(includeUnpublished: boolean\))/,
      `  ${constName},\n$1$2`,
    );
    if (listReplaced !== source) {
      source = listReplaced;
      changed = true;
    }
  }

  const byIdLine = `  ${JSON.stringify(quizId)}: ${constName},`;
  if (!source.includes(byIdLine)) {
    const byIdReplaced = source.replace(
      /(};)(\n\nexport const QUIZ_BY_TITLEEN: Record<string, QuizDefinition>)/,
      `${byIdLine}\n$1$2`,
    );
    if (byIdReplaced !== source) {
      source = byIdReplaced;
      changed = true;
    }
  }

  const byTitleLine = `  ${JSON.stringify(titleen)}: ${constName},`;
  if (!source.includes(byTitleLine)) {
    const byTitleReplaced = source.replace(
      /(};)(\n\nfunction findProductionQuizByTitleen)/,
      `${byTitleLine}\n$1$2`,
    );
    if (byTitleReplaced !== source) {
      source = byTitleReplaced;
      changed = true;
    }
  }

  if (changed) fs.writeFileSync(INDEX_PATH, source, "utf8");
  return { ok: true, changed };
}

function patchResolveQuizId(quizId, titleen) {
  let source = fs.readFileSync(RESOLVE_PATH, "utf8");
  const idLine = `  ${JSON.stringify(quizId)}: ${JSON.stringify(quizId)},`;
  const titleLine = `  ${JSON.stringify(titleen)}: ${JSON.stringify(quizId)},`;
  if (source.includes(idLine) && source.includes(titleLine)) {
    return { ok: true, changed: false };
  }
  let block = "";
  if (!source.includes(idLine)) block += `\n${idLine}`;
  if (!source.includes(titleLine)) block += `\n${titleLine}`;
  const replaced = source.replace(/(\n\};\n\nexport function resolveQuizId)/, `${block}$1`);
  if (replaced === source) return { ok: false, error: "resolve_quiz_id_patch_failed" };
  fs.writeFileSync(RESOLVE_PATH, replaced, "utf8");
  return { ok: true, changed: true };
}

export function createTypescriptQuizFromPayload(payload) {
  const quizId = String(payload?.id ?? "").trim();
  if (!quizId) return { ok: false, error: "invalid_quiz_id" };
  if (QUIZ_TYPESCRIPT_SOURCE_FILE[quizId]) {
    return { ok: false, error: "quiz_already_registered" };
  }

  const { fileName, constName, moduleBase } = deriveQuizCodegenNames({
    id: quizId,
    titleen: payload.titleen,
  });
  const filePath = path.join(QUIZ_DATA_DIR, fileName);
  if (fs.existsSync(filePath)) {
    return { ok: false, error: "typescript_file_exists" };
  }

  const merged = mergeQuizPayloadWithExisting(payload, null);
  if (!merged.questions?.length) {
    return { ok: false, error: "empty_questions" };
  }

  fs.writeFileSync(filePath, renderQuizDefinitionSource(constName, merged), "utf8");

  const registry = appendRegistryEntry(quizId, fileName);
  if (!registry.ok) {
    return registry;
  }

  QUIZ_TYPESCRIPT_SOURCE_FILE[quizId] = fileName;

  const indexPatch = patchIndexTs(constName, moduleBase, quizId, payload.titleen);
  if (!indexPatch.ok) return indexPatch;

  const resolvePatch = patchResolveQuizId(quizId, payload.titleen);
  if (!resolvePatch.ok) return resolvePatch;

  return {
    ok: true,
    id: quizId,
    path: filePath,
    constName,
    fileName,
    quiz: merged,
  };
}

export function quizDefinitionFromPayload(payload, existing) {
  return mergeQuizPayloadWithExisting(payload, existing);
}

export function getQuizFilePathForId(quizId) {
  return getTypescriptQuizFilePath(quizId);
}