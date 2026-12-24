import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./LoadBar.module.css";

/**
 * How many clients a person has against their norm (Diana, Dec 24). The mark in the middle is the
 * norm: below it the bar is yellow (room for more), at it green, past it red. Without a norm there is
 * nothing to measure against, so only the count shows.
 */
export function LoadBar({
  count,
  norm,
  compact = false,
}: {
  count: number;
  norm: number | null | undefined;
  compact?: boolean;
}) {
  const { t } = useLocale();
  const copy = t.loadBar;
  if (!norm || norm <= 0) {
    return (
      <span className={styles.text} title={copy.noNormHint}>
        {interpolate(copy.countTemplate, { count })}
      </span>
    );
  }
  const state = count < norm ? "under" : count === norm ? "even" : "over";
  const width = Math.min(count / norm, 2) * 50;
  const label = interpolate(copy.ofNormTemplate, { count, norm });
  return (
    <span
      className={compact ? `${styles.wrap} ${styles.compact}` : styles.wrap}
      title={copy.state[state]}
    >
      <span className={styles.track} role="img" aria-label={`${label}. ${copy.state[state]}`}>
        <span className={`${styles.fill} ${styles[state]}`} style={{ width: `${width}%` }} />
        <span className={styles.mark} />
      </span>
      <span className={styles.text}>{label}</span>
    </span>
  );
}
