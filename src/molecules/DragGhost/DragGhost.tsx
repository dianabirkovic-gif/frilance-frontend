import { createPortal } from "react-dom";
import type { PostDragState } from "../../hooks/usePostDrag";
import { useLocale } from "../../i18n/useLocale";
import styles from "./DragGhost.module.css";

/** The card that follows the pointer while a post is carried to another day. */
export function DragGhost({ drag }: { drag: PostDragState }) {
  const { t } = useLocale();
  if (!drag.dragging || !drag.pointer) return null;
  return createPortal(
    <div className={styles.ghost} style={{ left: drag.pointer.x, top: drag.pointer.y }} aria-hidden>
      <span className={styles.type}>{t.postType[drag.dragging.type]}</span>
      <span className={styles.title}>{drag.dragging.title}</span>
    </div>,
    document.body,
  );
}
