import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../../api/client";
import { getPortal } from "../../api/portal";
import { cabinetTokenFrom, rememberCabinet, savedCabinets } from "../../config/clientCabinets";
import { useLocale } from "../../i18n/useLocale";
import { AuthLayout } from "../../templates/AuthLayout/AuthLayout";
import styles from "../LoginPage/LoginPage.module.css";
import own from "./ClientLinkPage.module.css";

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The iPhone app's «Я клієнт» sign-in: the client pastes the cabinet link the agency sent them.
 * The link is checked against the server before it is kept, so a mistyped or revoked link says
 * so here rather than on an empty cabinet. Cabinets already on this phone are listed to reopen.
 */
export function ClientLinkPage() {
  const navigate = useNavigate();
  const { t } = useLocale();
  const copy = t.clientLink;
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const saved = savedCabinets();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const token = cabinetTokenFrom(link);
    if (!token) {
      setError(copy.notALink);
      return;
    }
    setIsChecking(true);
    try {
      const portal = await getPortal(token, currentMonth());
      rememberCabinet({ token, clientName: portal.clientName, agencyName: portal.agencyName });
      navigate(`/portal/${encodeURIComponent(token)}`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? copy.linkNotValid : copy.checkFailed);
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <AuthLayout title={copy.title} intro={copy.intro} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span>{copy.linkLabel}</span>
        <input
          type="url"
          inputMode="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder={copy.linkPlaceholder}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          required
        />
        <span className={styles.hint}>{copy.linkHint}</span>
      </label>
      {error && <div className={styles.error}>{error}</div>}
      <button type="submit" className={styles.submit} disabled={isChecking}>
        {isChecking ? copy.submitLoading : copy.submitIdle}
      </button>
      {saved.length > 0 && (
        <div className={own.saved}>
          <span className={own.savedTitle}>{copy.savedTitle}</span>
          {saved.map((cabinet) => (
            <Link key={cabinet.token} to={`/portal/${encodeURIComponent(cabinet.token)}`} className={own.cabinet}>
              <strong>{cabinet.clientName}</strong>
              {cabinet.agencyName && <span>{cabinet.agencyName}</span>}
            </Link>
          ))}
        </div>
      )}
      <p className={styles.links}>
        <span>{copy.agencyQuestion}</span>
        <Link to="/login" className={styles.link}>
          {copy.agencyLink}
        </Link>
      </p>
    </AuthLayout>
  );
}
