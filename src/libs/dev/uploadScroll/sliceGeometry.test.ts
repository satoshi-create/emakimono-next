import { describe, expect, it } from "vitest";
import { buildIntervalsCustom } from "./sliceGeometry";

describe("buildIntervalsCustom", () => {
  it("区切り線0本のとき全幅1区間 [[0, 1]] を返す", () => {
    expect(buildIntervalsCustom([])).toEqual([[0, 1]]);
  });

  it("1本の区切りで2区間に分割する", () => {
    expect(buildIntervalsCustom([0.5])).toEqual([
      [0, 0.5],
      [0.5, 1],
    ]);
  });

  it("複数区切りを昇順に並べて区間化する", () => {
    expect(buildIntervalsCustom([0.75, 0.25])).toEqual([
      [0, 0.25],
      [0.25, 0.75],
      [0.75, 1],
    ]);
  });

  it("0または1の区切りは無視する", () => {
    expect(buildIntervalsCustom([0, 0.5, 1])).toEqual([
      [0, 0.5],
      [0.5, 1],
    ]);
  });
});