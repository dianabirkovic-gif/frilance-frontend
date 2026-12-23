import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { FEEDBACK_MAX_LENGTH, FEEDBACK_MIN_LENGTH, type SubscriptionResponse } from "../../api/billing";
import { ApiError } from "../../api/client";
import { getTelegramStatus, telegramStatusQueryKey } from "../../api/telegram";
import { LAUNCH_FREE } from "../../config/launch";
import type { Dictionary } from "../../i18n/dictionary";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { formatLongDate } from "../../utils/calendarDays";
import { formatAmount } from "../../utils/money";
import { pluralForm } from "../../utils/plural";
import styles from "./PlanPage.module.css";
import { usePlan, useSubmitReview } from "./usePlan";

/** What the review form last reported — kept as data so a locale switch re-words it. */
type ReviewOutcome =
  | { kind: "bonus"; days: number; accessUntil: string }
  | { kind: "thanks" }
  | { kind: "tooShort" }
  | { kind: "limit" }
  | { kind: "error" };

/** "2 тижні" when the bonus is a whole number of weeks, "10 днів" otherwise. */
function bonusPeriod(days: number, t: Dictionary, locale: string): string {
  if (days > 0 && days % 7 === 0) {
    const weeks = days / 7;
    return interpolate(pluralForm(weeks, t.planPage.weeks, locale), { count: weeks });
  }
  return interpolate(pluralForm(days, t.planPage.days, locale), { count: days });
}

function statusLine(subscription: SubscriptionResponse, t: Dictionary, locale: string): string {
  switch (subscription.status) {
    case "TRIAL":
      return interpolate(pluralForm(subscription.daysLeft, t.planPage.trialStatusTemplates, locale), {
        count: subscription.daysLeft,
        date: formatLongDate(subscription.accessUntil, locale),
      });
    case "ACTIVE":
      return interpolate(t.planPage.activeStatusTemplate, {
        date: formatLongDate(subscription.paidUntil ?? subscription.accessUntil, locale),
      });
    case "EXPIRED":
      return t.planPage.expiredStatus;
    case "FREE":
      return t.planPage.freeStatus;
  }
}

function outcomeFor(error: unknown): ReviewOutcome {
  if (error instanceof ApiError && error.status === 429) return { kind: "limit" };
  if (error instanceof ApiError && error.status === 400) return { kind: "tooShort" };
  return { kind: "error" };
}

/**
 * «Тариф»: the plan, the trial and the in-app review that earns more of it.
 * While LAUNCH_FREE is on, it says everything is free for the launch instead,
 * and the review is just a review (no bonus days to talk about).
 *
 * There is deliberately no payment button: card payments are not wired yet, and
 * the page says so instead of offering something that would not charge.
 */
