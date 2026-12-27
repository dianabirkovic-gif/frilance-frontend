import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useFocusOnOpen } from "../../hooks/useFocusOnOpen";
import {
  POST_TYPE_ORDER,
  SOCIAL_PLATFORM_ORDER,
  type SocialPlatform,
  type ContentPlanClient,
  type Post,
  type PostStatus,
  type PostType,
  type UpdatePostPayload,
  type AgencyCheck,
  type AgencyCheckEntry,
  canSendToClient,
  checkPost,
  getPostChecks,
  getPostClientDecisions,
  postStatusOrder,
} from "../../api/contentPlan";
import { CloseIcon } from "../../atoms/icons/icons";
import { RichTextEditor } from "../../molecules/RichTextEditor/RichTextEditor";
import { interpolate } from "../../i18n/interpolate";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import styles from "./PostDrawer.module.css";
import { formatSentAt } from "../../utils/calendarDays";
import { ClientAnswerList } from "../../molecules/ClientAnswerList/ClientAnswerList";
import type { PortalAnswer } from "../../api/portal";
import { PostMediaSection } from "./PostMediaSection";

const NO_MEDIA: Post["media"] = [];

/**
 * What a new post starts on: the client the page is filtered to, unless that
 * client is completed — one that takes no new posts (#23) is not in the picker
 * to start on, so the form falls to the first that is. The notice above the
 * picker is what keeps that substitution from being silent.
 */
function firstPlannableClientId(defaultClientId: string | null, clients: ContentPlanClient[]): string {
  const preferred = clients.find((client) => client.id === defaultClientId);
  if (preferred && !preferred.archived) {
    return preferred.id;
  }
  return clients.find((client) => !client.archived)?.id ?? "";
}

interface PostDrawerProps {
  open: boolean;
  /** The post being edited, or null when creating a new one. */
  post: Post | null;
  clients: ContentPlanClient[];
  /** Pre-selected when the page has a client filter on, or the day the user clicked. */
  defaultClientId: string | null;
  defaultDate: string;
  isSubmitting: boolean;
  onSubmit: (payload: UpdatePostPayload) => Promise<unknown>;
  /**
   * Saves a new post as it stands so photos and videos can go on it straight away, without
   * «save, then open again». Returns the saved post; the drawer then edits it.
   */
  onCreateDraft?: (payload: UpdatePostPayload) => Promise<Post>;
  onClose: () => void;
  /** After a photo or video is added or removed — files save on their own, apart from the form. */
  onMediaChanged?: () => void;
  /** «Перевірка в агенції» for this person; null or off means there is no such step. */
  agencyCheck?: AgencyCheck | null;
  /** After a checker approved or returned the post. */
  onChecked?: () => void;
}

/**
 * FR-08's post form — the mockup's "+ Пост" modal (client, type, тема, date)
 * plus the status, which the mockup only exposes after the fact through the
 * calendar's chip. Same drawer/bottom-sheet shape as AddClientDrawer so the
 * two feel like one system.
 *
 * Creating and editing are the same fields over the same endpoint shape, so
 * this is one component with a `post` prop rather than two that would drift.
 */
