import { useRouter } from "next/router";
import { useCallback, useEffect, useState } from "react";

export const DEV_TOOLS_VISIBLE_STORAGE_KEY = "emakimono_dev_tools_visible";
export const DEV_TOOLS_VISIBLE_EVENT = "emaki:dev-tools-visible";

export function isDevToolsEnvironment() {
  return process.env.NODE_ENV === "development";
}

/** @param {string | URLSearchParams | undefined} search */
export function parseDevUiQueryParam(search) {
  if (search == null || search === "") return null;
  const params =
    typeof search === "string"
      ? new URLSearchParams(
          search.startsWith("?") ? search.slice(1) : search
        )
      : search;
  const raw = params.get("devui");
  if (raw === "1" || raw === "true") return true;
  if (raw === "0" || raw === "false") return false;
  return null;
}

/** @param {Storage | null | undefined} storage */
export function readStoredDevToolsVisible(storage) {
  if (!storage) return false;
  return storage.getItem(DEV_TOOLS_VISIBLE_STORAGE_KEY) === "1";
}

/**
 * @param {{ isDev: boolean; queryOverride: boolean | null; stored: boolean }} input
 */
export function resolveDevToolsVisible({ isDev, queryOverride, stored }) {
  if (!isDev) return false;
  if (queryOverride !== null && queryOverride !== undefined) return queryOverride;
  return stored;
}

/** @param {EventTarget | null} target */
export function shouldIgnoreDevToolsShortcut(target) {
  if (!target || typeof Element === "undefined" || !(target instanceof Element)) {
    return false;
  }
  const el =
    target instanceof HTMLElement ? target : target.parentElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable || el.contentEditable === "true") return true;
  return false;
}

function persistDevToolsVisible(visible) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    DEV_TOOLS_VISIBLE_STORAGE_KEY,
    visible ? "1" : "0"
  );
  window.dispatchEvent(
    new CustomEvent(DEV_TOOLS_VISIBLE_EVENT, { detail: { visible } })
  );
}

export function useDevToolsVisible() {
  const router = useRouter();
  const isDev = isDevToolsEnvironment();
  const [visible, setVisible] = useState(false);

  const setDevToolsVisible = useCallback(
    (next) => {
      if (!isDev) return;
      setVisible(next);
      persistDevToolsVisible(next);
    },
    [isDev]
  );

  const toggleDevToolsVisible = useCallback(() => {
    if (!isDev) return;
    setVisible((prev) => {
      const next = !prev;
      persistDevToolsVisible(next);
      return next;
    });
  }, [isDev]);

  useEffect(() => {
    if (!isDev || typeof window === "undefined") {
      setVisible(false);
      return;
    }
    const queryOverride = parseDevUiQueryParam(window.location.search);
    if (queryOverride !== null) {
      setVisible(queryOverride);
      persistDevToolsVisible(queryOverride);
      return;
    }
    setVisible(readStoredDevToolsVisible(window.localStorage));
  }, [isDev, router.asPath]);

  useEffect(() => {
    if (!isDev || typeof window === "undefined") return undefined;
    const onStorage = (e) => {
      if (e.key !== DEV_TOOLS_VISIBLE_STORAGE_KEY) return;
      setVisible(e.newValue === "1");
    };
    const onCustom = (e) => {
      if (typeof e.detail?.visible === "boolean") {
        setVisible(e.detail.visible);
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(DEV_TOOLS_VISIBLE_EVENT, onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(DEV_TOOLS_VISIBLE_EVENT, onCustom);
    };
  }, [isDev]);

  useEffect(() => {
    if (!isDev || typeof window === "undefined") return undefined;
    const onKeyDown = (e) => {
      if (shouldIgnoreDevToolsShortcut(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || !e.shiftKey || e.key.toLowerCase() !== "d") return;
      e.preventDefault();
      setVisible((prev) => {
        const next = !prev;
        persistDevToolsVisible(next);
        return next;
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDev]);

  const devToolsVisible = isDev ? visible : false;

  return { devToolsVisible, setDevToolsVisible, toggleDevToolsVisible };
}