import { describe, expect, it } from "vitest";
import { autoMapSales, buildSalesRows, findSalesTable } from "./salesImport";

describe("sales import", () => {
  it("counts each order row as one sale and adds up the day", () => {
    const table = findSalesTable([
      ["Номер", "Дата", "Клієнт", "Сума"],
      ["1", "17.12.2026", "Олена", "1 250,00"],
      ["2", "17.12.2026", "Ігор", "750"],
      ["3", "18.12.2026", "Марта", "300"],
      ["", "Усього", "", "2300"],
    ])!;
    const result = buildSalesRows(table, autoMapSales(table.headers), "auto");
    expect(result.rows).toEqual([
      { periodFrom: "2026-12-17", periodTo: "2026-12-17", sales: 2, revenue: 2000 },
      { periodFrom: "2026-12-18", periodTo: "2026-12-18", sales: 1, revenue: 300 },
    ]);
    expect(result.skipped).toBe(1);
  });

  it("takes the count from a daily summary when the file has one", () => {
    const table = findSalesTable([
      ["Date", "Orders", "Total"],
      ["2026-12-17", "95", "28500"],
    ])!;
    const mapping = autoMapSales(table.headers);
    expect(mapping.count).toBe(1);
    expect(buildSalesRows(table, mapping, "auto").rows).toEqual([
      { periodFrom: "2026-12-17", periodTo: "2026-12-17", sales: 95, revenue: 28500 },
    ]);
  });

  it("reports a line with a figure that is not a number", () => {
    const table = findSalesTable([
      ["Дата", "Сума"],
      ["17.12.2026", "abc"],
    ])!;
    expect(buildSalesRows(table, autoMapSales(table.headers), "auto").problemLines).toEqual([2]);
  });
});
