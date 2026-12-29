import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { DashboardOrderEditor } from "./DashboardOrderEditor";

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

const copy = uk.dashboardPage.order;
const ROW = 50;

function renderEditor(onSave = vi.fn()) {
  render(
    <LocaleProvider>
      <DashboardOrderEditor
        visible={["today", "revenue", "attention"]}
        saving={false}
        error={false}
        onSave={onSave}
        onCancel={vi.fn()}
      />
    </LocaleProvider>,
  );
  const rows = () => Array.from(document.querySelectorAll("li"));
  // jsdom lays nothing out: give each row a place, 50px apart, by its current position.
  for (const li of rows()) {
    li.getBoundingClientRect = () => {
      const top = rows().indexOf(li) * ROW;
      return {
        top,
        bottom: top + 44,
        height: 44,
        left: 0,
        right: 300,
        width: 300,
        x: 0,
        y: top,
        toJSON: () => ({}),
      };
    };
  }
  const names = () => rows().map((li) => li.querySelector("span:nth-child(2)")?.textContent);
  return { rows, names, onSave };
}

describe("DashboardOrderEditor", () => {
  it("moves a block by dragging it with the mouse", () => {
    const { rows, names, onSave } = renderEditor();
    expect(names()).toEqual([copy.blocks.today, copy.blocks.revenue, copy.blocks.attention]);

    fireEvent.pointerDown(rows()[0], {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 10,
      clientY: 20,
    });
    fireEvent.pointerMove(window, { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 40 });
    fireEvent.pointerMove(window, { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 80 });
    fireEvent.pointerUp(window, { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 80 });

    expect(names()).toEqual([copy.blocks.revenue, copy.blocks.today, copy.blocks.attention]);
    fireEvent.click(screen.getByRole("button", { name: copy.save }));
    expect(onSave).toHaveBeenCalledWith(["revenue", "today", "attention"]);
  });

  it("on a phone, a swipe without holding scrolls and moves nothing; a hold then drag moves", () => {
    vi.useFakeTimers();
    try {
      const { rows, names } = renderEditor();

      fireEvent.pointerDown(rows()[0], {
        pointerId: 2,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });
      fireEvent.pointerMove(window, {
        pointerId: 2,
        pointerType: "touch",
        clientX: 10,
        clientY: 90,
      });
      act(() => vi.advanceTimersByTime(400));
      fireEvent.pointerMove(window, {
        pointerId: 2,
        pointerType: "touch",
        clientX: 10,
        clientY: 130,
      });
      fireEvent.pointerUp(window, { pointerId: 2, pointerType: "touch" });
      expect(names()[0]).toBe(copy.blocks.today);

      fireEvent.pointerDown(rows()[0], {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });
      act(() => vi.advanceTimersByTime(400));
      fireEvent.pointerMove(window, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 80,
      });
      fireEvent.pointerMove(window, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 130,
      });
      fireEvent.pointerUp(window, { pointerId: 3, pointerType: "touch" });
      expect(names()).toEqual([copy.blocks.revenue, copy.blocks.attention, copy.blocks.today]);
    } finally {
      vi.useRealTimers();
    }
  });
});
