import { describe, expect, it } from "vitest";
import { buildMetaJson } from "./scrollTransformer";

const baseArgs = {
  scrollId: "test-scroll",
  titleen: "test_titleen",
  meta: { title: "テスト", author: "作者" },
  thumbPublic: "/thumb/test_thumb.webp",
  images: 3,
  chapters: [],
  emakis: [],
  usePanels: false,
  panelConfig: [],
};

describe("buildMetaJson originalStructure", () => {
  it("originalStructure 未指定時はキーを含めない", () => {
    const out = buildMetaJson({ ...baseArgs });
    expect(out).not.toHaveProperty("originalStructure");
  });

  it("originalStructure 指定時はそのまま JSON 直下に含める", () => {
    const originalStructure = {
      type: "spalliera-triptych",
      title: "配置",
      regions: [{ id: "part-1", label: "第1部", x: 0, y: 0, w: 33, h: 100 }],
    };
    const out = buildMetaJson({ ...baseArgs, originalStructure });
    expect(out.originalStructure).toEqual(originalStructure);
  });
});