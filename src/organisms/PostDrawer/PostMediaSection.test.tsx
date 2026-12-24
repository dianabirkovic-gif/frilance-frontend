import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { deletePostMedia, getPostMediaContent, uploadPostMedia, type PostMedia } from "../../api/contentPlan";
import { interpolate } from "../../i18n/interpolate";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PostMediaSection } from "./PostMediaSection";

vi.mock("../../api/contentPlan", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/contentPlan")>()),
  uploadPostMedia: vi.fn(),
  deletePostMedia: vi.fn(),
  getPostMediaContent: vi.fn(),
}));

const uploadMock = vi.mocked(uploadPostMedia);
const deleteMock = vi.mocked(deletePostMedia);
const contentMock = vi.mocked(getPostMediaContent);

const photo: PostMedia = { id: "m1", kind: "IMAGE", name: "menu.jpg", contentType: "image/jpeg", sizeBytes: 2048 };
const clip: PostMedia = { id: "m2", kind: "VIDEO", name: "reel.mp4", contentType: "video/mp4", sizeBytes: 4096 };

function renderSection(props: Partial<Parameters<typeof PostMediaSection>[0]> = {}) {
  const onChanged = vi.fn();
  render(
    <LocaleProvider>
      <PostMediaSection postId="post-1" initialMedia={[]} onChanged={onChanged} {...props} />
    </LocaleProvider>,
  );
  return { onChanged };
}

function pick(files: File[]) {
  fireEvent.change(screen.getByTestId("post-media-input"), { target: { files } });
}

describe("PostMediaSection", () => {
  beforeEach(() => {
    uploadMock.mockReset();
    deleteMock.mockReset();
    contentMock.mockReset();
    contentMock.mockResolvedValue(new Blob(["x"], { type: "image/jpeg" }));
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks to save a new post before adding files", () => {
    renderSection({ postId: null });
    expect(screen.getByText(uk.postDrawer.media.saveFirst)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: uk.postDrawer.media.add })).not.toBeInTheDocument();
  });

  it("on a new post, saves the post with the first file and puts the file on it", async () => {
    uploadMock.mockResolvedValue(photo);
    const ensurePostId = vi.fn().mockResolvedValue("new-post");
    renderSection({ postId: null, ensurePostId });
    expect(screen.getByText(uk.postDrawer.media.newPostHint)).toBeInTheDocument();

    pick([new File(["data"], "menu.jpg", { type: "image/jpeg" })]);

    expect(await screen.findByRole("img", { name: "menu.jpg" })).toBeInTheDocument();
    expect(ensurePostId).toHaveBeenCalledTimes(1);
    expect(uploadMock).toHaveBeenCalledWith("new-post", expect.any(File));
    expect(contentMock).toHaveBeenCalledWith("new-post", "m1");
  });

  it("uploads nothing when the new post could not be saved", async () => {
    const ensurePostId = vi.fn().mockResolvedValue(null);
    renderSection({ postId: null, ensurePostId });

    pick([new File(["data"], "menu.jpg", { type: "image/jpeg" })]);

    await waitFor(() => expect(ensurePostId).toHaveBeenCalled());
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("shows images at once and loads a video only on play", async () => {
    renderSection({ initialMedia: [photo, clip] });
    expect(await screen.findByRole("img", { name: "menu.jpg" })).toHaveAttribute("src", "blob:preview");
    expect(contentMock).toHaveBeenCalledTimes(1);
    expect(contentMock).toHaveBeenCalledWith("post-1", "m1");

    fireEvent.click(screen.getByRole("button", { name: uk.postDrawer.media.play }));
    await waitFor(() => expect(contentMock).toHaveBeenCalledWith("post-1", "m2"));
  });

  it("uploads a picked file and shows it", async () => {
    uploadMock.mockResolvedValue(photo);
    const { onChanged } = renderSection();

    pick([new File(["data"], "menu.jpg", { type: "image/jpeg" })]);

    expect(await screen.findByRole("img", { name: "menu.jpg" })).toBeInTheDocument();
    expect(uploadMock).toHaveBeenCalledWith("post-1", expect.any(File));
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it("refuses an unsupported or oversized file before uploading", async () => {
    renderSection();

    pick([new File(["data"], "brief.pdf", { type: "application/pdf" })]);
    expect(await screen.findByText(uk.postDrawer.media.unsupported)).toBeInTheDocument();

    const big = new File(["data"], "huge.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 11 * 1024 * 1024 });
    pick([big]);
    expect(
      await screen.findByText(interpolate(uk.postDrawer.media.tooLargeTemplate, { name: "huge.png" })),
    ).toBeInTheDocument();
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("says when the server refuses the file", async () => {
    uploadMock.mockRejectedValue(new ApiError(400, "Too many", "TOO_MANY_FILES", []));
    const { onChanged } = renderSection();

    pick([new File(["data"], "menu.jpg", { type: "image/jpeg" })]);

    expect(await screen.findByText(uk.apiError.tooManyFiles)).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("removes a file", async () => {
    deleteMock.mockResolvedValue(undefined);
    const { onChanged } = renderSection({ initialMedia: [photo] });

    fireEvent.click(
      await screen.findByRole("button", { name: interpolate(uk.postDrawer.media.removeTemplate, { name: "menu.jpg" }) }),
    );

    await waitFor(() => expect(screen.queryByRole("img", { name: "menu.jpg" })).not.toBeInTheDocument());
    expect(deleteMock).toHaveBeenCalledWith("post-1", "m1");
    expect(onChanged).toHaveBeenCalledTimes(1);
  });
});
