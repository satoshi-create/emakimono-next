import { describe, expect, it } from "vitest";
import {
  buildAskAiUserPrompt,
  buildStructuredAskAiContext,
  resolvePanelAskFallback,
  resolveScrollSynopsis,
} from "./sceneCommentaryAskContext";

describe("sceneCommentaryAskContext", () => {
  it("builds structured context from chapter texts when available", () => {
    const text = buildStructuredAskAiContext({
      locale: "ja",
      workTitle: "鳥獣人物戯画",
      sceneTitle: "第一章",
      byobu: { isByobuSpotMode: false },
      emaki: {
        contentTab: "scene",
        activeMode: "desc",
        chapterTexts: { desc: "蛙とうさぎが相撲をとる場面。" },
      },
      spotDisplay: null,
      data: { desc: "平安時代の漫画的絵巻。" },
      activeSliceNumber: 1,
    });
    expect(text).toContain("作品名: 鳥獣人物戯画");
    expect(text).toContain("場面タイトル: 第一章");
    expect(text).toContain("本文／要約: 蛙とうさぎが相撲をとる場面。");
  });

  it("falls back to panel summary when chapter texts are empty", () => {
    const panel = {
      id: 1,
      title: "Audience with the King",
      titleen: "Audience with the King",
      summary: {
        desc: "王が使者に使命を託す。",
        descen: "The king entrusts a mission.",
      },
      actors: ["harold-godwinson", "edward-the-confessor"],
    };
    const text = buildStructuredAskAiContext({
      locale: "ja",
      workTitle: "バイユー織物",
      sceneTitle: "",
      byobu: { isByobuSpotMode: false },
      emaki: {
        contentTab: "scene",
        activeMode: "desc",
        chapterTexts: { desc: "", gendaibun: "", kobun: "" },
        current: null,
      },
      spotDisplay: null,
      data: {
        desc: "ノルマン征服を描いた織物。",
        panels: [panel],
      },
      activeSliceNumber: 1,
    });
    expect(text).toContain("場面タイトル: Audience with the King");
    expect(text).toContain("登場人物: harold godwinson, edward the confessor");
    expect(text).toContain("本文／要約: 王が使者に使命を託す。");
  });

  it("uses scroll metadata synopsis when chapter and body are missing", () => {
    const synopsis = resolveScrollSynopsis({
      data: { descen: "A civic fresco cycle.\nMore detail." },
      locale: "en",
      emaki: { current: null },
    });
    expect(synopsis).toBe("A civic fresco cycle.");

    const text = buildStructuredAskAiContext({
      locale: "en",
      workTitle: "Allegory",
      sceneTitle: "Good Government",
      byobu: { isByobuSpotMode: false },
      emaki: {
        contentTab: "structure",
        activeMode: "desc",
        chapterTexts: { desc: "" },
        current: null,
      },
      spotDisplay: null,
      data: { descen: "A civic fresco cycle." },
      activeSliceNumber: null,
    });
    expect(text).toContain("Work: Allegory");
    expect(text).toContain("One-line summary: A civic fresco cycle.");
  });

  it("resolves panel fallback by slice number", () => {
    const fallback = resolvePanelAskFallback({
      data: {
        panels: [
          { id: 2, title: "Scene 2", summary: { desc: "Second panel." } },
        ],
      },
      locale: "en",
      activeSliceNumber: 2,
    });
    expect(fallback?.sceneTitle).toBe("Scene 2");
    expect(fallback?.body).toBe("Second panel.");
  });

  it("merges image intro with structured context in user prompt", () => {
    const prompt = buildAskAiUserPrompt({
      locale: "ja",
      workTitle: "九相図",
      sceneHeading: "第一図",
      structuredContext: "作品名: 九相図\n場面タイトル: 第一図",
    });
    expect(prompt).toContain("『九相図』");
    expect(prompt).toContain("---");
    expect(prompt).toContain("作品名: 九相図");
  });
});