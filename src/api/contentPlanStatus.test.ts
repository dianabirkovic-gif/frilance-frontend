import { describe, expect, it } from "vitest";
import { canSendToClient, nextPostStatus, postStatusOrder } from "./contentPlan";

describe("post statuses with the agency check", () => {
  const off = { enabled: false, canCheck: [] };
  const smm = { enabled: true, canCheck: [] };
  const pm = { enabled: true, canCheck: ["REELS" as const, "POST" as const] };

  it("has no check step without the agency check", () => {
    expect(postStatusOrder(off)).toEqual(["DRAFT", "REVIEW", "READY", "PUBLISHED"]);
    expect(postStatusOrder(null)).toEqual(["DRAFT", "REVIEW", "READY", "PUBLISHED"]);
    expect(nextPostStatus("DRAFT", off, "REELS")).toBe("REVIEW");
    expect(canSendToClient(off, "STORIES")).toBe(true);
  });

  it("sends content to the check first, and only a checker moves it on", () => {
    expect(nextPostStatus("DRAFT", smm, "REELS")).toBe("CHECK");
    expect(nextPostStatus("CHECK", smm, "REELS")).toBe("CHECK");
    expect(nextPostStatus("CHECK", pm, "REELS")).toBe("REVIEW");
    expect(nextPostStatus("CHECK", pm, "STORIES")).toBe("CHECK");
    expect(canSendToClient(pm, "POST")).toBe(true);
    expect(canSendToClient(smm, "POST")).toBe(false);
  });
});
