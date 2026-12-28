import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.resetModules();
  vi.doUnmock("../../config/platform");
  vi.doUnmock("./nativeShare");
});

describe("saveFile", () => {
  it("downloads in the browser on the site", async () => {
    vi.doMock("../../config/platform", () => ({ IS_NATIVE_APP: false }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    URL.createObjectURL = vi.fn(() => "blob:x");
    const { saveFile } = await import("./saveFile");
    await saveFile(new Blob(["%PDF"], { type: "application/pdf" }), "plan.pdf");
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  it("opens the share sheet in the iPhone app, never a download link", async () => {
    vi.doMock("../../config/platform", () => ({ IS_NATIVE_APP: true }));
    const shareFilesNatively = vi.fn().mockResolvedValue(undefined);
    vi.doMock("./nativeShare", () => ({ shareFilesNatively }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const { saveFile } = await import("./saveFile");
    await saveFile(new Blob(["%PDF"], { type: "application/pdf" }), "plan.pdf", "Контент-план");
    expect(shareFilesNatively).toHaveBeenCalledWith([expect.objectContaining({ name: "plan.pdf" })], "Контент-план");
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});
