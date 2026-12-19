import { getDb } from "@/db";
import { polaroidBoardItems, polaroidBoards } from "@/db/schema";
import {
  ensureDbConfigured,
  ensureMethod,
  parseNonEmptyString,
  sendApiError,
} from "@/libs/api/dbApi";
import { getVisitorHash } from "@/libs/api/visitorHash";
import { desc, eq, sql } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

// =============================================================================
// 1. ヘルパー（短いルームID生成・初期アイテム変換）
// =============================================================================

function createShortBoardId() {
  return `b_${uuidv4().replace(/-/g, "").slice(0, 10)}`;
}

function normalizeInitialItem(raw, boardId, visitorHash, fallbackAuthor, index) {
  const scrollId = parseNonEmptyString(raw?.scrollId, 120);
  const src = parseNonEmptyString(raw?.src, 1000);
  if (!scrollId || !src) return null;

  const sceneIndex = Number.isInteger(Number(raw?.sceneIndex))
    ? Number(raw.sceneIndex)
    : 0;

  return {
    id: uuidv4(),
    boardId,
    scrollId,
    sceneIndex,
    src,
    panX: Math.round(Number(raw?.pan?.x ?? raw?.panX ?? 0)) || 0,
    panY: Math.round(Number(raw?.pan?.y ?? raw?.panY ?? 0)) || 0,
    zoom: String(Number(raw?.zoom ?? 1) || 1),
    coverScale: String(Number(raw?.coverScale ?? 1) || 1),
    theme: parseNonEmptyString(raw?.theme, 40) || "classic",
    displayTitle: parseNonEmptyString(raw?.displayTitle, 200) || "",
    displayChapter: parseNonEmptyString(raw?.displayChapter, 200) || "",
    message: typeof raw?.message === "string" ? raw.message.slice(0, 500) : "",
    boardX: Math.round(Number(raw?.boardX ?? 0)) || 0,
    boardY: Math.round(Number(raw?.boardY ?? 0)) || 0,
    rotate: String(Number(raw?.rotate ?? 0) || 0),
    zIndex: Number.isInteger(Number(raw?.zIndex)) ? Number(raw.zIndex) : index + 1,
    authorName:
      parseNonEmptyString(raw?.authorName, 40) || fallbackAuthor || "",
    visitorHash,
  };
}

// =============================================================================
// 2. エントリポイント（POST: コラボボード新規発行）
// =============================================================================

