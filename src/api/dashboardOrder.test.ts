import { describe, expect, it } from "vitest";
import { DEFAULT_DASHBOARD_ORDER, resolveOrder, rowsOf } from "./dashboardOrder";

describe("dashboard order", () => {
  it("keeps the old rows for the default order", () => {
    expect(rowsOf(DEFAULT_DASHBOARD_ORDER).map((row) => row.blocks)).toEqual([
      ["today"],
      ["revenue", "attention"],
      ["content", "finance", "team"],
      ["events"],
    ]);
    expect(rowsOf(DEFAULT_DASHBOARD_ORDER)[1].columns).toBe("minmax(0, 1.7fr) minmax(0, 1fr)");
  });

  it("adds a block a saved order lacks at the end, and drops unknown keys", () => {
    expect(resolveOrder(["attention", "today", "bogus", "events"])).toEqual([
      "attention",
      "today",
      "events",
      "revenue",
      "content",
      "finance",
      "team",
    ]);
    expect(resolveOrder([])).toEqual(DEFAULT_DASHBOARD_ORDER);
  });

  it("moves income down without leaving holes", () => {
    const rows = rowsOf(["today", "attention", "content", "events", "revenue"]);
    expect(rows.map((row) => row.blocks)).toEqual([
      ["today"],
      ["attention", "content"],
      ["events"],
      ["revenue"],
    ]);
    expect(rows[3].columns).toBe("minmax(0, 1fr)");
  });
});
