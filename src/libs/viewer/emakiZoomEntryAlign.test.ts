import { describe, expect, it } from "vitest";
import { sceneWidthPx } from "@/utils/emakiContentWindow";
import {
  computeArticleStageInsetX,
  computeArticleToStripHeightScale,
  computeZoomAlignPanXContent,
  sceneIndexAtContentXForZoom,
} from "./emakiZoomEntryAlign";

const rowH = 400;

function imageSlice(w = 800, h = 400) {
  return { cat: "image", src: "/x", srcWidth: w, srcHeight: h };
}

function ekotobaSlice() {
  return { cat: "ekotoba", src: null };
}

describe("sceneIndexAtContentXForZoom", () => {
  it("スライス境界一致時は直後の image を優先する", () => {
    const emakis = [ekotobaSlice(), imageSlice(), imageSlice()];
    const w0 = sceneWidthPx(emakis[0], rowH);
    const w1 = sceneWidthPx(emakis[1], rowH);
    const boundary = w0 + w1;
    const atBoundary = sceneIndexAtContentXForZoom(emakis, boundary, rowH);
    expect(atBoundary).toBe(2);
    const justBefore = sceneIndexAtContentXForZoom(emakis, boundary - 1, rowH);
    expect(justBefore).toBe(1);
  });
});

describe("computeArticleStageInsetX", () => {
  it("幅差 1px 以内なら 0", () => {
    expect(
      computeArticleStageInsetX(
        { left: 10, width: 200 },
        { left: 0, width: 200.5 }
      )
    ).toBe(0);
  });

  it("幅差があるときは left 差分", () => {
    expect(
      computeArticleStageInsetX(
        { left: 24, width: 180 },
        { left: 0, width: 200 }
      )
    ).toBe(24);
  });
});

describe("computeArticleToStripHeightScale", () => {
  it("記事高とストリップ高の対称スケール", () => {
    expect(computeArticleToStripHeightScale(400, 800)).toBe(0.5);
    expect(computeArticleToStripHeightScale(600, 400)).toBe(1.5);
    expect(computeArticleToStripHeightScale(400, 0)).toBe(1);
  });
});

describe("computeZoomAlignPanXContent", () => {
  const emakis = [imageSlice(400, 400), imageSlice(400, 400)];
  const zoomMinSlices = 1;

  it("LTR: k=1, insetX=0 で記事中心がストリップ中心に合う", () => {
    const sliceW = sceneWidthPx(emakis[0], rowH);
    const scrollAlong = sliceW / 2 - 200 / 2;
    const pan = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: scrollAlong,
      articleInsetX: 0,
      k: 1,
      isLtr: true,
    });
    expect(pan).toBeCloseTo(0, 5);
  });

  it("RTL: 符号が LTR と反転する", () => {
    const sliceW = sceneWidthPx(emakis[0], rowH);
    const scrollAlong = sliceW / 2 - 200 / 2;
    const ltr = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: scrollAlong,
      articleInsetX: 0,
      k: 1,
      isLtr: true,
    });
    const rtl = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: scrollAlong,
      articleInsetX: 0,
      k: 1,
      isLtr: false,
    });
    expect(rtl).toBeCloseTo(-ltr, 5);
  });

  it("k !== 1 と insetX !== 0 でパンが変わる", () => {
    const base = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: 100,
      articleInsetX: 0,
      k: 1,
      isLtr: true,
    });
    const scaled = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: 100,
      articleInsetX: 0,
      k: 0.5,
      isLtr: true,
    });
    const inset = computeZoomAlignPanXContent({
      emakis,
      centerIndex: 0,
      rowHeightPx: rowH,
      stageWidthPx: 200,
      zoomMinSlices,
      articleWidthPx: 200,
      scrollAlongPx: 100,
      articleInsetX: 20,
      k: 1,
      isLtr: true,
    });
    expect(scaled).not.toBeCloseTo(base, 3);
    expect(inset).not.toBeCloseTo(base, 3);
  });
});