function parseOdaiFromDescription(description) {
  if (typeof description !== "string") return null;
  const match = description.match(/<!--odai:(\{[\s\S]*?\})-->/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function extractBoardSortOrder(description) {
  const parsed = parseOdaiFromDescription(description);
  return typeof parsed?.sortOrder === "number" && Number.isFinite(parsed.sortOrder)
    ? parsed.sortOrder
    : null;
}

/** odai 内の多言語タイトルを API レスポンス用フィールドへ展開 */
function extractBoardTitleI18n(description) {
  const parsed = parseOdaiFromDescription(description);
  if (!parsed || typeof parsed !== "object") return {};
  const out = {};
  for (const key of ["title_en", "title_zh", "title_fr", "title_es", "title_ko"]) {
    const loc = key.slice("title_".length);
    const camel = `title${loc.charAt(0).toUpperCase()}${loc.slice(1)}`;
    const raw = parsed[key] ?? parsed[camel];
    if (typeof raw === "string" && raw.trim()) {
      out[key] = raw.trim();
    }
  }
  return out;
}

async function handleGetPublicBoards(req, res) {
  try {
    const wantUnlisted = String(req.query?.includeUnlisted || "") === "1";
    const expectedAdminKey = process.env.NEXT_PUBLIC_BOARD_ADMIN_KEY;
    const providedAdminKey = req.headers["x-board-admin-key"];
    const isDev = process.env.NODE_ENV === "development";
    const canIncludeUnlisted =
      wantUnlisted && (isDev || (Boolean(expectedAdminKey) && providedAdminKey === expectedAdminKey));

    const db = getDb();
    let query = db
      .select({
        id: polaroidBoards.id,
        title: polaroidBoards.title,
        description: polaroidBoards.description,
        visibility: polaroidBoards.visibility,
        createdAt: polaroidBoards.createdAt,
        itemCount: sql`count(${polaroidBoardItems.id})`,
      })
      .from(polaroidBoards)
      .leftJoin(
        polaroidBoardItems,
        eq(polaroidBoards.id, polaroidBoardItems.boardId)
      );

    if (!canIncludeUnlisted) {
      query = query.where(eq(polaroidBoards.visibility, "public"));
    }

    const boards = await query
      .groupBy(polaroidBoards.id)
      .orderBy(desc(polaroidBoards.createdAt))
      .limit(50);

    const normalizedBoards = boards
      .map((b) => ({
        id: b.id,
        title: b.title,
        ...extractBoardTitleI18n(b.description),
        description: b.description || "",
        visibility: b.visibility,
        itemCount: Number(b.itemCount ?? 0),
        createdAt: b.createdAt ? new Date(b.createdAt).getTime() : Date.now(),
        _sortOrder: extractBoardSortOrder(b.description),
      }))
      .sort((a, b) => {
        const aHas = a._sortOrder !== null;
        const bHas = b._sortOrder !== null;
        if (aHas && bHas && a._sortOrder !== b._sortOrder) {
          return a._sortOrder - b._sortOrder;
        }
        if (aHas !== bHas) {
          return aHas ? -1 : 1;
        }
        return b.createdAt - a.createdAt;
      })
      .map(({ _sortOrder, ...rest }) => rest);

    if (req.query?.includeUnlisted === "1") {
      res.setHeader("Cache-Control", "private, no-store");
    } else {
      res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    }
    return res.status(200).json({
      boards: normalizedBoards,
    });
  } catch (error) {
    console.error("GET /api/board failed:", error);
    return sendApiError(res, 500, "Failed to fetch public boards");
  }
}

export default async function handler(req, res) {
  if (!ensureDbConfigured(res)) return;
  if (!ensureMethod(req, res, ["GET", "POST"])) return;

  if (req.method === "GET") {
    return handleGetPublicBoards(req, res);
  }

    const title =
      parseNonEmptyString(req.body?.title, 100) || "みんなのポラロイドボード";
    const description = parseNonEmptyString(req.body?.description, 800) || "";
    const visibility = req.body?.visibility === "public" ? "public" : "unlisted";

    if (visibility === "public") {
      const expectedAdminKey = process.env.NEXT_PUBLIC_BOARD_ADMIN_KEY;
      const providedAdminKey = req.headers["x-board-admin-key"];
      if (!expectedAdminKey || providedAdminKey !== expectedAdminKey) {
        return sendApiError(res, 403, "Admin permission required to create public boards");
      }
    }
  const authorName = parseNonEmptyString(req.body?.authorName, 40) || "";
  const rawItems = Array.isArray(req.body?.items)
    ? req.body.items.slice(0, 30)
    : [];

  const boardId = createShortBoardId();
  const visitorHash = getVisitorHash(req);

  try {
    const db = getDb();

    await db.insert(polaroidBoards).values({
      id: boardId,
      title,
      description,
      visibility,
      createdByHash: visitorHash,
    });

    const initialRows = rawItems
      .map((item, idx) =>
        normalizeInitialItem(item, boardId, visitorHash, authorName, idx)
      )
      .filter(Boolean);

    if (initialRows.length > 0) {
      await db.insert(polaroidBoardItems).values(initialRows);
    }

    return res.status(201).json({
      ok: true,
      board: {
        id: boardId,
        title,
        description,
        visibility,
      },
      itemCount: initialRows.length,
    });
  } catch (error) {
    console.error("POST /api/board failed:", error);
    return sendApiError(res, 500, "Failed to create polaroid board");
  }
}
