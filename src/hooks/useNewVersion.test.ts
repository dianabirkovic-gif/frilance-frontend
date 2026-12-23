import { afterEach, describe, expect, it, vi } from "vitest";
import { currentEntry, serverEntry } from "./useNewVersion";

afterEach(() => vi.unstubAllGlobals());

describe("new build detection", () => {
  it("reads this page's entry script and the server's, so a new build is told apart", async () => {
    const doc = document.implementation.createHTMLDocument("x");
    const script = doc.createElement("script");
    script.src = "/assets/index-OLD123.js";
    doc.head.appendChild(script);
    expect(currentEntry(doc)).toBe("/assets/index-OLD123.js");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response('<script type="module" crossorigin src="/assets/index-NEW456.js"></script>'),
      ),
    );
    expect(await serverEntry()).toBe("/assets/index-NEW456.js");
  });

  it("finds nothing in a dev page, so it never nags there", () => {
    const doc = document.implementation.createHTMLDocument("x");
    const script = doc.createElement("script");
    script.src = "/src/main.tsx";
    doc.head.appendChild(script);
    expect(currentEntry(doc)).toBeNull();
  });
});
