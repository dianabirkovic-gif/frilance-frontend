import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PortalPost } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PostSaveActions } from "./PostSaveActions";

const post: PortalPost = {
  id: "p1",
  date: "2027-01-05",
  type: "CAROUSEL",
  title: "Новорічна карусель",
  status: "READY",
  platforms: ["INSTAGRAM"],
  caption: "Святкуємо разом!",
  clientDecision: null,
  clientComment: null,
  media: [
    { id: "m1", kind: "IMAGE", name: "slide-1.jpg" },
    { id: "m2", kind: "VIDEO", name: "reels.mp4" },
  ],
};

function renderActions(p: PortalPost = post) {
  return render(
    <LocaleProvider>
      <PostSaveActions post={p} token="tok" />
    </LocaleProvider>,
  );
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  // The server sends each file with its own type, as the media endpoint does.
  fetchMock.mockImplementation(
    async (url: string) =>
      new Response("bytes of " + url, {
        headers: { "Content-Type": url.endsWith("m2") ? "video/mp4" : "image/jpeg" },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  // @ts-expect-error test cleanup of optional browser APIs
  delete navigator.canShare;
  // @ts-expect-error test cleanup of optional browser APIs
  delete navigator.share;
});

describe("PostSaveActions", () => {
  it("hands every original file of the post to the phone's share sheet, with its own name", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { canShare: () => true, share });
    renderActions();

    fireEvent.click(screen.getByRole("button", { name: uk.clientPortal.save.button }));

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    const files = share.mock.calls[0][0].files as File[];
    expect(files.map((file) => file.name)).toEqual(["slide-1.jpg", "reels.mp4"]);
    expect(files[1].type).toBe("video/mp4");
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      expect.stringContaining("/portal/tok/media/m1"),
      expect.stringContaining("/portal/tok/media/m2"),
    ]);
    expect(
      await screen.findByRole("button", { name: uk.clientPortal.save.done }),
    ).toBeInTheDocument();
  });

  it("asks for a second tap when the phone refuses the sheet after a long download, without fetching again", async () => {
    const refused = new DOMException("needs a tap", "NotAllowedError");
    const share = vi.fn().mockRejectedValueOnce(refused).mockResolvedValue(undefined);
    Object.assign(navigator, { canShare: () => true, share });
    renderActions();

    fireEvent.click(screen.getByRole("button", { name: uk.clientPortal.save.button }));
    const again = await screen.findByRole("button", { name: uk.clientPortal.save.again });
    fireEvent.click(again);

    await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("downloads the files where the browser can't share them", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }),
    );
    renderActions();

    fireEvent.click(screen.getByRole("button", { name: uk.clientPortal.save.button }));

    await waitFor(() => expect(click).toHaveBeenCalledTimes(2));
    click.mockRestore();
  });

  it("copies the post text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderActions();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: uk.clientPortal.save.copyText }));
    });

    expect(writeText).toHaveBeenCalledWith("Святкуємо разом!");
    expect(screen.getByRole("button", { name: uk.clientPortal.save.copied })).toBeInTheDocument();
  });

  it("shows nothing for a post with no files and no text", () => {
    const { container } = renderActions({ ...post, media: [], caption: null });
    expect(container).toBeEmptyDOMElement();
  });
});
