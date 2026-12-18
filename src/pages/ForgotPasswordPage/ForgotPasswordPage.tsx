import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/client";
import { useLocale } from "../../i18n/useLocale";
import { AuthLayout } from "../../templates/AuthLayout/AuthLayout";
import { isValidEmail } from "../../utils/authValidation";
import styles from "./ForgotPasswordPage.module.css";
import { useRequestPasswordReset } from "./useRequestPasswordReset";

/**
 * "Forgot password": asks the backend to email a reset link. The backend
 * answers 204 whether or not the address has an account, and this screen
 * keeps that promise — after any accepted request it shows the same neutral
 * sentence, never "no such account". Only a throttle (429) or a failure to
 * reach the server is reported as such, and neither says anything about the
 * account either.
 */
export function ForgotPasswordPage() {
  const { t } = useLocale();
  const requestReset = useRequestPasswordReset();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setEmailError(t.authForm.emailInvalid);
      return;
    }
    requestReset.mutate(
      { email: email.trim() },
      {
        onSuccess: () => setSent(true),
        onError: (err) => {
          if (err instanceof ApiError && err.status === 429) {
            setError(t.authForm.tooManyAttempts);
          } else if (err instanceof ApiError && err.status === 400) {
            setEmailError(t.authForm.emailInvalid);
          } else {
            setError(t.forgotPasswordPage.genericError);
          }
        },
      },
    );
  }

  const backToLogin = (
    <p className={styles.links}>
      <Link to="/login" className={styles.link}>
        {t.authForm.backToLogin}
      </Link>
    </p>
  );

  if (sent) {
    return (
      <AuthLayout title={t.forgotPasswordPage.title}>
        <p className={styles.notice} role="status">
          {t.forgotPasswordPage.sent}
        </p>
        <p className={styles.hint}>{t.forgotPasswordPage.spamHint}</p>
        {backToLogin}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t.forgotPasswordPage.title}
      intro={t.forgotPasswordPage.intro}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={styles.field}>
        <label htmlFor="forgot-email">{t.forgotPasswordPage.email}</label>
        <input
          id="forgot-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError(null);
          }}
          autoComplete="email"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "forgot-email-error" : undefined}
        />
        {emailError && (
          <span id="forgot-email-error" className={styles.fieldError}>
            {emailError}
          </span>
        )}
      </div>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      <button type="submit" className={styles.submit} disabled={requestReset.isPending}>
        {requestReset.isPending
          ? t.forgotPasswordPage.submitLoading
          : t.forgotPasswordPage.submitIdle}
      </button>
      {backToLogin}
    </AuthLayout>
  );
}
