import fs from "fs";
import path from "path";
import { resolveQuizId } from "@/libs/quiz/resolveQuizId";

const MANAGED_DIR = path.join(process.cwd(), "src/data/quiz/managed");
const CUSTOM_DIR = path.join(process.cwd(), "src/data/quiz/custom");
const BUNDLE_PATH = path.join(MANAGED_DIR, "_bundle.json");

const DEBUG_QUIZ_JSON = true;

function debugQuizJson(stage, detail, level = "warn") {
  if (!DEBUG_QUIZ_JSON) return;
  const fn = level === "error" ? console.error : console.warn;
  fn(`[quiz-json-store:${stage}]`, detail);
}

function ensureDirs() {
  fs.mkdirSync(MANAGED_DIR, { recursive: true });
  fs.mkdirSync(CUSTOM_DIR, { recursive: true });
}

function safeQuizFileName(quizId) {
  const id = resolveQuizId(quizId);
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  return id;
}

function readJsonFile(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function listQuizJsonRecords() {
  ensureDirs();
  const quizzes = {};

  for (const dir of [MANAGED_DIR, CUSTOM_DIR]) {
    let names = [];
    try {
      names = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      if (!name.endsWith(".json") || name === "_bundle.json") continue;
      const filePath = path.join(dir, name);
      const parsed = readJsonFile(filePath);
      if (!parsed || typeof parsed.id !== "string") continue;
      quizzes[parsed.id] = parsed;
    }
  }

  return quizzes;
}

export function loadManagedBundleFromDisk() {
  ensureDirs();
  const quizzes = listQuizJsonRecords();
  return { version: 1, quizzes };
}

export function syncManagedBundleFile() {
  ensureDirs();
  const bundle = loadManagedBundleFromDisk();
  const quizCount = Object.keys(bundle.quizzes ?? {}).length;
  fs.writeFileSync(BUNDLE_PATH, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
  debugQuizJson("bundle-sync", { path: BUNDLE_PATH, quizCount });
  return bundle;
}

export function readQuizRecord(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return null;

  for (const dir of [MANAGED_DIR, CUSTOM_DIR]) {
    const filePath = path.join(dir, `${id}.json`);
    if (!fs.existsSync(filePath)) continue;
    return readJsonFile(filePath);
  }
  return null;
}

export function getQuizRecordStorage(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return null;
  const customPath = path.join(CUSTOM_DIR, `${id}.json`);
  if (fs.existsSync(customPath)) return "custom";
  const managedPath = path.join(MANAGED_DIR, `${id}.json`);
  if (fs.existsSync(managedPath)) return "managed";
  return null;
}

export function writeQuizRecord(quizId, record, { custom = false } = {}) {
  const id = safeQuizFileName(quizId);
  if (!id) return { ok: false, error: "invalid_quiz_id" };

  ensureDirs();
  const dir = custom ? CUSTOM_DIR : MANAGED_DIR;
  const filePath = path.join(dir, `${id}.json`);
  const payload = {
    ...record,
    id,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  debugQuizJson("write-file", {
    id,
    dir: custom ? "custom" : "managed",
    path: filePath,
    questionCount: Array.isArray(payload.questions) ? payload.questions.length : 0,
  });
  syncManagedBundleFile();
  return { ok: true, id, path: filePath };
}

export function deleteQuizRecord(quizId) {
  const id = safeQuizFileName(quizId);
  if (!id) return { ok: false, error: "invalid_quiz_id" };

  let removed = false;
  for (const dir of [CUSTOM_DIR, MANAGED_DIR]) {
    const filePath = path.join(dir, `${id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      removed = true;
    }
  }

  if (!removed) return { ok: false, error: "not_found" };
  syncManagedBundleFile();
  return { ok: true, id };
}

export function applyQuestionTargetUpdates(quizId, updates) {
  const id = resolveQuizId(quizId);
  const existing = readQuizRecord(id) ?? { id, questions: [] };
  const questionMap = new Map(
    (Array.isArray(existing.questions) ? existing.questions : []).map((q) => [
      q.id,
      { ...q },
    ]),
  );

  let updatedCount = 0;
  for (const item of updates) {
    const qid = String(item?.questionId ?? "").trim();
    if (!qid) continue;
    const target = item?.target;
    if (!target || typeof target !== "object") continue;

    const prev = questionMap.get(qid) ?? { id: qid };
    questionMap.set(qid, { ...prev, id: qid, target });
    updatedCount += 1;
  }

  if (updatedCount === 0) {
    return { ok: false, error: "no_updates", updatedCount: 0 };
  }

  const nextRecord = {
    ...existing,
    id,
    questions: Array.from(questionMap.values()),
  };

  const write = writeQuizRecord(id, nextRecord, { custom: false });
  return { ...write, updatedCount };
}

export { resolveQuizId };