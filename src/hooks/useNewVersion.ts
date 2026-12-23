import { useEffect, useState } from "react";

/** The built entry script, e.g. /assets/index-AbC123.js: a new build has a new name. */
const ENTRY = /\/assets\/index-[\w-]+\.js/;

export function currentEntry(doc: Document = document): string | null {
  for (const script of Array.from(doc.querySelectorAll<HTMLScriptElement>("script[src]"))) {
    const match = new URL(script.src, window.location.origin).pathname.match(ENTRY);
    if (match) return match[0];
  }
  return null;
}

/** The entry script that the server's index.html names right now, read past every cache. */
export async function serverEntry(): Promise<string | null> {
  const response = await fetch(`/index.html?v=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return null;
  return (await response.text()).match(ENTRY)?.[0] ?? null;
}

const CHECK_EVERY_MS = 10 * 60 * 1000;

/**
 * True once the server has a newer build than the one this tab runs. A phone keeps a tab open for
 * days and a single-page app never reloads by itself, so after a server update the old page kept
 * sending what the server no longer accepts (Dec 23: an old client stage → «Malformed request body»).
 * Checked when the tab comes back to the front and every ten minutes; nothing in a dev build.
 */
export function useNewVersion(): boolean {
  const [stale, setStale] = useState(false);

  useEffect(() => {
    const mine = currentEntry();
    if (!mine) return;
    let cancelled = false;
    const check = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const theirs = await serverEntry();
        if (!cancelled && theirs && theirs !== mine) setStale(true);
      } catch {
        // Offline or the server restarting: try again on the next check.
      }
    };
    void check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return stale;
}
