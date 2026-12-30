import { afterEach, describe, expect, it, vi } from "vitest";
import { getLegalOwner } from "./legal";

describe("getLegalOwner", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks the API for /legal/owner once, without the base path twice", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ name: "Н", taxId: "1", address: "А" }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await getLegalOwner();
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url.endsWith("/legal/owner")).toBe(true);
    expect(url.split("/api/v1").length).toBeLessThanOrEqual(2);
  });
});
