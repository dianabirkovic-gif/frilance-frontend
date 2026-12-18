import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { useLocale } from "../../i18n/useLocale";
import { AuthLayout } from "../../templates/AuthLayout/AuthLayout";
import { isPasswordLongEnough } from "../../utils/authValidation";
import styles from "./ResetPasswordPage.module.css";
import { useConfirmPasswordReset } from "./useConfirmPasswordReset";

type Outcome = "form" | "success" | "invalidLink";
type Field = "newPassword" | "repeatPassword";

/**
 * Landing page of the emailed reset link, `/reset-password?token=…`. Sets a
 * new password with the one-time token. The backend answers a bad, expired or
 * already-used token with one generic 400, so all three read here as "the
 * link is invalid or expired" with a way to ask for a fresh one — as does a
 * URL that arrives with no token at all. Success does not sign the user in
 * (the endpoint returns no session); it points them to the login screen.
 */
export function ResetPasswordPage() {
  const { t } = useLocale();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const confirmReset = useConfirmPasswordReset();
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome>("form");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const errors: Partial<Record<Field, string>> = {};
    if (!isPasswordLongEnough(newPassword)) {
      errors.newPassword = t.authForm.passwordTooShort;
    } else if (newPassword !== repeatPassword) {
      errors.repeatPassword = t.resetPasswordPage.mismatch;
    }
    setFieldErrors(errors);
    if (errors.newPassword || errors.repeatPassword) return;

    confirmReset.mutate(
      { token, newPassword },
      {
        onSuccess: () => setOutcome("success"),
        onError: (err) => {
          if (err instanceof ApiError && err.status === 400) {
            setOutcome("invalidLink");
          } else if (err instanceof ApiError && err.status === 429) {
            setError(t.authForm.tooManyAttempts);
          } else {
            setError(t.resetPasswordPage.genericError);
          }
        },
      },
    );
  }

  if (outcome === "success") {
    return (
      <AuthLayout title={t.resetPasswordPage.title}>
        <p className={styles.notice} role="status">
          {t.resetPasswordPage.success}
        </p>
        <Link to="/login" className={styles.submit}>
          {t.resetPasswordPage.loginLink}
        </Link>
      </AuthLayout>
    );
  }

  if (!token || outcome === "invalidLink") {
    return (
      <AuthLayout title={t.resetPasswordPage.title}>
        <div className={styles.error} role="alert">
          {t.resetPasswordPage.invalidLink}
        </div>
        <Link to="/forgot-password" className={styles.submit}>
          {t.resetPasswordPage.requestNewLink}
        </Link>
        <p className={styles.links}>
          <Link to="/login" className={styles.link}>
            {t.authForm.backToLogin}
          </Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t.resetPasswordPage.title}
      intro={t.resetPasswordPage.intro}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={styles.field}>
        <label htmlFor="reset-newPassword">{t.resetPasswordPage.newPassword}</label>
        <input
          id="reset-newPassword"
          type="password"
          value={newPassword}
          onChange={(event) => {
            setNewPassword(event.target.value);
            setFieldErrors({});
          }}
          autoComplete="new-password"
          aria-invalid={fieldErrors.newPassword ? true : undefined}
          aria-describedby={fieldErrors.newPassword ? "reset-newPassword-error" : undefined}
        />
        {fieldErrors.newPassword && (
          <span id="reset-newPassword-error" className={styles.fieldError}>
            {fieldErrors.newPassword}
          </span>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="reset-repeatPassword">{t.resetPasswordPage.repeatPassword}</label>
        <input
          id="reset-repeatPassword"
          type="password"
          value={repeatPassword}
          onChange={(event) => {
            setRepeatPassword(event.target.value);
            setFieldErrors({});
          }}
          autoComplete="new-password"
          aria-invalid={fieldErrors.repeatPassword ? true : undefined}
          aria-describedby={fieldErrors.repeatPassword ? "reset-repeatPassword-error" : undefined}
        />
        {fieldErrors.repeatPassword && (
          <span id="reset-repeatPassword-error" className={styles.fieldError}>
            {fieldErrors.repeatPassword}
          </span>
        )}
      </div>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      <button type="submit" className={styles.submit} disabled={confirmReset.isPending}>
        {confirmReset.isPending
          ? t.resetPasswordPage.submitLoading
          : t.resetPasswordPage.submitIdle}
      </button>
    </AuthLayout>
  );
}