export function PlanPage() {
  const { t, locale } = useLocale();
  const { data, isLoading, isError, refetch } = usePlan();
  const submitReview = useSubmitReview();
  // Only for the "or write to the bot" line; the page works the same without it.
  const telegram = useQuery({ queryKey: telegramStatusQueryKey, queryFn: getTelegramStatus });
  const botUrl = telegram.data?.botUrl ?? null;
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);

  usePageHeader({ title: t.planPage.title, subtitle: "" });

  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength < FEEDBACK_MIN_LENGTH;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || tooShort || submitReview.isPending) return;
    const bonusWasAvailable = data.reviewBonusAvailable;
    const bonusDays = data.reviewBonusDays;
    setOutcome(null);
    submitReview.mutate(
      { text: text.trim() },
      {
        onSuccess: (subscription) => {
          setText("");
          setOutcome(
            !LAUNCH_FREE && bonusWasAvailable && !subscription.reviewBonusAvailable
              ? { kind: "bonus", days: bonusDays, accessUntil: subscription.accessUntil }
              : { kind: "thanks" },
          );
        },
        onError: (error) => setOutcome(outcomeFor(error)),
      },
    );
  }

  function outcomeMessage(current: ReviewOutcome): string {
    switch (current.kind) {
      case "bonus":
        return interpolate(t.planPage.reviewBonusSuccessTemplate, {
          period: interpolate(pluralForm(current.days, t.planPage.days, locale), { count: current.days }),
          date: formatLongDate(current.accessUntil, locale),
        });
      case "thanks":
        return t.planPage.reviewSuccess;
      case "tooShort":
        return t.planPage.reviewTooShort;
      case "limit":
        return t.planPage.reviewLimit;
      case "error":
        return t.planPage.reviewError;
    }
  }

  const succeeded = outcome?.kind === "bonus" || outcome?.kind === "thanks";

  return (
    <div className={styles.page}>
      {isLoading && <p className={styles.state}>{t.planPage.loading}</p>}

      {isError && (
        <div className={styles.state} role="alert">
          {t.planPage.loadErrorPrefix}.{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {t.planPage.retry}
          </button>
        </div>
      )}

      {data && (
        <>
          {LAUNCH_FREE ? (
            <section className={styles.card}>
              <div className={styles.planRow}>
                <h2 className={styles.planName}>{t.planPage.launchName}</h2>
                <span className={styles.price}>{t.planPage.launchPrice}</span>
              </div>
              <p className={styles.status}>{t.planPage.launchStatus}</p>
            </section>
          ) : (
            <section className={styles.card}>
              <div className={styles.planRow}>
                <h2 className={styles.planName}>{t.planPage.planName[data.plan]}</h2>
                <span className={styles.price}>
                  {interpolate(t.planPage.priceTemplate, { price: formatAmount(data.priceUah) })}
                </span>
              </div>
              <p className={data.status === "EXPIRED" ? `${styles.status} ${styles.expired}` : styles.status}>
                {statusLine(data, t, locale)}
              </p>
              {data.status !== "FREE" && <p className={styles.note}>{t.planPage.paymentSoon}</p>}
            </section>
          )}

          <section className={styles.card}>
            <h2 className={styles.reviewHeading}>
              {LAUNCH_FREE
                ? t.planPage.launchReviewHeading
                : data.reviewBonusAvailable
                  ? interpolate(t.planPage.reviewBonusHeadingTemplate, {
                      period: bonusPeriod(data.reviewBonusDays, t, locale),
                    })
                  : t.planPage.reviewThanksHeading}
            </h2>
            <p className={styles.note}>
              {LAUNCH_FREE
                ? t.planPage.launchReviewText
                : data.reviewBonusAvailable
                  ? t.planPage.reviewBonusText
                  : t.planPage.reviewThanksText}
            </p>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>{t.planPage.reviewLabel}</span>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={t.planPage.reviewPlaceholder}
                  maxLength={FEEDBACK_MAX_LENGTH}
                  rows={5}
                />
              </label>
              {tooShort && (
                <span className={styles.hint}>
                  {interpolate(t.planPage.reviewCounterTemplate, {
                    count: trimmedLength,
                    min: FEEDBACK_MIN_LENGTH,
                  })}
                </span>
              )}
              <button type="submit" className={styles.submit} disabled={tooShort || submitReview.isPending}>
                {submitReview.isPending ? t.planPage.submitLoading : t.planPage.submitIdle}
              </button>
              {outcome && (
                <p
                  className={succeeded ? `${styles.outcome} ${styles.success}` : `${styles.outcome} ${styles.failure}`}
                  role={succeeded ? "status" : "alert"}
                >
                  {outcomeMessage(outcome)}
                </p>
              )}
            </form>
            {botUrl && (
              <p className={styles.note}>
                {t.planPage.reviewTelegram}{" "}
                <a href={botUrl} target="_blank" rel="noreferrer">
                  {t.planPage.reviewTelegramLink}
                </a>
              </p>
            )}
          </section>
        </>
      )}

      <p className={styles.support}>{t.planPage.support}</p>
    </div>
  );
}
