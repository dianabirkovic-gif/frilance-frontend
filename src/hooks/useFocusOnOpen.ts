import { useEffect, useRef } from "react";

/**
 * Focuses a drawer's first field each time the drawer opens. The drawers stay mounted while
 * closed (they slide in and out), so a plain `autoFocus` fired once on page load instead: it
 * focused a hidden field, scrolled the page towards it and, in the iPhone app, opened the
 * keyboard on the content plan and the client list before anyone tapped anything.
 * `preventScroll` keeps the page still while the drawer slides in.
 */
export function useFocusOnOpen<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (open) ref.current?.focus({ preventScroll: true });
  }, [open]);
  return ref;
}
