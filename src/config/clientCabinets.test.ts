import { afterEach, describe, expect, it } from "vitest";
import { cabinetTokenFrom, forgetCabinet, rememberCabinet, savedCabinets } from "./clientCabinets";

afterEach(() => window.localStorage.clear());

describe("cabinetTokenFrom", () => {
  it("takes the token out of the link the agency sends", () => {
    expect(cabinetTokenFrom("https://vedy.com.ua/portal/AbC123_-xyz789QWE")).toBe("AbC123_-xyz789QWE");
  });

  it("copes with spaces, a link without https and a trailing query", () => {
    expect(cabinetTokenFrom("  vedy.com.ua/portal/AbC123xyz789QWEr?x=1 ")).toBe("AbC123xyz789QWEr");
  });

  it("accepts the bare token", () => {
    expect(cabinetTokenFrom("AbC123xyz789QWErty")).toBe("AbC123xyz789QWErty");
  });

  it("refuses text that is not a cabinet link", () => {
    expect(cabinetTokenFrom("привіт")).toBeNull();
    expect(cabinetTokenFrom("https://vedy.com.ua/login")).toBeNull();
    expect(cabinetTokenFrom("short")).toBeNull();
  });
});

describe("cabinets kept on the phone", () => {
  it("puts the latest opened first and keeps no duplicates", () => {
    rememberCabinet({ token: "a", clientName: "Зерно", agencyName: "Money Agency" });
    rememberCabinet({ token: "b", clientName: "Lumi", agencyName: null });
    rememberCabinet({ token: "a", clientName: "Зерно", agencyName: "Money Agency" });
    expect(savedCabinets().map((c) => c.token)).toEqual(["a", "b"]);
  });

  it("forgets one cabinet and keeps the rest", () => {
    rememberCabinet({ token: "a", clientName: "Зерно", agencyName: null });
    rememberCabinet({ token: "b", clientName: "Lumi", agencyName: null });
    forgetCabinet("b");
    expect(savedCabinets().map((c) => c.token)).toEqual(["a"]);
  });

  it("reads broken storage as no cabinets", () => {
    window.localStorage.setItem("vedy.clientCabinets", "{not json");
    expect(savedCabinets()).toEqual([]);
  });
});
