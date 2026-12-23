import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSubscription, submitFeedback, type SubscriptionResponse } from "../../api/billing";
import { ApiError } from "../../api/client";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { interpolate } from "../../i18n/interpolate";
import { uk } from "../../i18n/locales/uk";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { formatLongDate } from "../../utils/calendarDays";
import { PlanPage } from "./PlanPage";

vi.mock("../../api/billing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/billing")>()),
  getSubscription: vi.fn(),
  submitFeedback: vi.fn(),
}));

// These tests cover the paid-plan screen, kept for when plans go on sale.
// The launch screen (everything free) is in PlanPage.launch.test.tsx.
vi.mock("../../config/launch", () => ({ LAUNCH_FREE: false }));

vi.mock("../../api/telegram", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/telegram")>()),
  getTelegramStatus: vi.fn().mockResolvedValue({ available: true, connected: false, botUrl: "https://t.me/FreelanceOSBot" }),
}));

const getSubscriptionMock = vi.mocked(getSubscription);
const submitFeedbackMock = vi.mocked(submitFeedback);

const REVIEW = "Зручно вести клієнтів, але бракує експорту звітів.";

function subscription(overrides: Partial<SubscriptionResponse> = {}): SubscriptionResponse {
  return {
    plan: "FREELANCER",
    priceUah: 299,
    status: "TRIAL",
    trialEndsAt: "2027-01-01T12:00:00Z",
    paidUntil: null,
    accessUntil: "2027-01-01T12:00:00Z",
    daysLeft: 12,
    reviewBonusAvailable: true,
    reviewBonusDays: 14,
    ...overrides,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <PageHeaderProvider>
          <PlanPage />
        </PageHeaderProvider>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

function typeReview(text: string) {
  fireEvent.change(screen.getByLabelText(uk.planPage.reviewLabel), { target: { value: text } });
}

describe("PlanPage", () => {
  beforeEach(() => {
    getSubscriptionMock.mockReset();
    submitFeedbackMock.mockReset();
  });

  it("shows the plan, the server's price, the trial days left and the review bonus", async () => {
    getSubscriptionMock.mockResolvedValue(subscription());
    renderPage();

    expect(await screen.findByText(uk.planPage.planName.FREELANCER)).toBeInTheDocument();
    expect(screen.getByText("299 грн / місяць")).toBeInTheDocument();
    expect(
      screen.getByText(`Пробний період: лишилося 12 днів, до ${formatLongDate("2027-01-01T12:00:00Z", "uk")}`),
    ).toBeInTheDocument();
    expect(screen.getByText("Отримайте ще 2 тижні безкоштовно")).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.reviewBonusText)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.paymentSoon)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.support)).toBeInTheDocument();
    // Nothing pretends to charge.
    expect(screen.queryByRole("button", { name: /оплат/i })).not.toBeInTheDocument();
  });

  it("says the trial has ended, and thanks instead of offering a bonus already earned", async () => {
    getSubscriptionMock.mockResolvedValue(
      subscription({ plan: "AGENCY", priceUah: 699, status: "EXPIRED", daysLeft: 0, reviewBonusAvailable: false }),
    );
    renderPage();

    expect(await screen.findByText(uk.planPage.expiredStatus)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.planName.AGENCY)).toBeInTheDocument();
    expect(screen.getByText("699 грн / місяць")).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.reviewThanksHeading)).toBeInTheDocument();
    expect(screen.queryByText("Отримайте ще 2 тижні безкоштовно")).not.toBeInTheDocument();
  });

  it("says a free account is free for good and does not mention paying", async () => {
    getSubscriptionMock.mockResolvedValue(subscription({ plan: "AGENCY", priceUah: 699, status: "FREE" }));
    renderPage();

    expect(await screen.findByText(uk.planPage.freeStatus)).toBeInTheDocument();
    expect(screen.queryByText(uk.planPage.paymentSoon)).not.toBeInTheDocument();
  });

  it("keeps the send button off until the review is long enough", async () => {
    getSubscriptionMock.mockResolvedValue(subscription());
    renderPage();

    const send = await screen.findByRole("button", { name: uk.planPage.submitIdle });
    expect(send).toBeDisabled();
    typeReview("   коротко   ");
    expect(send).toBeDisabled();
    typeReview(REVIEW);
    expect(send).toBeEnabled();
  });

  it("sends the review, adds the bonus days and clears the form", async () => {
    getSubscriptionMock.mockResolvedValue(subscription());
    const after = subscription({
      daysLeft: 26,
      accessUntil: "2027-01-15T12:00:00Z",
      reviewBonusAvailable: false,
    });
    submitFeedbackMock.mockResolvedValue(after);
    renderPage();

    await screen.findByText(uk.planPage.planName.FREELANCER);
    typeReview(`  ${REVIEW}  `);
    fireEvent.click(screen.getByRole("button", { name: uk.planPage.submitIdle }));

    const date = formatLongDate("2027-01-15T12:00:00Z", "uk");
    expect(
      await screen.findByText(interpolate(uk.planPage.reviewBonusSuccessTemplate, { period: "14 днів", date })),
    ).toBeInTheDocument();
    expect(submitFeedbackMock.mock.calls[0][0]).toEqual({ text: REVIEW });
    // The cached subscription is the response now: new days left, bonus spent.
    expect(screen.getByText(`Пробний період: лишилося 26 днів, до ${date}`)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.reviewThanksHeading)).toBeInTheDocument();
    expect(screen.getByLabelText(uk.planPage.reviewLabel)).toHaveValue("");
  });

  it("explains the daily limit on a 429", async () => {
    getSubscriptionMock.mockResolvedValue(subscription({ reviewBonusAvailable: false }));
    submitFeedbackMock.mockRejectedValue(new ApiError(429, "Too many", "FEEDBACK_LIMIT"));
    renderPage();

    await screen.findByText(uk.planPage.planName.FREELANCER);
    typeReview(REVIEW);
    fireEvent.click(screen.getByRole("button", { name: uk.planPage.submitIdle }));

    expect(await screen.findByText(uk.planPage.reviewLimit)).toBeInTheDocument();
    expect(screen.getByLabelText(uk.planPage.reviewLabel)).toHaveValue(REVIEW);
  });

  it("says the review is too short on a 400", async () => {
    getSubscriptionMock.mockResolvedValue(subscription());
    submitFeedbackMock.mockRejectedValue(new ApiError(400, "Too short", "FEEDBACK_TOO_SHORT"));
    renderPage();

    await screen.findByText(uk.planPage.planName.FREELANCER);
    typeReview(REVIEW);
    fireEvent.click(screen.getByRole("button", { name: uk.planPage.submitIdle }));

    expect(await screen.findByText(uk.planPage.reviewTooShort)).toBeInTheDocument();
  });

  it("points to the Telegram bot as another way to leave a review", async () => {
    getSubscriptionMock.mockResolvedValue(subscription());
    renderPage();

    const link = await screen.findByRole("link", { name: uk.planPage.reviewTelegramLink });
    expect(link).toHaveAttribute("href", "https://t.me/FreelanceOSBot");
  });

  it("offers a retry when the plan will not load", async () => {
    getSubscriptionMock.mockRejectedValue(new Error("boom"));
    renderPage();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: uk.planPage.retry })).toBeInTheDocument();
  });
});
