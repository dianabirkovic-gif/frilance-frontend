import { ClientAnswerList } from "../../molecules/ClientAnswerList/ClientAnswerList";
import { PostSaveActions } from "./PostSaveActions";
import { PortalTelegram } from "./PortalTelegram";
import { MediaLightbox } from "../../molecules/MediaLightbox/MediaLightbox";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../api/client";
import { forgetCabinet, rememberCabinet } from "../../config/clientCabinets";
import { IS_NATIVE_APP } from "../../config/platform";
import type { ClientRequest } from "../../api/clientWork";
import {
  createPortalRequest,
  decidePortalPost,
  getPortal,
  portalMediaUrl,
  type Portal,
  type PortalCampaign,
  type PortalDecision,
  type PortalInvoice,
  type PortalInvoiceStatus,
  type PortalPost,
} from "../../api/portal";
import type { Metrics } from "../../api/targetAds";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import {
  formatDayMonth,
  formatSentAt,
  monthOf,
  monthTitle,
  shiftMonth,
} from "../../utils/calendarDays";
import { downloadPdf } from "../../utils/downloadPdf";
import { buildInvoicePdf, invoicePdfFilename } from "../../utils/invoicePdf/buildInvoicePdf";
import { formatAmount, formatMoney } from "../../utils/money";
import styles from "./ClientPortalPage.module.css";

type Tab = "content" | "ads" | "requests" | "payments" | "agreements";

const COUNT_FORMAT = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 });

/**
 * The client cabinet: what the agency's client sees from their private link,
 * with no account. Posts in review can be approved or sent back with a
 * comment; ads show the month's results. Nothing of the agency's own money,
 * team or notes reaches this page — the server never sends it.
 */
export function ClientPortalPage() {
  const { token = "" } = useParams();
  const { t, locale } = useLocale();
  const copy = t.clientPortal;
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [tab, setTab] = useState<Tab | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["portal", token, month],
    queryFn: () => getPortal(token, month),
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  });

  // The iPhone app keeps every cabinet it has opened, the latest first, so the next launch
  // reopens it (see config/clientCabinets). The site keeps nothing: there the link is the way in.
  const clientName = data?.clientName;
  const agencyName = data?.agencyName ?? null;
  useEffect(() => {
    if (IS_NATIVE_APP && token && clientName) rememberCabinet({ token, clientName, agencyName });
  }, [token, clientName, agencyName]);

  if (error instanceof ApiError && error.status === 404) {
    return (
      <Shell>
        <h1 className={styles.title}>{copy.notFoundTitle}</h1>
        <p className={styles.muted}>{copy.notFoundText}</p>
      </Shell>
    );
  }

  if (isLoading || (!data && !error)) {
    return (
      <Shell>
        <p className={styles.muted}>{copy.loading}</p>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <p className={styles.muted}>{copy.loadError}</p>
        <button type="button" className={styles.secondary} onClick={() => refetch()}>
          {copy.retry}
        </button>
      </Shell>
    );
  }

  const tabs: Tab[] = [
    ...(data.contentEnabled ? (["content"] as const) : []),
    ...(data.targetEnabled ? (["ads"] as const) : []),
    "requests",
    ...(data.financeEnabled ? (["payments"] as const) : []),
    ...(data.agreements ? (["agreements"] as const) : []),
  ];
  const active: Tab | undefined = tab && tabs.includes(tab) ? tab : tabs[0];

  return (
    <Shell>
      <header className={styles.header}>
        {IS_NATIVE_APP && <AppCabinetActions token={token} />}
        <span className={styles.kicker}>{copy.kicker}</span>
        <h1 className={styles.title}>{data.clientName}</h1>
        {data.agencyName && (
          <p className={styles.muted}>
            {interpolate(copy.fromTemplate, { agency: data.agencyName })}
          </p>
        )}
        {data.viewerName && (
          <p className={styles.muted}>
            {interpolate(copy.greetingTemplate, { name: data.viewerName })}
          </p>
        )}
      </header>

      <PortalTelegram token={token} />

      <div className={styles.monthBar}>
        <button
          type="button"
          className={styles.arrow}
          aria-label={copy.prevMonth}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <span className={styles.month}>{monthTitle(data.month, locale)}</span>
        <button
          type="button"
          className={styles.arrow}
          aria-label={copy.nextMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          ›
        </button>
      </div>

      {tabs.length > 1 && (
        <div className={styles.tabs} role="tablist">
          {tabs.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={value === active}
              className={value === active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              onClick={() => setTab(value)}
            >
              {copy.tabs[value]}
            </button>
          ))}
        </div>
      )}

      {active === "content" && <ContentSection portal={data} token={token} month={month} />}
      {active === "ads" && <AdsSection campaigns={data.campaigns} />}
      {active === "requests" && (
        <RequestsSection
          requests={data.requests}
          token={token}
          canRequest={data.canRequest !== false}
        />
      )}
      {active === "payments" && <PaymentsSection portal={data} />}
      {active === "agreements" && data.agreements && <AgreementsSection text={data.agreements} />}

      <footer className={styles.footer}>{copy.footer}</footer>
    </Shell>
  );
}

