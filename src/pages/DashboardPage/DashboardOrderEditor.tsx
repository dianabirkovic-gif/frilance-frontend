import { useState } from "react";
import { DEFAULT_DASHBOARD_ORDER, type DashboardBlock } from "../../api/dashboardOrder";
import { useLocale } from "../../i18n/useLocale";
import styles from "./DashboardPage.module.css";

/**
 * «Змінити порядок»: the blocks this person sees, each with ↑ and ↓. Buttons rather than dragging,
 * so it works the same with a finger on a phone and with a keyboard.
 */
export function DashboardOrderEditor({
  visible,
  saving,
  error,
  onSave,
  onCancel,
}: {
  visible: DashboardBlock[];
  saving: boolean;
  error: boolean;
  onSave: (order: DashboardBlock[]) => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const copy = t.dashboardPage.order;
  const [order, setOrder] = useState(visible);

  function move(index: number, by: number) {
    const next = [...order];
    const [block] = next.splice(index, 1);
    next.splice(index + by, 0, block);
    setOrder(next);
  }

  return (
    <section className={styles.orderEditor} aria-label={copy.title}>
      <div>
        <strong>{copy.title}</strong>
        <p className={styles.orderHint}>{copy.hint}</p>
      </div>
      <ol className={styles.orderList}>
        {order.map((block, index) => (
          <li key={block} className={styles.orderItem}>
            <span>{copy.blocks[block]}</span>
            <span className={styles.orderButtons}>
              <button
                type="button"
                aria-label={`${copy.up}: ${copy.blocks[block]}`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`${copy.down}: ${copy.blocks[block]}`}
                disabled={index === order.length - 1}
                onClick={() => move(index, 1)}
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {error && (
        <p className={styles.orderError} role="alert">
          {copy.error}
        </p>
      )}
      <div className={styles.orderActions}>
        <button
          type="button"
          className={styles.retry}
          onClick={() =>
            setOrder(DEFAULT_DASHBOARD_ORDER.filter((block) => visible.includes(block)))
          }
        >
          {copy.reset}
        </button>
        <button type="button" className={styles.retry} onClick={onCancel}>
          {copy.cancel}
        </button>
        <button
          type="button"
          className={styles.orderSave}
          disabled={saving}
          onClick={() => onSave(order)}
        >
          {copy.save}
        </button>
      </div>
    </section>
  );
}
