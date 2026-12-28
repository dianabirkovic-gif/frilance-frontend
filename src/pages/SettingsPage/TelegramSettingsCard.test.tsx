import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  disconnectTelegram,
  getTelegramStatus,
  startTelegramLink,
  updateTelegramNotices,
} from "../../api/telegram";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { TelegramSettingsCard } from "./TelegramSettingsCard";

vi.mock("../../api/telegram", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/telegram")>()),
  getTelegramStatus: vi.fn(),
  startTelegramLink: vi.fn(),
  disconnectTelegram: vi.fn(),
  updateTelegramNotices: vi.fn(),
}));

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <TelegramSettingsCard />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("TelegramSettingsCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("gives a link to the bot when not connected", async () => {
    vi.mocked(getTelegramStatus).mockResolvedValue({
      available: true,
      connected: false,
      botUrl: "https://t.me/FreelanceOSBot",
    });
    vi.mocked(startTelegramLink).mockResolvedValue({
      url: "https://t.me/FreelanceOSBot?start=abc",
    });
    renderCard();

    expect(await screen.findByText(uk.settingsPage.telegramNotConnected)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: uk.settingsPage.telegramConnect }));

    const link = await screen.findByRole("link", { name: uk.settingsPage.telegramOpenBot });
    expect(link).toHaveAttribute("href", "https://t.me/FreelanceOSBot?start=abc");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText(uk.settingsPage.telegramLinkNote)).toBeInTheDocument();
  });

  it("disconnects a connected chat", async () => {
    vi.mocked(getTelegramStatus).mockResolvedValue({
      available: true,
      connected: true,
      botUrl: "https://t.me/FreelanceOSBot",
    });
    vi.mocked(disconnectTelegram).mockResolvedValue({
      available: true,
      connected: false,
      botUrl: "https://t.me/FreelanceOSBot",
    });
    renderCard();

    expect(await screen.findByText(uk.settingsPage.telegramConnected)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: uk.settingsPage.telegramDisconnect }));

    await waitFor(() => expect(disconnectTelegram).toHaveBeenCalled());
    expect(await screen.findByText(uk.settingsPage.telegramNotConnected)).toBeInTheDocument();
  });

  it("says Telegram isn't set up yet when the server has no bot", async () => {
    vi.mocked(getTelegramStatus).mockResolvedValue({
      available: false,
      connected: false,
      botUrl: null,
    });
    renderCard();

    expect(await screen.findByText(uk.settingsPage.telegramUnavailable)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: uk.settingsPage.telegramConnect }),
    ).not.toBeInTheDocument();
  });

  it("lets the owner switch off the morning plan, event reminders and payments", async () => {
    const status = {
      available: true,
      connected: true,
      botUrl: "https://t.me/VedyBot",
      morningPlan: true,
      eventReminders: true,
      payments: true,
      allClients: true,
      teamActivity: true,
    };
    vi.mocked(getTelegramStatus).mockResolvedValue(status);
    vi.mocked(updateTelegramNotices).mockResolvedValue({ ...status, morningPlan: false });
    renderCard();

    const plan = await screen.findByRole("checkbox", {
      name: new RegExp(uk.settingsPage.telegramMorningPlan),
    });
    expect(plan).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramPayments) }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramAllClients) }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramTeamActivity) }),
    ).toBeChecked();
    fireEvent.click(plan);

    await waitFor(() =>
      expect(vi.mocked(updateTelegramNotices).mock.calls[0][0]).toEqual({
        morningPlan: false,
        eventReminders: true,
        payments: true,
        allClients: true,
        teamActivity: true,
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramMorningPlan) }),
      ).not.toBeChecked(),
    );
  });

  it("shows no payments or all-clients switch to a team member", async () => {
    vi.mocked(getTelegramStatus).mockResolvedValue({
      available: true,
      connected: true,
      botUrl: "https://t.me/VedyBot",
      morningPlan: true,
      eventReminders: false,
      payments: null,
      allClients: null,
      teamActivity: null,
    });
    renderCard();

    expect(
      await screen.findByRole("checkbox", {
        name: new RegExp(uk.settingsPage.telegramEventReminders),
      }),
    ).not.toBeChecked();
    expect(
      screen.queryByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramPayments) }),
    ).toBeNull();
    expect(
      screen.queryByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramAllClients) }),
    ).toBeNull();
    expect(
      screen.queryByRole("checkbox", { name: new RegExp(uk.settingsPage.telegramTeamActivity) }),
    ).toBeNull();
  });
});
