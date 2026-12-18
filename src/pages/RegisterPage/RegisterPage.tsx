import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { WorkMode } from "../../api/auth";
import { ApiError } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import type { Dictionary } from "../../i18n/dictionary";
import { useLocale } from "../../i18n/useLocale";
import { AuthLayout } from "../../templates/AuthLayout/AuthLayout";
import { isPasswordLongEnough, isValidEmail } from "../../utils/authValidation";
import styles from "./RegisterPage.module.css";

const WORK_MODES: WorkMode[] = ["FREELANCER", "AGENCY"];

type Field = "fullName" | "email" | "password" | "workMode";
type FieldErrors = Partial<Record<Field, string>>;

/** Server answer → one sentence in the user's language. Never `ApiError.message` raw. */
function submitErrorMessage(error: unknown, t: Dictionary): string {
  if (!(error instanceof ApiError)) return t.registerPage.genericError;
  if (error.status === 409) return t.registerPage.emailTaken;
  if (error.status === 429) return t.authForm.tooManyAttempts;
  if (error.status === 400) return apiErrorMessage(error, t);
  return t.registerPage.genericError;
}

/**
 * Self-service sign-up for a freelancer or an agency owner (backend
 * `POST /auth/register`; `AGENCY` becomes an OWNER account). Team members
 * don't sign up here — they're invited and come in through `/claim-invite`.
 * A successful sign-up stores the session exactly as login does and lands on
 * the Overview.
 */
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useLocale();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // No default on purpose: it decides whether the account is a solo
  // freelancer or an agency owner, so it should be a choice, not a miss.
  const [workMode, setWorkMode] = useState<WorkMode | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modeLabel: Record<WorkMode, string> = {
    FREELANCER: t.registerPage.workModeFreelancer,
    AGENCY: t.registerPage.workModeAgency,
  };

  function clearFieldError(field: Field) {
    setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!fullName.trim()) errors.fullName = t.registerPage.fullNameRequired;
    if (!isValidEmail(email)) errors.email = t.authForm.emailInvalid;
    if (!isPasswordLongEnough(password)) errors.password = t.authForm.passwordTooShort;
    if (!workMode) errors.workMode = t.registerPage.workModeRequired;
    return errors;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean) || !workMode) return;

    setIsSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, workMode });
      navigate("/", { replace: true });
    } catch (err) {
      setError(submitErrorMessage(err, t));
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title={t.registerPage.title}
      intro={t.registerPage.intro}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={styles.field}>
        <label htmlFor="register-fullName">{t.registerPage.fullName}</label>
        <input
          id="register-fullName"
          type="text"
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value);
            clearFieldError("fullName");
          }}
          autoComplete="name"
          aria-invalid={fieldErrors.fullName ? true : undefined}
          aria-describedby={fieldErrors.fullName ? "register-fullName-error" : undefined}
        />
        {fieldErrors.fullName && (
          <span id="register-fullName-error" className={styles.fieldError}>
            {fieldErrors.fullName}
          </span>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="register-email">{t.registerPage.email}</label>
        <input
          id="register-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError("email");
          }}
          autoComplete="email"
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
        />
        {fieldErrors.email && (
          <span id="register-email-error" className={styles.fieldError}>
            {fieldErrors.email}
          </span>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor="register-password">{t.registerPage.password}</label>
        <input
          id="register-password"
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError("password");
          }}
          autoComplete="new-password"
          aria-invalid={fieldErrors.password ? true : undefined}
          aria-describedby={
            fieldErrors.password ? "register-password-error" : "register-password-hint"
          }
        />
        {fieldErrors.password ? (
          <span id="register-password-error" className={styles.fieldError}>
            {fieldErrors.password}
          </span>
        ) : (
          <span id="register-password-hint" className={styles.hint}>
            {t.registerPage.passwordHint}
          </span>
        )}
      </div>
      <fieldset
        className={styles.modeGroup}
        aria-invalid={fieldErrors.workMode ? true : undefined}
        aria-describedby={fieldErrors.workMode ? "register-workMode-error" : undefined}
      >
        <legend>{t.registerPage.workModeLegend}</legend>
        <div className={styles.modeOptions}>
          {WORK_MODES.map((mode) => (
            <label
              key={mode}
              className={`${styles.modeOption} ${workMode === mode ? styles.modeOptionSelected : ""}`}
            >
              <input
                type="radio"
                name="workMode"
                value={mode}
                checked={workMode === mode}
                onChange={() => {
                  setWorkMode(mode);
                  clearFieldError("workMode");
                }}
              />
              <span>{modeLabel[mode]}</span>
            </label>
          ))}
        </div>
        {fieldErrors.workMode && (
          <span id="register-workMode-error" className={styles.fieldError}>
            {fieldErrors.workMode}
          </span>
        )}
      </fieldset>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      <button type="submit" className={styles.submit} disabled={isSubmitting}>
        {isSubmitting ? t.registerPage.submitLoading : t.registerPage.submitIdle}
      </button>
      <p className={styles.consent}>
        {t.registerPage.consentPrefix}
        <Link to="/terms">{t.registerPage.consentTerms}</Link>
        {t.registerPage.consentJoiner}
        <Link to="/privacy">{t.registerPage.consentPrivacy}</Link>
        {t.registerPage.consentSuffix}
      </p>
      <p className={styles.links}>
        <span>{t.registerPage.haveAccount}</span>
        <Link to="/login" className={styles.link}>
          {t.registerPage.loginLink}
        </Link>
      </p>
    </AuthLayout>
  );
}