/** iPhone app only: switch to (or add) another cabinet, or leave this one on this phone. */
function AppCabinetActions({ token }: { token: string }) {
  const { t } = useLocale();
  const navigate = useNavigate();
  return (
    <div className={styles.appActions}>
      <Link to="/client" className={styles.appAction}>
        {t.clientPortal.appOtherCabinet}
      </Link>
      <button
        type="button"
        className={styles.appAction}
        onClick={() => {
          forgetCabinet(token);
          navigate("/client", { replace: true });
        }}
      >
        {t.clientPortal.appSignOut}
      </button>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>{children}</div>
    </main>
  );
}

function ContentSection({
  portal,
  token,
  month,
}: {
  portal: Portal;
  token: string;
  month: string;
}) {
  const { t } = useLocale();
  const mayApprove = (post: PortalPost) => post.canApprove ?? portal.canApprove !== false;
  const inReview = portal.posts.filter((post) => post.status === "REVIEW");
  const mine = inReview.filter(mayApprove).length;
  return (
    <section className={styles.section}>
      <p className={inReview.length ? styles.waiting : styles.muted}>
        {mine
          ? interpolate(t.clientPortal.waitingTemplate, { count: String(mine) })
          : inReview.length
            ? interpolate(t.clientPortal.waitingOthersTemplate, { count: String(inReview.length) })
            : t.clientPortal.nothingWaiting}
      </p>
      {portal.posts.length === 0 && <p className={styles.muted}>{t.clientPortal.emptyContent}</p>}
      {portal.posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          token={token}
          month={month}
          canApprove={mayApprove(post)}
        />
      ))}
    </section>
  );
}

