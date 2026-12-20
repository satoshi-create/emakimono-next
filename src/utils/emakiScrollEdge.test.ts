import { describe, expect, it } from "vitest";
import { resolveEdgeSceneIndex, resolveEdgeState } from "./emakiScrollEdge";

describe("resolveEdgeState", () => {
  describe("LTR", () => {
    const base = { scrollWidth: 1200, clientWidth: 200, isLtr: true };
    // maxScrollLeft = 1000

    it("先頭（scrollLeft = 0）を検出する", () => {
      expect(resolveEdgeState({ ...base, scrollLeft: 0, threshold: 5 })).toEqual(
        { atStart: true, atEnd: false, maxScrollLeft: 1000 }
      );
    });

    it("中間を端点と判定しない", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: 500, threshold: 5 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
    });

    it("末尾（scrollLeft = maxScrollLeft）を検出する", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: 1000, threshold: 5 })
      ).toEqual({ atStart: false, atEnd: true, maxScrollLeft: 1000 });
    });

    it("しきい値の内側では端点として扱う", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: 10, threshold: 20 })
      ).toEqual({ atStart: true, atEnd: false, maxScrollLeft: 1000 });
      expect(
        resolveEdgeState({ ...base, scrollLeft: 990, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: true, maxScrollLeft: 1000 });
    });

    it("しきい値の外側では端点として扱わない", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: 21, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
      expect(
        resolveEdgeState({ ...base, scrollLeft: 979, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
    });
  });

  describe("RTL（負値 scrollLeft）", () => {
    const base = { scrollWidth: 1200, clientWidth: 200, isLtr: false };
    // maxScrollLeft = 1000

    it("先頭（scrollLeft = 0）を検出する", () => {
      expect(resolveEdgeState({ ...base, scrollLeft: 0, threshold: 5 })).toEqual(
        { atStart: true, atEnd: false, maxScrollLeft: 1000 }
      );
    });

    it("中間（負値）を端点と判定しない", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: -500, threshold: 5 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
    });

    it("末尾（scrollLeft = -maxScrollLeft）を検出する", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: -1000, threshold: 5 })
      ).toEqual({ atStart: false, atEnd: true, maxScrollLeft: 1000 });
    });

    it("しきい値の内側では端点として扱う", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: -10, threshold: 20 })
      ).toEqual({ atStart: true, atEnd: false, maxScrollLeft: 1000 });
      expect(
        resolveEdgeState({ ...base, scrollLeft: -990, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: true, maxScrollLeft: 1000 });
    });

    it("しきい値の外側では端点として扱わない", () => {
      expect(
        resolveEdgeState({ ...base, scrollLeft: -21, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
      expect(
        resolveEdgeState({ ...base, scrollLeft: -979, threshold: 20 })
      ).toEqual({ atStart: false, atEnd: false, maxScrollLeft: 1000 });
    });
  });

  describe("maxScrollLeft <= 0（コンテンツが画面内に収まる）", () => {
    it("同一幅（maxScrollLeft = 0）は先頭かつ末尾になる", () => {
      expect(
        resolveEdgeState({
          scrollLeft: 0,
          scrollWidth: 800,
          clientWidth: 800,
          isLtr: true,
          threshold: 20,
        })
      ).toEqual({ atStart: true, atEnd: true, maxScrollLeft: 0 });
    });

    it("clientWidth が大きい場合も先頭かつ末尾になる", () => {
      expect(
        resolveEdgeState({
          scrollLeft: 0,
          scrollWidth: 600,
          clientWidth: 1000,
          isLtr: false,
          threshold: 20,
        })
      ).toEqual({ atStart: true, atEnd: true, maxScrollLeft: 0 });
    });
  });

  it("既定のしきい値は 20px", () => {
    const base = { scrollWidth: 1000, clientWidth: 0, isLtr: true };
    expect(resolveEdgeState({ ...base, scrollLeft: 20 }).atStart).toBe(true);
    expect(resolveEdgeState({ ...base, scrollLeft: 21 }).atStart).toBe(false);
  });
});

describe("resolveEdgeSceneIndex", () => {
  const scenes = [
    { cat: "text" },
    { cat: "image" },
    { cat: "image" },
    { cat: "text" },
  ];

  it("先頭は最初の有効な画像シーンを返す", () => {
    expect(resolveEdgeSceneIndex(scenes, "start")).toBe(1);
  });

  it("末尾は最後の有効な画像シーンを返す", () => {
    expect(resolveEdgeSceneIndex(scenes, "end")).toBe(2);
  });

  it("空配列または null/undefined は -1", () => {
    expect(resolveEdgeSceneIndex([], "start")).toBe(-1);
    expect(resolveEdgeSceneIndex([], "end")).toBe(-1);
    expect(resolveEdgeSceneIndex(null, "start")).toBe(-1);
    expect(resolveEdgeSceneIndex(undefined, "end")).toBe(-1);
  });

  it("画像シーンが無い場合は先頭 0 / 末尾は最終 index にフォールバックする", () => {
    const noImage = [{ cat: "text" }, { cat: "text" }];
    expect(resolveEdgeSceneIndex(noImage, "start")).toBe(0);
    expect(resolveEdgeSceneIndex(noImage, "end")).toBe(1);
  });
});
