import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const LONG_PRESS_MS = 400;
const MOUSE_START_PX = 6;
const TOUCH_SLOP = 8;

/** What a press may start a drag from: the handle only (a mouse on a full block), or anywhere. */
export type DragFrom = "anywhere" | "handle";

interface DragState {
  index: number;
  pointerId: number;
  startX: number;
  startY: number;
  touch: boolean;
  active: boolean;
  offset: number;
  timer?: number;
  /** The element pressed: a finger's touchmove keeps going to it even if it is hidden meanwhile. */
  target: EventTarget;
}

const INTERACTIVE = "button, a, input, select, textarea, label, [data-no-drag]";

/**
 * Hold a block and drag it up or down (Diana, Dec 29: «хочу тягати блоки»).
 * Mouse: from the handle, after a few pixels. Finger: hold for a moment anywhere
 * that isn't a button or a link, so a plain swipe still scrolls the page.
 * `onActivate` runs as a drag starts (the page folds its blocks into short cards
 * then); the moved block follows the pointer and swaps with a neighbour once the
 * pointer passes that neighbour's middle. Escape cancels the drag.
 */
export function useListReorder<T>(
  items: T[],
  onChange: (next: T[]) => void,
  onActivate?: () => void,
) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const drag = useRef<DragState | null>(null);
  const latest = useRef({ items, onChange, onActivate });
  latest.current = { items, onChange, onActivate };
  const [dragging, setDragging] = useState<{ index: number; offset: number } | null>(null);
  const preventScrollRef = useRef<((event: Event) => void) | null>(null);
  const activateRef = useRef<((state: DragState) => void) | null>(null);

  useEffect(() => {
    function preventScroll(event: Event) {
      // Once a held block is moving, the finger moves the block, not the page.
      if (drag.current?.active) event.preventDefault();
    }

    function finish() {
      const state = drag.current;
      if (!state) return;
      if (state.timer) window.clearTimeout(state.timer);
      state.target.removeEventListener("touchmove", preventScroll);
      drag.current = null;
      setDragging(null);
    }

    function activate(state: DragState) {
      state.active = true;
      latest.current.onActivate?.();
      setDragging({ index: state.index, offset: 0 });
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
        activate(state);
        return;
      }
      const element = refs.current[state.index];
      if (!element) return;
      // Where the block sits with no drag: measured each time, since the layout may just have changed.
      const rect = element.getBoundingClientRect();
      const restMid = rect.top - state.offset + rect.height / 2;
      const y = event.clientY;
      const { items: list, onChange: change } = latest.current;
      const below = refs.current[state.index + 1];
      const above = refs.current[state.index - 1];
      let target = state.index;
      if (below) {
        const next = below.getBoundingClientRect();
        if (y > next.top + next.height / 2) target = state.index + 1;
      }
      if (target === state.index && above) {
        const prev = above.getBoundingClientRect();
        if (y < prev.top + prev.height / 2) target = state.index - 1;
      }
      const changed = target !== state.index;
      if (changed) {
        const next = [...list];
        [next[state.index], next[target]] = [next[target], next[state.index]];
        state.index = target;
        change(next);
      }
      // After a swap the block moves in the next render; keep the offset until then.
      if (!changed) state.offset = y - restMid;
      setDragging({ index: state.index, offset: state.offset });
    }

    function up(event: PointerEvent) {
      if (drag.current && event.pointerId === drag.current.pointerId) finish();
    }

    function key(event: KeyboardEvent) {
      if (event.key === "Escape") finish();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", key);
    preventScrollRef.current = preventScroll;
    activateRef.current = activate;
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", key);
      finish();
    };
  }, []);

  function itemProps(index: number, from: DragFrom = "anywhere") {
    return {
      ref: (element: HTMLElement | null) => {
        refs.current[index] = element;
      },
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        const target = event.target as HTMLElement;
        const onHandle = Boolean(target.closest("[data-drag-handle]"));
        const touch = event.pointerType !== "mouse";
        if (!onHandle && target.closest(INTERACTIVE)) return;
        if (!touch && from === "handle" && !onHandle) return;
        const state: DragState = {
          index,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          touch,
          active: false,
          offset: 0,
          target,
        };
        if (touch) {
          // On iPhone a finger's touchmove keeps going to the element first touched, even once it is
          // hidden and so no longer reaches the window: hold the page still from there too.
          const stop = preventScrollRef.current;
          if (stop) target.addEventListener("touchmove", stop, { passive: false });
          state.timer = window.setTimeout(() => {
            if (drag.current !== state) return;
            activateRef.current?.(state);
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
