import { describe, expect, it } from "vitest";
import {
  DEV_TOOLS_VISIBLE_STORAGE_KEY,
  parseDevUiQueryParam,
  readStoredDevToolsVisible,
  resolveDevToolsVisible,
  shouldIgnoreDevToolsShortcut,
} from "./useDevToolsVisible";

describe("parseDevUiQueryParam", () => {
  it("?devui=1 / true で true", () => {
    expect(parseDevUiQueryParam("?devui=1")).toBe(true);
    expect(parseDevUiQueryParam("devui=true")).toBe(true);
  });

  it("?devui=0 / false で false", () => {
    expect(parseDevUiQueryParam("?devui=0")).toBe(false);
    expect(parseDevUiQueryParam("devui=false")).toBe(false);
  });

  it("未指定時は null", () => {
    expect(parseDevUiQueryParam("")).toBe(null);
    expect(parseDevUiQueryParam("?editSpots=1")).toBe(null);
  });
});

describe("readStoredDevToolsVisible", () => {
  it("キーが 1 のときのみ true", () => {
    const storage = {
      getItem: (k: string) =>
        k === DEV_TOOLS_VISIBLE_STORAGE_KEY ? "1" : null,
    };
    expect(readStoredDevToolsVisible(storage as Storage)).toBe(true);
    expect(
      readStoredDevToolsVisible({
        getItem: () => "0",
      } as unknown as Storage)
    ).toBe(false);
  });
});

describe("resolveDevToolsVisible", () => {
  it("本番相当では常に false", () => {
    expect(
      resolveDevToolsVisible({
        isDev: false,
        queryOverride: true,
        stored: true,
      })
    ).toBe(false);
  });

  it("クエリ指定を stored より優先", () => {
    expect(
      resolveDevToolsVisible({
        isDev: true,
        queryOverride: false,
        stored: true,
      })
    ).toBe(false);
    expect(
      resolveDevToolsVisible({
        isDev: true,
        queryOverride: null,
        stored: true,
      })
    ).toBe(true);
  });
});

describe("shouldIgnoreDevToolsShortcut", () => {
  it("input / textarea / select / contentEditable を無視", () => {
    expect(
      shouldIgnoreDevToolsShortcut(document.createElement("input"))
    ).toBe(true);
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    expect(shouldIgnoreDevToolsShortcut(editable)).toBe(true);
    expect(shouldIgnoreDevToolsShortcut(document.createElement("div"))).toBe(
      false
    );
  });
});