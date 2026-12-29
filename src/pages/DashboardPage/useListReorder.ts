import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const LONG_PRESS_MS = 350;
const MOUSE_START_PX = 6;
const TOUCH_SLOP = 8;

interface DragState {
  index: number;
  pointerId: number;
  startX: number;
  startY: number;
  touch: boolean;
  active: boolean;
  timer?: number;
}

/**
 * Hold an item and drag it up or down a short vertical list (Diana, Dec 29: «рухати
 * ячейки» like the content plan). Mouse: starts after a few pixels. Finger: hold
 * for a moment first, so a plain swipe still scrolls the page. Escape cancels.
 */
export function useListReorder<T>(items: T[], onChange: (next: T[]) => void) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const drag = useRef<DragState | null>(null);
  const latest = useRef({ items, onChange });
  latest.current = { items, onChange };
  const [dragging, setDragging] = useState<{ index: number; offset: number } | null>(null);

  useEffect(() => {
    function finish() {
      const state = drag.current;
      if (state?.timer) window.clearTimeout(state.timer);
      drag.current = null;
      setDragging(null);
    }

    function move(event: PointerEvent) {
      const state = drag.current;
      if (!state || event.pointerId !== state.pointerId) return;
      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;
      if (!state.active) {
        if (state.touch) {
          if (Math.hypot(dx, dy) > TOUCH_SLOP) finish();
          return;
        }
        if (Math.hypot(dx, dy) < MOUSE_START_PX) return;
        state.active = true;
      }
      // Swap with a neighbour once the pointer passes its middle.
      const { items: list, onChange: change } = latest.current;
      const y = event.clientY;
      const neighbourAbove = refs.current[state.index - 1];
      const neighbourBelow = refs.current[state.index + 1];
      if (neighbourBelow) {
        const rect = neighbourBelow.getBoundingClientRect();
        if (y > rect.top + rect.height / 2) {
          const next = [...list];
          [next[state.index], next[state.index + 1]] = [next[state.index + 1], next[state.index]];
          state.index += 1;
          state.startY += rect.height + 6;
          change(next);
        }
      }
      if (neighbourAbove) {
        const rect = neighbourAbove.getBoundingClientRect();
        if (y < rect.top + rect.height / 2) {
          const next = [...list];
          [next[state.index], next[state.index - 1]] = [next[state.index - 1], next[state.index]];
          state.index -= 1;
          state.startY -= rect.height + 6;
          change(next);
        }
      }
      setDragging({ index: state.index, offset: event.clientY - state.startY });
    }

    function up(event: PointerEvent) {
      if (drag.current && event.pointerId === drag.current.pointerId) finish();
    }

    function touchMove(event: TouchEvent) {
      // Once a held item is moving, the finger moves the item, not the page.
      if (drag.current?.active) event.preventDefault();
    }

    function key(event: KeyboardEvent) {
      if (event.key === "Escape") finish();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("keydown", key);
      if (drag.current?.timer) window.clearTimeout(drag.current.timer);
    };
  }, []);

  function itemProps(index: number) {
    return {
      ref: (element: HTMLElement | null) => {
        refs.current[index] = element;
      },
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        // The ↑ ↓ buttons keep working as buttons.
        if ((event.target as HTMLElement).closest("button")) return;
        const touch = event.pointerType !== "mouse";
        const state: DragState = {
          index,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          touch,
          active: false,
        };
        if (touch) {
          state.timer = window.setTimeout(() => {
            if (drag.current !== state) return;
            state.active = true;
            setDragging({ index: state.index, offset: 0 });
            navigator.vibrate?.(10);
          }, LONG_PRESS_MS);
        }
        drag.current = state;
      },
      onContextMenu: (event: ReactMouseEvent) => {
        // A long press on a phone would otherwise open the text menu.
        if (drag.current) event.preventDefault();
      },
    };
  }

  return { itemProps, dragging };
}
