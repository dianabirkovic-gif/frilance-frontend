import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../api/client";
import {
  addPortalPerson,
  DEFAULT_ACCESS,
  getPortalPeople,
  PORTAL_ROLES,
  portalPeopleQueryKey,
  portalUrl,
  removePortalPerson,
  renewPortalPerson,
  updatePortalPerson,
  type PortalAccess,
  type PortalPerson,
  type PortalPersonPayload,
  type PortalRole,
} from "../../api/portal";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { formatLongDate } from "../../utils/calendarDays";
import { POST_TYPE_ORDER, type PostType } from "../../api/contentPlan";
import styles from "./ClientPortalTab.module.css";

const ACCESS_KEYS: (keyof PortalAccess)[] = ["canApprove", "seeAds", "seePayments", "canRequest"];

/**
 * The client drawer's «Кабінет» tab: the people on the client's side (owner,
 * administrator, manager…), each with their own private link and their own
 * access. A link is that person's whole access (no account), so replacing it
 * is how a leaked link is shut, and switching it off closes the cabinet for
 * that person alone.
 */
export function ClientPortalTab({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const { t } = useLocale();
  const copy = t.clientPortalLink;
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    data: people,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: portalPeopleQueryKey(clientId),
    queryFn: () => getPortalPeople(clientId),
  });

  const refresh = () => {
    setError(null);
    return queryClient.invalidateQueries({ queryKey: portalPeopleQueryKey(clientId) });
  };
  const onError = (err: unknown) =>
    setError(
      err instanceof ApiError && err.code === "TOO_MANY_PORTAL_PEOPLE"
        ? copy.limitReached
        : copy.actionError,
    );

  const add = useMutation({
    mutationFn: (payload: PortalPersonPayload) => addPortalPerson(clientId, payload),
    onSuccess: async () => {
      setAdding(false);
      await refresh();
    },
    onError,
  });

  return (
    <div className={styles.tab}>
      <h3 className={styles.title}>{copy.title}</h3>
      <p className={styles.info}>{copy.intro}</p>

      <h4 className={styles.subtitle}>{copy.peopleTitle}</h4>
      <p className={styles.info}>{copy.peopleIntro}</p>

      {isLoading && <p className={styles.state}>{copy.loading}</p>}
      {isError && (
        <p className={styles.state}>
          {copy.loadError}{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {t.clientPortal.retry}
          </button>
        </p>
      )}
      {people && people.length === 0 && !adding && <p className={styles.info}>{copy.empty}</p>}

      {people?.map((person) => (
        <PersonCard
          key={person.id}
          clientId={clientId}
          person={person}
          canEdit={canEdit}
          onChanged={refresh}
          onError={onError}
        />
      ))}

      {canEdit && !adding && (
        <div className={styles.row}>
          <button type="button" className={styles.primary} onClick={() => setAdding(true)}>
            {copy.addPerson}
          </button>
        </div>
      )}
      {canEdit && adding && (
        <PersonForm
          initial={{ name: null, role: "OWNER", ...DEFAULT_ACCESS.OWNER }}
          busy={add.isPending}
          onCancel={() => setAdding(false)}
          onSave={(payload) => add.mutate(payload)}
        />
      )}
      {!canEdit && people?.length === 0 && <p className={styles.info}>{copy.noRights}</p>}

      {error && <p className={styles.error}>{error}</p>}

      <ul className={styles.sees}>
        {copy.whatClientSees.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

function PersonCard({
  clientId,
  person,
  canEdit,
  onChanged,
  onError,
}: {
  clientId: string;
  person: PortalPerson;
  canEdit: boolean;
  onChanged: () => unknown;
  onError: (err: unknown) => void;
}) {
  const { t, locale } = useLocale();
  const copy = t.clientPortalLink;
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const url = portalUrl(person.token);

  const update = useMutation({
    mutationFn: (payload: PortalPersonPayload) => updatePortalPerson(clientId, person.id, payload),
    onSuccess: async () => {
      setEditing(false);
      await onChanged();
    },
    onError,
  });
  const renew = useMutation({
    mutationFn: () => renewPortalPerson(clientId, person.id),
    onSuccess: async () => {
      setCopied(false);
      await onChanged();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => removePortalPerson(clientId, person.id),
    onSuccess: onChanged,
    onError,
  });
  const busy = update.isPending || renew.isPending || remove.isPending;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const label = `${person.name ?? copy.unnamed} · ${copy.roles[person.role]}`;
  const allowed = ACCESS_KEYS.filter((key) => person[key]).map((key) =>
    key === "canApprove" && person.approveTypes && person.approveTypes.length > 0
      ? `${copy.access[key]}: ${person.approveTypes.map((type) => t.postType[type]).join(", ")}`
      : copy.access[key],
  );

  if (editing) {
    return (
      <PersonForm
        initial={person}
        busy={update.isPending}
        onCancel={() => setEditing(false)}
        onSave={(payload) => update.mutate(payload)}
      />
    );
  }

  return (
    <div className={styles.linkBox}>
      <p className={styles.personName}>{label}</p>
      <p className={styles.info}>{allowed.length > 0 ? allowed.join(" · ") : copy.alwaysContent}</p>
      <input
        className={styles.url}
        readOnly
        value={url}
        aria-label={label}
        onFocus={(event) => event.currentTarget.select()}
      />
      <div className={styles.row}>
        <button type="button" className={styles.primary} onClick={handleCopy}>
          {copied ? copy.copied : copy.copy}
        </button>
        <a className={styles.secondary} href={url} target="_blank" rel="noopener noreferrer">
          {copy.open}
        </a>
      </div>
      <p className={styles.info}>
        {interpolate(copy.createdTemplate, { date: formatLongDate(person.createdAt, locale) })}
      </p>
      {canEdit && (
        <div className={styles.row}>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            {copy.edit}
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => window.confirm(copy.replaceConfirm) && renew.mutate()}
          >
            {copy.replace}
          </button>
          <button
            type="button"
            className={styles.danger}
            disabled={busy}
            onClick={() => window.confirm(copy.revokeConfirm) && remove.mutate()}
          >
            {copy.revoke}
          </button>
        </div>
      )}
    </div>
  );
}

function PersonForm({
  initial,
  busy,
  onCancel,
  onSave,
}: {
  initial: PortalPersonPayload;
  busy: boolean;
  onCancel: () => void;
  onSave: (payload: PortalPersonPayload) => void;
}) {
  const { t } = useLocale();
  const copy = t.clientPortalLink;
  const [draft, setDraft] = useState<PortalPersonPayload>({
    name: initial.name,
    role: initial.role,
    canApprove: initial.canApprove,
    seeAds: initial.seeAds,
    seePayments: initial.seePayments,
    canRequest: initial.canRequest,
    approveTypes: initial.approveTypes ?? [],
  });
  const approveTypes = draft.approveTypes ?? [];
  const approves = (type: PostType) => approveTypes.length === 0 || approveTypes.includes(type);
  const setApproves = (type: PostType, on: boolean) => {
    const current = approveTypes.length === 0 ? [...POST_TYPE_ORDER] : approveTypes;
    const next = on ? [...current, type] : current.filter((value) => value !== type);
    // Every format ticked is the same as no limit.
    setDraft({ ...draft, approveTypes: next.length === POST_TYPE_ORDER.length ? [] : next });
  };

  return (
    <form
      className={styles.linkBox}
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...draft, name: draft.name?.trim() || null });
      }}
    >
      <label className={styles.field}>
        <span className={styles.fieldLabel}>{copy.nameLabel}</span>
        <input
          className={styles.url}
          value={draft.name ?? ""}
          maxLength={120}
          placeholder={copy.namePlaceholder}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>{copy.roleLabel}</span>
        <select
          className={styles.url}
          value={draft.role}
          onChange={(event) => {
            const role = event.target.value as PortalRole;
            setDraft({ ...draft, role, ...DEFAULT_ACCESS[role] });
          }}
        >
          {PORTAL_ROLES.map((role) => (
            <option key={role} value={role}>
              {copy.roles[role]}
            </option>
          ))}
        </select>
      </label>
      <fieldset className={styles.fieldset}>
        <legend className={styles.fieldLabel}>{copy.accessTitle}</legend>
        <p className={styles.info}>{copy.alwaysContent}</p>
        {ACCESS_KEYS.map((key) => (
          <div key={key}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={draft[key]}
                onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })}
              />
              {copy.access[key]}
            </label>
            {key === "canApprove" && draft.canApprove && (
              <div className={styles.formats} role="group" aria-label={copy.formatsLabel}>
                <span className={styles.info}>{copy.formatsLabel}</span>
                {POST_TYPE_ORDER.map((type) => (
                  <label key={type} className={styles.check}>
                    <input
                      type="checkbox"
                      checked={approves(type)}
                      disabled={approves(type) && approveTypes.length === 1}
                      onChange={(event) => setApproves(type, event.target.checked)}
                    />
                    {t.postType[type]}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </fieldset>
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={busy}>
          {copy.save}
        </button>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}
