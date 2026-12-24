import { useEffect } from "react";
import { CloseIcon } from "../../atoms/icons/icons";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./MediaLightbox.module.css";

export interface LightboxItem {
  url: string;
  kind: "IMAGE" | "VIDEO";
  name: string;
}

/**
 * A photo or video full screen, over the page, instead of a new tab: the same original file,
 * only shown bigger. Arrows (and ← →) step through a carousel; Esc, the cross or a tap outside
 * the picture closes it.
 */
export function MediaLightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: LightboxItem[];
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const open = index !== null && index >= 0 && index < items.length;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && index! < items.length - 1) onIndex(index! + 1);
      if (event.key === "ArrowLeft" && index! > 0) onIndex(index! - 1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, index, items.length, onClose, onIndex]);

  if (!open) return null;
  const item = items[index!];

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button type="button" className={styles.close} onClick={onClose} aria-label={t.mediaLightbox.close}>
        <CloseIcon />
      </button>
      {item.kind === "IMAGE" ? (
        <img key={item.url} className={styles.media} src={item.url} alt={item.name} />
      ) : (
        <video key={item.url} className={styles.media} src={item.url} controls autoPlay playsInline aria-label={item.name} />
      )}
      {items.length > 1 && (
        <>
          <button
            type="button"
            className={`${styles.nav} ${styles.prev}`}
            onClick={() => onIndex(index! - 1)}
            disabled={index === 0}
            aria-label={t.mediaLightbox.prev}
          >
            ‹
          </button>
          <button
            type="button"
            className={`${styles.nav} ${styles.next}`}
            onClick={() => onIndex(index! + 1)}
            disabled={index === items.length - 1}
            aria-label={t.mediaLightbox.next}
          >
            ›
          </button>
          <span className={styles.counter}>
            {interpolate(t.mediaLightbox.counterTemplate, { current: index! + 1, total: items.length })}
          </span>
        </>
      )}
    </div>
  );
}
