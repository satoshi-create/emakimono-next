/**
 * spotPinsSaveClient — 編集 pending の API 一括保存と開発向け構造化ログ。
 * 状態は spotPinsEditStore、通信・パス表示は本モジュールに集約。
 */
import { DEV_API_ROUTES } from "@/libs/dev/apiRoutes";
import { quizTypescriptRelativePath } from "@/data/quiz/quizSourceRegistry";

import {
  commitSaveSuccessForSlug,
  getPendingUpdatesForSlug,
  recordSavedQuizTarget,
} from "./spotPinsEditStore";

const DEBUG_COORD_SYNC = false;
function logCoordSync(tag, ...args) {
  if (!DEBUG_COORD_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const DEBUG_QUIZ_COORD = false;
function logQuizCoordDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  const flatArgs = args.map((a) =>
    typeof a === "object" && a !== null ? JSON.stringify(a) : a
  );
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...flatArgs);
}

function sampleScrollContainerMetrics() {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(".scrollbar");
  if (!el) return null;
  const zoomLayer = el
    .closest("[data-viewer-mode]")
    ?.querySelector("[data-zoom-scale]");
  return {
    clientWidth: el.clientWidth,
    scrollWidth: el.scrollWidth,
    scrollLeft: el.scrollLeft,
    zoom: zoomLayer ? Number(zoomLayer.getAttribute("data-zoom-scale")) : null,
  };
}

function normalizeStoreSlug(slug) {
  return String(slug || "")
    .trim()
    .replace(/-/g, "_");
}

/** 人間向け HUD 用の相対パス（リポジトリルート基準） */
export function scrollMetadataJsonPath(rawSlug) {
  const titleen = String(rawSlug ?? "")
    .trim()
    .replace(/_/g, "-");
  return `src/data/scroll-metadata/scrolls/${titleen}.json`;
}

export function quizTargetSourcePath(quizId) {
  const id = String(quizId ?? "").trim();
  if (!id) return "";
  return quizTypescriptRelativePath(id) ?? "";
}

/** @deprecated use quizTargetSourcePath */
export function quizManagedJsonPath(quizId) {
  return quizTargetSourcePath(quizId);
}

function splitPendingPatches(bySpot) {
  const allEntries = Array.from(bySpot.values());
  const quizUpdates = [];
  const spotUpdates = [];

  for (const patch of allEntries) {
    if (typeof patch.quizQuestionId === "string" && patch.quizQuestionId) {
      if (patch.clearTarget === true) {
        quizUpdates.push({
          questionId: patch.quizQuestionId,
          clearTarget: true,
        });
      } else if (Number.isFinite(patch.x) && Number.isFinite(patch.y)) {
        quizUpdates.push({
          questionId: patch.quizQuestionId,
          target: {
            x: patch.x,
            y: patch.y,
            ...(patch.rect ? { w: patch.rect.w, h: patch.rect.h } : {}),
            ...(Number.isFinite(patch.scale) ? { scale: patch.scale } : {}),
          },
        });
      }
    } else {
      spotUpdates.push(patch);
    }
  }

  return { quizUpdates, spotUpdates };
}

function logSavePipeline(stage, detail) {
  if (process.env.NODE_ENV !== "development") return;
  const label = `[spotPinsSave] ${stage}`;
  console.groupCollapsed(label);
  console.log(detail);
  console.groupEnd();
}

/**
 * @returns {Promise<{
 *   ok: boolean,
 *   status?: number,
 *   data?: unknown,
 *   error?: string,
 *   savedCount?: number,
 *   meta?: {
 *     spotApi?: string,
 *     quizApi?: string,
 *     spotJsonPath?: string,
 *     quizJsonPath?: string,
 *     spotUpdateCount: number,
 *     quizUpdateCount: number,
 *   },
 * }>}
 */
