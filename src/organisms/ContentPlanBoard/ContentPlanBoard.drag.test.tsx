import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Post } from "../../api/contentPlan";
import { usePostDrag } from "../../hooks/usePostDrag";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { buildWeekDays } from "../../utils/calendarDays";
import { ContentPlanBoard } from "./ContentPlanBoard";

// jsdom has no PointerEvent; a MouseEvent with the pointer fields is enough for the hook.
beforeAll(() => {
  if (!("PointerEvent" in window)) {
    class PointerEventPolyfill extends MouseEvent {
      pointerId: number;
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
        this.pointerType = init.pointerType ?? "mouse";
      }
    }
    Object.assign(window, { PointerEvent: PointerEventPolyfill });
  }
});

afterEach(() => {
  vi.useRealTimers();
});

const post: Post = {
  id: "post-1",
  clientId: "client-1",
  clientName: "MUSE'23",
  type: "REELS",
  title: "Reels про догляд",
  scheduledDate: "2026-08-13",
  status: "DRAFT",
  rating: null,
  authorId: null,
  authorName: null,
  note: null,
  platforms: ["INSTAGRAM"],
  caption: null,
  clientDecision: null,
  clientComment: null,
  clientDecidedAt: null,
  media: [],
};

function Harness({
  onMove,
  onEdit,
}: {
  onMove: (post: Post, date: string) => void;
  onEdit: () => void;
}) {
  const drag = usePostDrag(true, onMove);
  return (
    <LocaleProvider>
      <ContentPlanBoard
        days={buildWeekDays("2026-08-10", [post], new Date(2026, 7, 13))}
        variant="week"
        canEdit
        showClientName={false}
        onAddPost={vi.fn()}
        onEditPost={onEdit}
        onCycleStatus={vi.fn()}
        onRatePost={vi.fn()}
        onDeletePost={vi.fn()}
        drag={drag}
      />
    </LocaleProvider>
  );
}

function pointer(type: string, x: number, y: number, pointerType = "mouse") {
  return new window.PointerEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
    pointerId: 7,
    pointerType,
  });
}

function dayColumn(date: string) {
  return document.querySelectorAll(`[data-drop-date="${date}"]`)[0] as HTMLElement;
}

describe("ContentPlanBoard drag and drop", () => {
  it("moves a post to the day it is dropped on and doesn't open it", () => {
    const onMove = vi.fn();
    const onEdit = vi.fn();
    render(<Harness onMove={onMove} onEdit={onEdit} />);
    document.elementFromPoint = vi.fn(() => dayColumn("2026-08-15"));

    const card = screen.getAllByText("Reels про догляд")[0];
    fireEvent(card, pointer("pointerdown", 10, 310));
    act(() => {
      window.dispatchEvent(pointer("pointermove", 60, 340));
    });
    act(() => {
      window.dispatchEvent(pointer("pointerup", 60, 340));
    });
    fireEvent.click(card);

    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ id: "post-1" }), "2026-08-15");
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("lifts a post on a phone only after a long press", () => {
    vi.useFakeTimers();
    const onMove = vi.fn();
    render(<Harness onMove={onMove} onEdit={vi.fn()} />);
    document.elementFromPoint = vi.fn(() => dayColumn("2026-08-11"));
    const card = screen.getAllByText("Reels про догляд")[0];

    // A quick swipe scrolls: nothing moves.
    fireEvent(card, pointer("pointerdown", 10, 310, "touch"));
    act(() => {
      window.dispatchEvent(pointer("pointermove", 10, 360, "touch"));
      window.dispatchEvent(pointer("pointerup", 10, 360, "touch"));
    });
    expect(onMove).not.toHaveBeenCalled();

    // Held, then dragged: it moves.
    fireEvent(card, pointer("pointerdown", 10, 310, "touch"));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    act(() => {
      window.dispatchEvent(pointer("pointermove", 10, 380, "touch"));
      window.dispatchEvent(pointer("pointerup", 10, 380, "touch"));
    });
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ id: "post-1" }), "2026-08-11");
  });

  it("does nothing when the post is dropped back on its own day", () => {
    const onMove = vi.fn();
    render(<Harness onMove={onMove} onEdit={vi.fn()} />);
    document.elementFromPoint = vi.fn(() => dayColumn("2026-08-13"));
    const card = screen.getAllByText("Reels про догляд")[0];
    fireEvent(card, pointer("pointerdown", 10, 310));
    act(() => {
      window.dispatchEvent(pointer("pointermove", 60, 340));
      window.dispatchEvent(pointer("pointerup", 60, 340));
    });
    expect(onMove).not.toHaveBeenCalled();
  });
});
