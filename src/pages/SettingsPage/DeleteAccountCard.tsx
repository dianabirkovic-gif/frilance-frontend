import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { deleteAccount } from "../../api/account";
import { ApiError } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { useLocale } from "../../i18n/useLocale";
import styles from "./SettingsPage.module.css";

/**
 * «Видалити акаунт». Apple asks every app with sign-up to let people delete their account from
 * inside the app (guideline 5.1.1(v)); the site gets the same card. What goes depends on who
 * deletes: the owner of an agency or a freelancer takes the whole workspace with them, a team
 * member only themselves. The text says which before the password is asked.
 */
export function DeleteAccountCard() {
  const { t } = useLocale();
  const copy = t.settingsPage.deleteAccount;
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hint =
    user?.role === "OWNER"
      ? copy.hintOwner
      : user?.role === "FREELANCER"
        ? copy.hintFreelancer
        : copy.hintMember;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsDeleting(true);
    try {
      await deleteAccount(password);
      logout();
      navigate("/login", { replace: true, state: { accountDeleted: true } });
    } catch (err) {
      setError(err instanceof ApiError && err.code === "WRONG_PASSWORD" ? copy.wrongPassword : copy.error);
      setIsDeleting(false);
    }
  }

  function cancel() {
    setOpen(false);
    setPassword("");
    setError(null);
  }

  return (
    <section className={styles.card} aria-labelledby="settings-delete-account">
      <h2 id="settings-delete-account" className={styles.cardTitle}>
        {copy.title}
      </h2>
      <p className={styles.hint}>{hint}</p>
      {!open ? (
        <button type="button" className={styles.dangerButton} onClick={() => setOpen(true)}>
          {copy.open}
        </button>
      ) : (
        <form className={styles.deleteForm} onSubmit={handleSubmit}>
          <label className={styles.deleteField}>
            <span>{copy.password}</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          {error && (
            <p className={styles.deleteError} role="alert">
              {error}
            </p>
          )}
          <div className={styles.deleteActions}>
            <button type="submit" className={styles.dangerButtonSolid} disabled={isDeleting || !password}>
              {isDeleting ? copy.confirmLoading : copy.confirm}
            </button>
            <button type="button" className={styles.cancelButton} onClick={cancel} disabled={isDeleting}>
              {copy.cancel}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