export function PostDrawer({
  open,
  post,
  clients,
  defaultClientId,
  defaultDate,
  isSubmitting,
  onSubmit,
  onCreateDraft,
  onClose,
  onMediaChanged,
  agencyCheck = null,
  onChecked,
}: PostDrawerProps) {
  const firstFieldRef = useFocusOnOpen<HTMLInputElement>(open);
  const { t, locale } = useLocale();
  const [form, setForm] = useState({
    clientId: "",
    type: "REELS" as PostType,
    title: "",
    scheduledDate: defaultDate,
    status: "DRAFT" as PostStatus,
    note: null as string | null,
    platforms: ["INSTAGRAM"] as SocialPlatform[],
    caption: "",
  });
  const [error, setError] = useState<string | null>(null);
  // Every answer from the client's cabinet: shown when there is more than the latest one.
  const [answers, setAnswers] = useState<PortalAnswer[]>([]);
  const answeredPostId = post?.clientDecision ? post.id : null;
  useEffect(() => {
    setAnswers([]);
    if (!answeredPostId) {
      return;
    }
    let live = true;
    getPostClientDecisions(answeredPostId)
      .then((list) => {
        if (live) setAnswers(list);
      })
      .catch(() => {
        // The latest answer is already on the post; the history is extra.
      });
    return () => {
      live = false;
    };
  }, [answeredPostId, post?.clientDecidedAt]);

  // The agency's own checks of this post: team only, never shown to the client.
  const [checks, setChecks] = useState<AgencyCheckEntry[]>([]);
  const checkedPostId = agencyCheck?.enabled && post ? post.id : null;
  useEffect(() => {
    setChecks([]);
    if (!checkedPostId) {
      return;
    }
    let live = true;
    getPostChecks(checkedPostId)
      .then((list) => {
        if (live) setChecks(list);
      })
      .catch(() => {
        // Extra information; the post itself is already on screen.
      });
    return () => {
      live = false;
    };
  }, [checkedPostId, post?.status]);

  const [returning, setReturning] = useState(false);
  const [returnComment, setReturnComment] = useState("");
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    setReturning(false);
    setReturnComment("");
  }, [post?.id, open]);

  async function decideCheck(decision: "APPROVE" | "RETURN") {
    if (!post) return;
    setError(null);
    setChecking(true);
    try {
      await checkPost(post.id, decision, decision === "RETURN" ? returnComment.trim() : null);
      onChecked?.();
    } catch (err) {
      setError(apiErrorMessage(err, t));
    } finally {
      setChecking(false);
    }
  }

  const statuses = postStatusOrder(agencyCheck);
  const mayCheck = post !== null && post.status === "CHECK" && canSendToClient(agencyCheck, post.type);
  const sendsToClient = canSendToClient(agencyCheck, form.type);

  const typeOptions = useMemo(() => POST_TYPE_ORDER.map((value) => ({ value, label: t.postType[value] })), [t]);

  // Requirement #23: a completed client takes no new posts, so it is not in
  // the picker at all while creating. Editing still lists it — a post already
  // on one has to be able to show whose it is, and stays editable.
  const isCreating = post === null;
  const selectableClients = useMemo(
    () => (isCreating ? clients.filter((client) => !client.archived) : clients),
    [clients, isCreating],
  );

  // The one case worth a word: the page is filtered to a completed client and
  // the user asked to plan on it. The picker cannot offer it, so the drawer
  // names it rather than quietly starting on somebody else's plan.
  const completedDefaultClient = isCreating
    ? (clients.find((client) => client.id === defaultClientId && client.archived) ?? null)
    : null;

  // Reset on every open so a drawer reopened for a different post (or for a
  // new one right after an edit) never shows the previous post's values.
  //
  // `clients` is deliberately NOT a dependency here, and neither is
  // `defaultClientId`. The picker's rows arrive with the plan and change
  // whenever anyone on the team adds, renames or archives a client; with them
  // in this list, that refetch re-ran this reset and wiped whatever the member
  // had typed — a half-written note included. Choosing the default client is a
  // separate concern, handled by the effect below, which only ever fills a
  // blank.
  // The post this drawer just saved to put files on: the form already holds what was typed, so
  // the reset below leaves it alone when that post comes back as `post`.
  const createdHere = useRef<string | null>(null);
  useEffect(() => {
    if (!open) return;
    if (post && post.id === createdHere.current) return;
    createdHere.current = null;
    setError(null);
    setForm(
      post
        ? {
            clientId: post.clientId,
            type: post.type,
            title: post.title,
            scheduledDate: post.scheduledDate,
            status: post.status,
            note: post.note,
            platforms: post.platforms?.length ? post.platforms : ["INSTAGRAM"],
            caption: post.caption ?? "",
          }
        : {
            clientId: "",
            type: "REELS",
            title: "",
            scheduledDate: defaultDate,
            status: "DRAFT",
            note: null,
            platforms: ["INSTAGRAM"],
            caption: "",
          },
    );
  }, [open, post, defaultDate]);

  // The client a new post starts on, filled in once there is something to fill
  // it with — the plan's rows may still be loading when the drawer mounts.
  // It only ever replaces a blank, so a member who has already picked somebody
  // keeps their choice when the roster changes underneath them.
  useEffect(() => {
    if (!open || post) return;
    setForm((current) =>
      current.clientId ? current : { ...current, clientId: firstPlannableClientId(defaultClientId, clients) },
    );
  }, [open, post, defaultClientId, clients]);

  function payload(): UpdatePostPayload {
    return {
      clientId: form.clientId,
      type: form.type,
      title: form.title.trim(),
      scheduledDate: form.scheduledDate,
      status: form.status,
      note: form.note,
      platforms: form.platforms,
      caption: form.caption.trim() ? form.caption.trim() : null,
    };
  }

  /** For the first photo or video on a new post: save the post as it stands, then attach to it. */
  async function ensurePostId(): Promise<string | null> {
    if (post) return post.id;
    if (!onCreateDraft) return null;
    if (!form.title.trim() || !form.clientId) {
      setError(t.postDrawer.media.needTitle);
      return null;
    }
    setError(null);
    try {
      const created = await onCreateDraft(payload());
      createdHere.current = created.id;
      return created.id;
    } catch (err) {
      setError(apiErrorMessage(err, t));
      return null;
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await onSubmit(payload());
    } catch (err) {
      // Never `err.message` — that is the backend's English, and a validation
      // failure's message is the bare literal "Validation failed".
      setError(apiErrorMessage(err, t));
    }
  }

  return (
    <>
      <div className={open ? `${styles.backdrop} ${styles.open}` : styles.backdrop} onClick={onClose} />
      <div className={open ? `${styles.panel} ${styles.open}` : styles.panel}>
        <div className={styles.handle} />
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.header}>
            <div className={styles.title}>{post ? t.postDrawer.editTitle : t.postDrawer.createTitle}</div>
            <button type="button" className={styles.closeBtn} onClick={onClose} aria-label={t.postDrawer.close}>
              <CloseIcon width={14} height={14} />
            </button>
          </div>

          <div className={styles.body}>
            {/* Read-only: authorship is stamped server-side at creation and
                never transfers to whoever edits next. A new post has no
                author yet, so the row only appears when editing. */}
            {post?.clientDecision && (
              <div
                className={
                  post.clientDecision === "APPROVED"
                    ? `${styles.clientAnswer} ${styles.clientApproved}`
                    : `${styles.clientAnswer} ${styles.clientChanges}`
                }
                role="status"
              >
                <strong>{t.postDrawer.clientAnswer[post.clientDecision]}</strong>
                {post.clientComment && <span>«{post.clientComment}»</span>}
                {post.clientDecidedBy && <span>{post.clientDecidedBy}</span>}
              </div>
            )}
            {post && answers.length > 1 && <ClientAnswerList answers={answers} />}

            {post?.status === "CHECK" && (
              <div className={styles.checkPanel} role="group" aria-label={t.postDrawer.check.title}>
                <strong>{t.postDrawer.check.title}</strong>
                <span>{t.postDrawer.check.waiting}</span>
                {mayCheck && !returning && (
                  <div className={styles.checkButtons}>
                    <button
                      type="button"
                      className={styles.checkApprove}
                      disabled={checking}
                      onClick={() => void decideCheck("APPROVE")}
                    >
                      {checking ? t.postDrawer.check.sending : t.postDrawer.check.approve}
                    </button>
                    <button
                      type="button"
                      className={styles.checkReturn}
                      disabled={checking}
                      onClick={() => setReturning(true)}
                    >
                      {t.postDrawer.check.returnBack}
                    </button>
                  </div>
                )}
                {mayCheck && returning && (
                  <div className={styles.checkReturnForm}>
                    <label className={styles.field}>
                      <span>{t.postDrawer.check.commentLabel}</span>
                      <textarea
                        value={returnComment}
                        maxLength={2000}
                        rows={3}
                        placeholder={t.postDrawer.check.commentPlaceholder}
                        onChange={(event) => setReturnComment(event.target.value)}
                      />
                    </label>
                    <div className={styles.checkButtons}>
                      <button
                        type="button"
                        className={styles.checkApprove}
                        disabled={checking || !returnComment.trim()}
                        onClick={() => void decideCheck("RETURN")}
                      >
                        {checking ? t.postDrawer.check.sending : t.postDrawer.check.send}
                      </button>
                      <button type="button" className={styles.checkReturn} onClick={() => setReturning(false)}>
                        {t.postDrawer.check.cancel}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {checks.length > 0 && (
              <div className={styles.checkHistory}>
                <span className={styles.checkHistoryTitle}>{t.postDrawer.check.historyTitle}</span>
                <ul>
                  {checks.map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <strong>{t.postDrawer.check.decision[entry.decision]}</strong>
                      {entry.by ? ` · ${entry.by}` : ""}
                      {` · ${formatSentAt(entry.at, locale)}`}
                      {entry.comment && <span className={styles.checkComment}>«{entry.comment}»</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {post && (
              <div className={styles.authorRow}>
                <span>{t.postDrawer.authorLabel}</span>
                <strong>{post.authorName ?? t.postDrawer.unknownAuthor}</strong>
              </div>
            )}
            <label className={styles.field}>
              <span>{t.postDrawer.fields.client}</span>
              <select
                value={form.clientId}
                onChange={(event) => setForm({ ...form, clientId: event.target.value })}
                required
              >
                {selectableClients.length === 0 && <option value="">{t.postDrawer.noClients}</option>}
                {selectableClients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {/* Only reachable while editing, where naming the state
                        explains why this client is in a list it is otherwise
                        absent from. */}
                    {client.archived
                      ? interpolate(t.postDrawer.completedClientOptionTemplate, { name: client.name })
                      : client.name}
                  </option>
                ))}
              </select>
            </label>
            {/* Outside the <label>: text inside it joins the select's
                accessible name, and the notice is about the form's state, not
                what the field is called. */}
            {completedDefaultClient && (
              <p className={styles.notice} role="status">
                {interpolate(t.postDrawer.completedClientNoticeTemplate, { name: completedDefaultClient.name })}
              </p>
            )}

            <label className={styles.field}>
              <span>{t.postDrawer.fields.title}</span>
              <input
                type="text"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
                ref={firstFieldRef}
              />
            </label>

            <div className={styles.row}>
              <label className={styles.field}>
                <span>{t.postDrawer.fields.type}</span>
                <select
                  value={form.type}
                  onChange={(event) => setForm({ ...form, type: event.target.value as PostType })}
                >
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span>{t.postDrawer.fields.date}</span>
                <input
                  type="date"
                  value={form.scheduledDate}
                  onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })}
                  required
                />
              </label>
            </div>

            {/* Cross-posting: one piece of work, several networks. At least
                one stays picked — a post goes out somewhere. */}
            <fieldset className={styles.field}>
              <legend>{t.postDrawer.fields.platforms}</legend>
              <div className={styles.platforms}>
                {SOCIAL_PLATFORM_ORDER.map((platform) => {
                  const picked = form.platforms.includes(platform);
                  return (
                    <button
                      key={platform}
                      type="button"
                      className={picked ? `${styles.platform} ${styles.platformOn}` : styles.platform}
                      aria-pressed={picked}
                      onClick={() =>
                        setForm({
                          ...form,
                          platforms: picked
                            ? form.platforms.length > 1
                              ? form.platforms.filter((value) => value !== platform)
                              : form.platforms
                            : SOCIAL_PLATFORM_ORDER.filter(
                                (value) => value === platform || form.platforms.includes(value),
                              ),
                        })
                      }
                    >
                      {t.socialPlatform[platform]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* The mockup's stepper: the lifecycle laid out in order, so the
                next state is a click away rather than a dropdown away. */}
            <fieldset className={styles.field}>
              <legend>{t.postDrawer.fields.status}</legend>
              <div className={styles.stepper}>
                {statuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={
                      status === form.status
                        ? `${styles.step} ${styles.stepActive} ${styles[status.toLowerCase()]}`
                        : styles.step
                    }
                    aria-pressed={status === form.status}
                    disabled={status === "REVIEW" && !sendsToClient && form.status !== "REVIEW"}
                    onClick={() => setForm({ ...form, status })}
                  >
                    {t.postStatusShort[status]}
                  </button>
                ))}
              </div>
              {!sendsToClient && form.status !== "REVIEW" && (
                <span className={styles.hint}>{t.postDrawer.check.onlyChecker}</span>
              )}
            </fieldset>

            {/* What the client reads in their cabinet. Separate from the
                note on purpose: the note is the team's brief and never
                leaves the agency. */}
            <label className={styles.field}>
              <span>{t.postDrawer.fields.caption}</span>
              <textarea
                value={form.caption}
                maxLength={5000}
                rows={4}
                onChange={(event) => setForm({ ...form, caption: event.target.value })}
              />
              <span className={styles.hint}>{t.postDrawer.captionHint}</span>
            </label>

            <PostMediaSection
              postId={post?.id ?? null}
              initialMedia={post?.media ?? NO_MEDIA}
              onChanged={onMediaChanged}
              ensurePostId={onCreateDraft ? ensurePostId : undefined}
            />

            {/* The note is last and largest: it is the one field somebody
                writes paragraphs into, and putting it above the date would
                push the short answers off screen. */}
            <div className={styles.field}>
              <span>{t.postDrawer.fields.note}</span>
              <RichTextEditor
                value={form.note}
                onChange={(note) => setForm({ ...form, note })}
                ariaLabel={t.postDrawer.fields.note}
              />
              <span className={styles.hint}>{t.postDrawer.noteHint}</span>
            </div>

            {error && <div className={styles.error}>{error}</div>}
          </div>

          <div className={styles.footer}>
            <button
              type="submit"
              className={styles.submit}
              disabled={isSubmitting || selectableClients.length === 0}
            >
              {isSubmitting ? t.postDrawer.submitLoading : t.postDrawer.submitIdle}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
