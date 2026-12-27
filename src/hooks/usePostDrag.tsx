import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Post } from "../api/contentPlan";

/** How far a mouse moves with the button held before it counts as a drag, not a click. */
const MOUSE_THRESHOLD = 6;
/** How long a finger rests on a post before it lifts it (Diana, Dec 27: "затиснути й перетягнути"). */
const LONG_PRESS_MS = 350;
/** A finger that moves more than this before the long press ends is scrolling, not dragging. */
const TOUCH_SLOP = 8;
/** Near the top or bottom edge the page scrolls, so a post can travel past the screen. */
const EDGE = 70;

interface Drag {
  post: Post;
  pointerId: number;
  startX: number;
  startY: number;
  active: boolean;
  touch: boolean;
  timer: number | null;
}

export interface PostDragState {
  /** The post being carried, or null. */
  dragging: Post | null;
  /** The day under the pointer, as its `data-drop-date`. */
  overDate: string | null;
  /** Where to draw the floating card. */
  pointer: { x: number; y: number } | null;
  /** Spread onto the element a post is picked up by. */
  handleProps: (post: Post) => {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onClickCapture: (event: MouseEvent<HTMLElement>) => void;
    onContextMenu: (event: MouseEvent<HTMLElement>) => void;
  };
}

/**
 * Drag and drop for the content plan, with pointer events so one code path serves a mouse and a
 * finger: a mouse picks a post up once it moves a few pixels, a finger once it has rested on the
 * post for a moment (so an ordinary swipe still scrolls). A day takes a post when its element, or
 * one inside it, carries `data-drop-date="YYYY-MM-DD"`. Dropping on the post's own day does nothing.
 */
export function usePostDrag(
  enabled: boolean,
  onMove: (post: Post, date: string) => void,
): PostDragState {
  const [dragging, setDragging] = useState<Post | null>(null);
  const [overDate, setOverDate] = useState<string | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const scrollFrame = useRef<number | null>(null);
  const lastY = useRef(0);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const stopScroll = () => {
    if (scrollFrame.current !== null) {
      cancelAnimationFrame(scrollFrame.current);
      scrollFrame.current = null;
    }
  };

  const scrollLoop = useCallback(() => {
    const y = lastY.current;
    const step = y < EDGE ? -14 : y > window.innerHeight - EDGE ? 14 : 0;
    if (step !== 0) window.scrollBy(0, step);
    scrollFrame.current = requestAnimationFrame(scrollLoop);
  }, []);

  const dateAt = (x: number, y: number): string | null => {
    const element = document.elementFromPoint(x, y);
    const target = element?.closest<HTMLElement>("[data-drop-date]");
    return target?.dataset.dropDate ?? null;
  };

  const activate = useCallback(
    (current: Drag, x: number, y: number) => {
      current.active = true;
      suppressClick.current = true;
      setDragging(current.post);
      setPointer({ x, y });
      setOverDate(dateAt(x, y));
      lastY.current = y;
      if (current.touch) navigator.vibrate?.(15);
      scrollFrame.current = requestAnimationFrame(scrollLoop);
    },
    [scrollLoop],
  );

  const finish = useCallback(() => {
    const current = drag.current;
    if (current?.timer !== null && current?.timer !== undefined) window.clearTimeout(current.timer);
    drag.current = null;
    stopScroll();
    setDragging(null);
    setOverDate(null);
    setPointer(null);
    // The click that ends a mouse drag lands after pointerup; let it be swallowed, then clear.
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
  }, []);

  useEffect(() => {
    const move = (event: globalThis.PointerEvent) => {
      const current = drag.current;
      if (!current || event.pointerId !== current.pointerId) return;
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (!current.active) {
        if (current.touch) {
          if (Math.hypot(dx, dy) > TOUCH_SLOP) finish();
        } else if (Math.hypot(dx, dy) > MOUSE_THRESHOLD) {
          activate(current, event.clientX, event.clientY);
        }
        return;
      }
      lastY.current = event.clientY;
      setPointer({ x: event.clientX, y: event.clientY });
      setOverDate(dateAt(event.clientX, event.clientY));
    };
    const up = (event: globalThis.PointerEvent) => {
      const current = drag.current;
      if (!current || event.pointerId !== current.pointerId) return;
      if (current.active) {
        const date = dateAt(event.clientX, event.clientY);
        if (date && date !== current.post.scheduledDate) onMoveRef.current(current.post, date);
      }
      finish();
    };
    const cancel = (event: globalThis.PointerEvent) => {
      if (drag.current && event.pointerId === drag.current.pointerId) finish();
    };
    // Once a finger has lifted a post, the page must not scroll under it.
    const touchMove = (event: TouchEvent) => {
      if (drag.current?.active) event.preventDefault();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && drag.current) finish();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("keydown", key);
      stopScroll();
    };
  }, [activate, finish]);

  const handleProps = (post: Post) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!enabled || drag.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      // The status chip, stars and delete button keep their own clicks.
      const target = event.target as HTMLElement;
      if (target.closest("[data-no-drag]")) return;
      const touch = event.pointerType !== "mouse";
      const current: Drag = {
        post,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        touch,
        timer: null,
      };
      drag.current = current;
      if (touch) {
        current.timer = window.setTimeout(() => {
          current.timer = null;
          if (drag.current === current) activate(current, current.startX, current.startY);
        }, LONG_PRESS_MS);
      }
    },
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (suppressClick.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      // A long press would otherwise open the phone's menu over the post.
      if (enabled && drag.current) event.preventDefault();
    },
  });

  return { dragging, overDate, pointer, handleProps };
}
