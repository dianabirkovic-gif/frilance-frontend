import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmPasswordReset, requestPasswordReset } from "./auth";
import { ApiError, apiRequest, setStoredAccessToken } from "./client";

const fetchMock = vi.fn();

describe("apiRequest with empty success bodies", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resolves a 204 to undefined without parsing", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiRequest<void>("/x", { method: "POST", body: {} })).resolves.toBeUndefined();
  });

  it("resolves a 200 with an explicitly empty body to undefined", async () => {
    fetchMock.mockResolvedValue(
      new Response("", { status: 200, headers: { "Content-Length": "0" } }),
    );
    await expect(apiRequest<void>("/x", { method: "POST", body: {} })).resolves.toBeUndefined();
  });

  it("sends the reset request as JSON without a bearer token, even when one is stored", async () => {
    setStoredAccessToken("old-session");
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await requestPasswordReset({ email: "anna@studio.ua" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/auth\/password-reset\/request$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ email: "anna@studio.ua" });
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("posts the token and new password to the confirm endpoint and surfaces a 400 as ApiError", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Invalid or expired reset link" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const failure = confirmPasswordReset({ token: "abc", newPassword: "secret1" });
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 400 });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/auth\/password-reset\/confirm$/);
    expect(JSON.parse(init.body)).toEqual({ token: "abc", newPassword: "secret1" });
  });
});
