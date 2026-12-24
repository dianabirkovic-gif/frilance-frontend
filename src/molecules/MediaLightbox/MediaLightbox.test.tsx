import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { MediaLightbox, type LightboxItem } from "./MediaLightbox";

const items: LightboxItem[] = [
  { url: "/a.jpg", kind: "IMAGE", name: "slide-1.jpg" },
  { url: "/b.mp4", kind: "VIDEO", name: "reels.mp4" },
];

function renderBox(index: number | null, onIndex = vi.fn(), onClose = vi.fn()) {
  render(
    <LocaleProvider>
      <MediaLightbox items={items} index={index} onIndex={onIndex} onClose={onClose} />
    </LocaleProvider>,
  );
  return { onIndex, onClose };
}

describe("MediaLightbox", () => {
  it("shows the photo on the page, steps to the video and closes", () => {
    const { onIndex, onClose } = renderBox(0);
    expect(screen.getByRole("img", { name: "slide-1.jpg" })).toHaveAttribute("src", "/a.jpg");
    expect(screen.getByText("1 з 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: uk.mediaLightbox.prev })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: uk.mediaLightbox.next }));
    expect(onIndex).toHaveBeenCalledWith(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("plays a video right there", () => {
    renderBox(1);
    expect(screen.getByRole("dialog").querySelector("video")).toHaveAttribute("src", "/b.mp4");
  });

  it("shows nothing when closed", () => {
    renderBox(null);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
