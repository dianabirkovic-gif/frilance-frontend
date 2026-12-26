import { describe, expect, it } from "vitest";
import { visibleMobileTrailingTabItems } from "./navItems";

describe("the tab after the centre button", () => {
  const all = () => true;

  it("is Фінанси on the site", () => {
    expect(visibleMobileTrailingTabItems(all, true).map((item) => item.path)).toEqual(["/finance"]);
  });

  it("is the content plan in the iPhone app", () => {
    expect(visibleMobileTrailingTabItems(all, true, true).map((item) => item.path)).toEqual(["/content"]);
  });

  it("hides the content plan from a member without that section", () => {
    expect(visibleMobileTrailingTabItems((section) => section !== "CONTENT", true, true)).toEqual([]);
  });
});
