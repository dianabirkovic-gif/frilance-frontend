import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getSubscription, submitFeedback, type SubscriptionResponse } from "../../api/billing";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { PlanPage } from "./PlanPage";

vi.mock("../../api/billing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/billing")>()),
  getSubscription: vi.fn(),
  submitFeedback: vi.fn(),
}));

vi.mock("../../api/telegram", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/telegram")>()),
  getTelegramStatus: vi.fn().mockResolvedValue({ available: true, connected: false, botUrl: null }),
}));

const trial: SubscriptionResponse = {
  plan: "AGENCY",
  priceUah: 699,
  status: "TRIAL",
  trialEndsAt: "2027-01-01T12:00:00Z",
  paidUntil: null,
  accessUntil: "2027-01-01T12:00:00Z",
  daysLeft: 12,
  reviewBonusAvailable: true,
  reviewBonusDays: 14,
};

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

describe("PlanPage while everything is free for the launch", () => {
  it("says everything is free and shows no price, trial days or bonus", async () => {
    vi.mocked(getSubscription).mockResolvedValue(trial);
    renderPage();

    expect(await screen.findByText(uk.planPage.launchName)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.launchPrice)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.launchStatus)).toBeInTheDocument();
    expect(screen.getByText(uk.planPage.launchReviewHeading)).toBeInTheDocument();
    expect(screen.queryByText(/699/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Пробний період/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Отримайте ще/)).not.toBeInTheDocument();
  });

  it("thanks for a review without talking about bonus days", async () => {
    vi.mocked(getSubscription).mockResolvedValue(trial);
    vi.mocked(submitFeedback).mockResolvedValue({ ...trial, daysLeft: 26, reviewBonusAvailable: false });
    renderPage();

    fireEvent.change(await screen.findByLabelText(uk.planPage.reviewLabel), {
      target: { value: "Зручно вести клієнтів, але бракує експорту звітів." },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.planPage.submitIdle }));

    expect(await screen.findByText(uk.planPage.reviewSuccess)).toBeInTheDocument();
    expect(screen.queryByText(/Додали/)).not.toBeInTheDocument();
  });
});
