import type { FormEvent, ReactNode } from "react";
import { BrandMark } from "../../atoms/BrandMark/BrandMark";
import { BRAND_NAME } from "../../config/brand";
import styles from "./AuthLayout.module.css";

interface AuthLayoutProps {
  /** Screen heading under the brand. The login screen has none — the brand is its heading. */
  title?: string;
  intro?: string;
  /**
   * When given, the card *is* the form (so Enter submits from any field);
   * without it the card is a plain panel — a "link sent" or "password
   * changed" state that has nothing left to submit.
   */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** Turns off the browser's own bubbles where the page shows its own (localized) field errors. */
  noValidate?: boolean;
  children: ReactNode;
}

/**
 * Chrome for the public, signed-out screens (log in, sign up, forgot / reset
 * password): a centred card with the brand on top. Owns no copy or data —
 * each page fills it with its own fields and links. The invite-claim screen
 * still carries its own copy of this markup and can move onto it later.
 */
export function AuthLayout({ title, intro, onSubmit, noValidate, children }: AuthLayoutProps) {
  const content = (
    <>
      <div className={styles.brand}>
        <BrandMark size={32} className={styles.brandMark} />
        <div className={styles.brandName}>{BRAND_NAME}</div>
      </div>
      {title && <h1 className={styles.title}>{title}</h1>}
      {intro && <p className={styles.intro}>{intro}</p>}
      {children}
    </>
  );

  return (
    <div className={styles.page}>
      {onSubmit ? (
        <form className={styles.card} onSubmit={onSubmit} noValidate={noValidate}>
          {content}
        </form>
      ) : (
        <div className={styles.card}>{content}</div>
      )}
    </div>
  );
}
