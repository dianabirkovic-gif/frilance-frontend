import { describe, expect, it } from "vitest";
import { pluralForm, type PluralForms } from "./plural";

const UK_DAYS: PluralForms = { one: "день", few: "дні", many: "днів", other: "дня" };
const EN_DAYS: PluralForms = { one: "day", few: "days", many: "days", other: "days" };

describe("pluralForm", () => {
  it("follows Ukrainian one / few / many", () => {
    expect(pluralForm(1, UK_DAYS, "uk")).toBe("день");
    expect(pluralForm(21, UK_DAYS, "uk")).toBe("день");
    expect(pluralForm(2, UK_DAYS, "uk")).toBe("дні");
    expect(pluralForm(4, UK_DAYS, "uk")).toBe("дні");
    expect(pluralForm(5, UK_DAYS, "uk")).toBe("днів");
    expect(pluralForm(11, UK_DAYS, "uk")).toBe("днів");
    expect(pluralForm(14, UK_DAYS, "uk")).toBe("днів");
    expect(pluralForm(0, UK_DAYS, "uk")).toBe("днів");
  });

  it("follows English one / other", () => {
    expect(pluralForm(1, EN_DAYS, "en")).toBe("day");
    expect(pluralForm(14, EN_DAYS, "en")).toBe("days");
  });
});
