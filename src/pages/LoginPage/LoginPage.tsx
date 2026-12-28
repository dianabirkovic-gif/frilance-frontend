import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ApiError } from "../../api/client";
import { IS_NATIVE_APP } from "../../config/platform";
import { useLocale } from "../../i18n/useLocale";
import { AuthLayout } from "../../templates/AuthLayout/AuthLayout";
import styles from "./LoginPage.module.css";

/** FR-01 freelancer login only — FR-02 agency role picker is future work (see backend CLAUDE.md). */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const accountDeleted = Boolean((location.state as { accountDeleted?: boolean } | null)?.accountDeleted);
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(t.loginPage.invalidCredentials);
      } else if (err instanceof ApiError && err.code === "ACCOUNT_DEACTIVATED") {
        setError(t.apiError.accountDeactivated);
      } else if (err instanceof ApiError && err.status === 429) {
        setError(t.authForm.tooManyAttempts);
      } else {
        setError(t.loginPage.genericError);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout onSubmit={handleSubmit}>
      {accountDeleted && (
        <div className={styles.notice} role="status">
          {t.loginPage.accountDeleted}
        </div>
      )}
      <label className={styles.field}>
        <span>{t.loginPage.email}</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="username"
        />
      </label>
      <label className={styles.field}>
        <span>{t.loginPage.password}</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={6}
          autoComplete="current-password"
        />
      </label>
      {error && <div className={styles.error}>{error}</div>}
      <button type="submit" className={styles.submit} disabled={isSubmitting}>
        {isSubmitting ? t.loginPage.submitLoading : t.loginPage.submitIdle}
      </button>
      <p className={styles.links}>
        <Link to="/forgot-password" className={styles.link}>
          {t.loginPage.forgotPassword}
        </Link>
      </p>
      <p className={styles.links}>
        <span>{t.loginPage.noAccount}</span>
        <Link to="/register" className={styles.link}>
          {t.loginPage.registerLink}
        </Link>
      </p>
      {IS_NATIVE_APP && (
        <p className={styles.links}>
          <span>{t.loginPage.clientQuestion}</span>
          <Link to="/client" className={styles.link}>
            {t.loginPage.clientLink}
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