function PostCard({
  post,
  token,
  month,
  canApprove,
}: {
  post: PortalPost;
  token: string;
  month: string;
  canApprove: boolean;
}) {
  const { t } = useLocale();
  const copy = t.clientPortal;
  const queryClient = useQueryClient();
  const [writing, setWriting] = useState(false);
  const [comment, setComment] = useState("");
  const [viewing, setViewing] = useState<number | null>(null);
  const lightboxItems = post.media.map((item) => ({
    url: portalMediaUrl(token, item.id),
    kind: item.kind,
    name: item.name,
  }));

  const decide = useMutation({
    mutationFn: ({ decision, text }: { decision: PortalDecision; text: string | null }) =>
      decidePortalPost(token, post.id, decision, text),
    onSuccess: () => {
      setWriting(false);
      setComment("");
      return queryClient.invalidateQueries({ queryKey: ["portal", token, month] });
    },
  });

  const statusClass =
    post.status === "REVIEW"
      ? styles.statusReview
      : post.status === "READY"
        ? styles.statusReady
        : styles.statusPublished;

  return (
    <article className={styles.post}>
      <div className={styles.postHead}>
        <span className={styles.date}>{formatDayMonth(post.date, t.calendar.monthsShort)}</span>
        <span className={styles.chip}>{t.postType[post.type]}</span>
        {post.platforms.map((platform) => (
          <span key={platform} className={styles.chip}>
            {t.socialPlatform[platform]}
          </span>
        ))}
        <span className={`${styles.status} ${statusClass}`}>{copy.status[post.status]}</span>
      </div>
      <h2 className={styles.postTitle}>{post.title}</h2>
      {post.caption && <p className={styles.caption}>{post.caption}</p>}

      {post.media.length > 0 && (
        <ul className={styles.gallery}>
          {post.media.map((item, index) => {
            const url = portalMediaUrl(token, item.id);
            return (
              <li key={item.id} className={styles.galleryItem}>
                <button
                  type="button"
                  className={styles.galleryOpen}
                  onClick={() => setViewing(index)}
                  title={copy.openFull}
                >
                  {item.kind === "IMAGE" ? (
                    <img src={url} alt={item.name} loading="lazy" />
                  ) : (
                    <>
                      <video
                        src={`${url}#t=0.1`}
                        preload="metadata"
                        muted
                        playsInline
                        aria-label={item.name}
                      />
                      <span className={styles.playBadge} aria-hidden="true">
                        ▶
                      </span>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <MediaLightbox
        items={lightboxItems}
        index={viewing}
        onIndex={setViewing}
        onClose={() => setViewing(null)}
      />
      <PostSaveActions post={post} token={token} />

      {post.status !== "REVIEW" && post.clientDecision === "APPROVED" && (
        <p className={styles.note}>{copy.approvedNote}</p>
      )}
      {post.decisions && post.decisions.length > 0 ? (
        <ClientAnswerList answers={post.decisions} />
      ) : (
        post.clientDecision &&
        post.clientDecidedBy && (
          <p className={styles.muted}>
            {interpolate(copy.decidedByTemplate, { who: post.clientDecidedBy })}
          </p>
        )
      )}

      {post.status === "REVIEW" && !canApprove && (
        <p className={styles.muted}>{copy.noApprovalNote}</p>
      )}

      {post.status === "REVIEW" && canApprove && !writing && (
        <div className={styles.row}>
          <button
            type="button"
            className={styles.primary}
            disabled={decide.isPending}
            onClick={() => decide.mutate({ decision: "APPROVE", text: null })}
          >
            {decide.isPending ? copy.sending : copy.approve}
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={decide.isPending}
            onClick={() => setWriting(true)}
          >
            {copy.requestChanges}
          </button>
        </div>
      )}

      {post.status === "REVIEW" && canApprove && writing && (
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            const text = comment.trim();
            if (text) decide.mutate({ decision: "REQUEST_CHANGES", text });
          }}
        >
          <label className={styles.label}>
            {copy.commentLabel}
            <textarea
              value={comment}
              maxLength={2000}
              rows={3}
              placeholder={copy.commentPlaceholder}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <div className={styles.row}>
            <button
              type="submit"
              className={styles.primary}
              disabled={decide.isPending || !comment.trim()}
            >
              {decide.isPending ? copy.sending : copy.send}
            </button>
            <button
              type="button"
              className={styles.secondary}
              disabled={decide.isPending}
              onClick={() => setWriting(false)}
            >
              {copy.cancel}
            </button>
          </div>
        </form>
      )}

      {decide.isError && <p className={styles.error}>{copy.decisionError}</p>}
    </article>
  );
}

const REQUEST_STATUS_CLASS: Record<ClientRequest["status"], string> = {
  NEW: styles.statusReview,
  IN_PROGRESS: styles.statusReady,
  DONE: styles.statusPublished,
  DECLINED: styles.statusDeclined,
};

/**
 * «Запити»: the client writes what they need, marks it urgent if it is, and
 * sees where each request stands. The team gets it as a task and in Telegram.
 */
function RequestsSection({
  requests,
  token,
  canRequest,
}: {
  requests: ClientRequest[];
  token: string;
  canRequest: boolean;
}) {
  const { t, locale } = useLocale();
  const copy = t.clientPortal.requests;
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: () =>
      createPortalRequest(token, { title: title.trim(), details: details.trim() || null, urgent }),
    onSuccess: () => {
      setTitle("");
      setDetails("");
      setUrgent(false);
      setSent(true);
      return queryClient.invalidateQueries({ queryKey: ["portal", token] });
    },
  });

  return (
    <section className={styles.section}>
      <p className={styles.muted}>{copy.intro}</p>
      {!canRequest && <p className={styles.muted}>{t.clientPortal.noRequestsNote}</p>}
      {canRequest && (
        <form
          className={styles.post}
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) send.mutate();
          }}
        >
          <label className={styles.label}>
            {copy.titleLabel}
            <input
              className={styles.input}
              value={title}
              maxLength={200}
              placeholder={copy.titlePlaceholder}
              onChange={(event) => {
                setTitle(event.target.value);
                setSent(false);
              }}
            />
          </label>
          <label className={styles.label}>
            {copy.detailsLabel}
            <textarea
              value={details}
              maxLength={4000}
              rows={3}
              placeholder={copy.detailsPlaceholder}
              onChange={(event) => setDetails(event.target.value)}
            />
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={urgent}
              onChange={(event) => setUrgent(event.target.checked)}
            />
            <span>
              <strong>{copy.urgentLabel}</strong>{" "}
              <span className={styles.muted}>{copy.urgentHint}</span>
            </span>
          </label>
          <div className={styles.row}>
            <button
              type="submit"
              className={styles.primary}
              disabled={send.isPending || !title.trim()}
            >
              {send.isPending ? copy.sending : copy.submit}
            </button>
          </div>
          {sent && <p className={styles.note}>{copy.sent}</p>}
          {send.isError && <p className={styles.error}>{apiErrorMessage(send.error, t)}</p>}
        </form>
      )}

      <h2 className={styles.postTitle}>{copy.listTitle}</h2>
      {requests.length === 0 && <p className={styles.muted}>{copy.empty}</p>}
      {requests.map((request) => (
        <article key={request.id} className={styles.post}>
          <div className={styles.postHead}>
            {request.urgent && request.status !== "DONE" && (
              <span className={`${styles.status} ${styles.statusOverdue}`}>{copy.urgent}</span>
            )}
            <span className={styles.date}>
              {interpolate(copy.sentTemplate, { date: formatSentAt(request.createdAt, locale) })}
              {request.requestedBy ? ` · ${request.requestedBy}` : ""}
            </span>
            <span className={`${styles.status} ${REQUEST_STATUS_CLASS[request.status]}`}>
              {copy.status[request.status]}
            </span>
          </div>
          <h2 className={styles.postTitle}>{request.title}</h2>
          {request.details && <p className={styles.caption}>{request.details}</p>}
          {request.reply && (
            <div className={styles.requestReply}>
              <span className={styles.requestReplyLabel}>{copy.replyLabel}</span>
              <p>{request.reply}</p>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

/** «Домовленості»: what the agency wrote down; the client only reads it. */
function AgreementsSection({ text }: { text: string }) {
  const { t } = useLocale();
  return (
    <section className={styles.section}>
      <p className={styles.muted}>{t.clientPortal.agreementsIntro}</p>
      <div className={styles.paymentDetails}>
        <p className={styles.paymentDetailsText}>{text}</p>
      </div>
    </section>
  );
}

function AdsSection({ campaigns }: { campaigns: PortalCampaign[] }) {
  const { t } = useLocale();
  if (campaigns.length === 0) {
    return (
      <section className={styles.section}>
        <p className={styles.muted}>{t.clientPortal.emptyAds}</p>
      </section>
    );
  }
  return (
    <section className={styles.section}>
      {campaigns.map((campaign, index) => (
        <CampaignCard key={`${campaign.name}-${index}`} campaign={campaign} />
      ))}
    </section>
  );
}

function invoiceAmount(amount: number, currency: string): string {
  return currency === "UAH" ? formatMoney(amount) : `${formatAmount(amount)} ${currency}`;
}

const INVOICE_STATUS_CLASS: Record<PortalInvoiceStatus, string> = {
  OVERDUE: styles.statusOverdue,
  PENDING: styles.statusReview,
  PAID: styles.statusPublished,
};

/**
 * «Оплата»: what the client owes and has paid, and where to pay. Unpaid
 * invoices stay here whatever month is on screen, so a client never has to
 * hunt for the one they forgot.
 */
function PaymentsSection({ portal }: { portal: Portal }) {
  const { invoices, paymentDetails } = portal;
  const { t } = useLocale();
  const copy = t.clientPortal;
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState(false);

  async function downloadInvoice(invoice: PortalInvoice) {
    setDownloadError(false);
    setDownloadingId(invoice.id);
    try {
      await downloadPdf(
        buildInvoicePdf({
          issuerName: portal.agencyName,
          clientName: portal.clientName,
          title: invoice.title,
          invoiceNumber: invoice.invoiceNumber,
          amount: invoice.amount,
          currency: invoice.currency,
          issueDate: invoice.issueDate,
          dueDate: invoice.dueDate,
          paid: invoice.status === "PAID",
          paymentDetails,
          t,
        }),
        invoicePdfFilename(portal.clientName, invoice.invoiceNumber, invoice.issueDate),
      );
    } catch {
      setDownloadError(true);
    } finally {
      setDownloadingId(null);
    }
  }
  const months = t.calendar.monthsShort;
  const unpaid = invoices.filter((invoice) => invoice.status !== "PAID");
  const totals = new Map<string, number>();
  for (const invoice of unpaid) {
    totals.set(invoice.currency, (totals.get(invoice.currency) ?? 0) + invoice.amount);
  }
  const owed = [...totals.entries()]
    .map(([currency, amount]) => invoiceAmount(amount, currency))
    .join(" + ");

  return (
    <section className={styles.section}>
      <p className={unpaid.length > 0 ? styles.waiting : styles.muted}>
        {unpaid.length > 0 ? interpolate(copy.owedTemplate, { amount: owed }) : copy.nothingOwed}
      </p>

      {invoices.length === 0 ? (
        <p className={styles.muted}>{copy.emptyInvoices}</p>
      ) : (
        invoices.map((invoice) => (
          <article key={invoice.id} className={styles.post}>
            <div className={styles.postHead}>
              {invoice.invoiceNumber && (
                <span className={styles.chip}>
                  {interpolate(copy.invoiceNumberTemplate, { number: invoice.invoiceNumber })}
                </span>
              )}
              <span className={styles.date}>
                {interpolate(copy.issuedTemplate, {
                  date: formatDayMonth(invoice.issueDate, months),
                })}
              </span>
              <span className={`${styles.status} ${INVOICE_STATUS_CLASS[invoice.status]}`}>
                {copy.invoiceStatus[invoice.status]}
              </span>
            </div>
            <h2 className={styles.postTitle}>{invoice.title}</h2>
            <div className={styles.invoiceRow}>
              <span className={styles.invoiceAmount}>
                {invoiceAmount(invoice.amount, invoice.currency)}
              </span>
              {invoice.dueDate && invoice.status !== "PAID" && (
                <span className={invoice.status === "OVERDUE" ? styles.overdueText : styles.date}>
                  {interpolate(copy.dueTemplate, { date: formatDayMonth(invoice.dueDate, months) })}
                </span>
              )}
            </div>
            <div className={styles.invoiceRow}>
              <button
                type="button"
                className={styles.secondary}
                disabled={downloadingId !== null}
                onClick={() => downloadInvoice(invoice)}
              >
                {downloadingId === invoice.id ? t.invoicePdf.downloading : t.invoicePdf.download}
              </button>
            </div>
          </article>
        ))
      )}

      {downloadError && <p className={styles.overdueText}>{t.invoicePdf.error}</p>}

      {paymentDetails ? (
        <div className={styles.paymentDetails}>
          <h2 className={styles.postTitle}>{copy.paymentDetailsTitle}</h2>
          <p className={styles.paymentDetailsText}>{paymentDetails}</p>
        </div>
      ) : (
        unpaid.length > 0 && <p className={styles.muted}>{copy.noPaymentDetails}</p>
      )}
    </section>
  );
}

function CampaignCard({ campaign }: { campaign: PortalCampaign }) {
  const { t } = useLocale();
  const copy = t.clientPortal;
  const months = t.calendar.monthsShort;
  const period = campaign.endDate
    ? interpolate(copy.campaignPeriodTemplate, {
        from: formatDayMonth(campaign.startDate, months),
        to: formatDayMonth(campaign.endDate, months),
      })
    : interpolate(copy.campaignOngoingTemplate, {
        from: formatDayMonth(campaign.startDate, months),
      });
  const m = campaign.metrics;
  const hasNumbers =
    m.spend > 0 || m.impressions > 0 || m.leads > 0 || m.sales > 0 || m.revenue > 0;

  return (
    <article className={styles.post}>
      <div className={styles.postHead}>
        <span className={styles.chip}>{t.campaignPlatform[campaign.platform]}</span>
        <span className={styles.date}>{period}</span>
      </div>
      <h2 className={styles.postTitle}>{campaign.name}</h2>
      {hasNumbers ? <MetricsGrid metrics={m} /> : <p className={styles.muted}>{copy.noNumbers}</p>}
    </article>
  );
}

function MetricsGrid({ metrics }: { metrics: Metrics }) {
  const { t } = useLocale();
  const labels = t.clientPortal.metrics;
  const money = (value: number | null) => (value === null ? "—" : formatMoney(value));
  const count = (value: number) => COUNT_FORMAT.format(value);
  const cells: [string, string][] = [
    [labels.spend, money(metrics.spend)],
    [labels.impressions, count(metrics.impressions)],
    [labels.reach, count(metrics.reach)],
    [labels.clicks, count(metrics.clicks)],
    [labels.leads, count(metrics.leads)],
    [labels.cpl, money(metrics.cpl)],
    [labels.sales, count(metrics.sales)],
    [labels.revenue, money(metrics.revenue)],
    [labels.roas, metrics.roas === null ? "—" : `×${metrics.roas.toFixed(1)}`],
  ];
  return (
    <dl className={styles.metrics}>
      {cells.map(([label, value]) => (
        <div key={label} className={styles.metric}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