export async function savePendingUpdatesToApi(
  rawSlug,
  endpoint = DEV_API_ROUTES.UPDATE_SPOT,
) {
  const key = normalizeStoreSlug(rawSlug);
  const bySpot = getPendingUpdatesForSlug(key);
  if (!key || !bySpot?.size) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "no pending updates",
      meta: {
        spotUpdateCount: 0,
        quizUpdateCount: 0,
      },
    };
  }

  const { quizUpdates, spotUpdates } = splitPendingPatches(bySpot);
  const spotJsonPath = scrollMetadataJsonPath(rawSlug);
  const quizJsonPath = quizTargetSourcePath(key);

  const meta = {
    spotApi: spotUpdates.length ? endpoint || DEV_API_ROUTES.UPDATE_SPOT : undefined,
    quizApi: quizUpdates.length ? DEV_API_ROUTES.UPDATE_QUIZ_TARGET : undefined,
    spotJsonPath: spotUpdates.length ? spotJsonPath : undefined,
    quizJsonPath: quizUpdates.length ? quizJsonPath : undefined,
    spotUpdateCount: spotUpdates.length,
    quizUpdateCount: quizUpdates.length,
  };

  logSavePipeline("request", {
    slug: key,
    rawSlug,
    meta,
    quizUpdates,
    spotUpdates,
  });

  try {
    if (quizUpdates.length > 0) {
      for (const item of quizUpdates) {
        if (item.clearTarget) {
          logCoordSync("COORD_API_POST", {
            questionId: item.questionId,
            clearTarget: true,
          });
          logQuizCoordDebug("QUIZ_COORD_SAVE", {
            questionId: item.questionId,
            slug: key,
            normalizedOrSavedTarget: { clearTarget: true },
            naturalOrScrollSize: sampleScrollContainerMetrics(),
            source: "spotPinsSaveClient.preQuizApiPost",
            api: DEV_API_ROUTES.UPDATE_QUIZ_TARGET,
          });
        } else {
          logCoordSync("COORD_API_POST", {
            questionId: item.questionId,
            target: item.target,
          });
          logQuizCoordDebug("QUIZ_COORD_SAVE", {
            questionId: item.questionId,
            slug: key,
            normalizedOrSavedTarget: item.target,
            naturalOrScrollSize: sampleScrollContainerMetrics(),
            source: "spotPinsSaveClient.preQuizApiPost",
            api: DEV_API_ROUTES.UPDATE_QUIZ_TARGET,
          });
        }
      }
      const quizRes = await fetch(DEV_API_ROUTES.UPDATE_QUIZ_TARGET, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId: key,
          slug: String(rawSlug ?? "").trim() || key,
          updates: quizUpdates,
        }),
      });

      let quizData = null;
      try {
        quizData = await quizRes.json();
      } catch {
        quizData = null;
      }

      logSavePipeline("quizResponse", {
        status: quizRes.status,
        ok: quizRes.ok,
        body: quizData,
        jsonPath: quizJsonPath,
        api: DEV_API_ROUTES.UPDATE_QUIZ_TARGET,
        updateCount: quizUpdates.length,
      });

      if (!quizRes.ok) {
        return {
          ok: false,
          status: quizRes.status,
          data: quizData,
          error: `quiz save failed (${quizRes.status})`,
          meta,
        };
      }
      quizUpdates.forEach((item) => {
        if (item.clearTarget) return;
        logQuizCoordDebug("QUIZ_COORD_SAVE", {
          questionId: item.questionId,
          slug: key,
          normalizedOrSavedTarget: item.target,
          naturalOrScrollSize: sampleScrollContainerMetrics(),
          source: "spotPinsSaveClient.quizApiSuccess",
          api: DEV_API_ROUTES.UPDATE_QUIZ_TARGET,
          httpStatus: quizRes.status,
        });
      });
    }

    if (spotUpdates.length > 0) {
      const spotEndpoint = endpoint || DEV_API_ROUTES.UPDATE_SPOT;
      const res = await fetch(spotEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: key, updates: spotUpdates }),
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      logSavePipeline("spotResponse", {
        status: res.status,
        ok: res.ok,
        body: data,
        jsonPath: spotJsonPath,
        api: spotEndpoint,
        updateCount: spotUpdates.length,
      });

      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          data,
          error: `save failed (${res.status})`,
          meta,
        };
      }
    }

    for (const item of quizUpdates) {
      if (item.clearTarget) {
        recordSavedQuizTarget(key, item.questionId, null);
      } else if (item.target) {
        recordSavedQuizTarget(key, item.questionId, item.target);
      }
    }

    commitSaveSuccessForSlug(key, [...bySpot.keys()]);

    const savedCount = quizUpdates.length + spotUpdates.length;
    logSavePipeline("success", { savedCount, meta });

    return {
      ok: true,
      savedCount,
      meta,
    };
  } catch (err) {
    logSavePipeline("networkError", {
      message: err?.message || String(err),
      meta,
    });
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.message || "save failed",
      meta,
    };
  }
}