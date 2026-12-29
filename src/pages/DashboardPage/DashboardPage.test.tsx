import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardOverview } from "../../api/dashboard";
import { createEvent } from "../../api/events";
import { getDashboardOrder, saveDashboardOrder } from "../../api/dashboardOrder";
import type { Role } from "../../api/auth";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PageFabProvider } from "../../templates/AppShell/PageFabContext";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { DashboardPage } from "./DashboardPage";

vi.mock("../../api/events", () => ({ createEvent: vi.fn(), deleteEvent: vi.fn() }));
vi.mock("../../api/dashboard", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/dashboard")>()),
  getEventLedger: vi.fn().mockResolvedValue([
    {
      time: "12:00",
      actorInitials: "Д",
      actorName: "Діана",
      description: "Зйомка влітку",
      tag: "EVENT",
      amount: null,
      direction: "NONE",
      date: "2027-05-10",
      kind: "SHOOT",
      id: "e9",
      canDelete: true,
    },
  ]),
}));
vi.mock("../../api/dashboardOrder", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/dashboardOrder")>()),
  getDashboardOrder: vi.fn().mockResolvedValue({ order: [] }),
  saveDashboardOrder: vi.fn(),
}));
vi.mock("../../api/clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/clients")>()),
  getClients: vi.fn().mockResolvedValue([]),
}));

let role: Role = "OWNER";
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ user: { role }, canView: () => true }),
}));

let overview: DashboardOverview;
vi.mock("./useDashboardOverview", () => ({
  useDashboardOverview: () => ({
    data: overview,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

const ownerOverview = (): DashboardOverview => ({
  dateLabel: "Понеділок, 9 листопада",
  greeting: "Гарного дня!",
  revenue: {
    amount: 184200,
    currency: "UAH",
    deltaPercent: 12,
    series: [{ date: "2026-11-01", cumulativeAmount: 1000 }],
  },
  attentionItems: [],
  contentPlanWeek: [],
  financeSummary: {
    scope: "AGENCY",
    rows: [{ label: "Дохід", amount: 184200, percentOfGoal: 60, colorRole: "brand" }],
  },
  teamWorkload: [{ name: "Оксана", role: "SMM", loadPercent: 80, clientCount: 3 }],
  eventLedger: [],
  today: [],
});

const memberOverview = (): DashboardOverview => ({
  ...ownerOverview(),
  revenue: null,
  financeSummary: {
    scope: "PERSONAL",
    rows: [{ label: "Виплачено", amount: 20000, percentOfGoal: 100, colorRole: "brand" }],
  },
  teamWorkload: [],
});

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LocaleProvider>
          <PageHeaderProvider>
            <PageFabProvider>
              <DashboardPage />
            </PageFabProvider>
          </PageHeaderProvider>
        </LocaleProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("DashboardPage panels by role", () => {
  beforeEach(() => {
    role = "OWNER";
    overview = ownerOverview();
  });

  it("gives the owner the agency picture and the team load", () => {
    renderPage();

    expect(screen.getByText(uk.financeStrip.title)).toBeInTheDocument();
    expect(screen.getByText(uk.teamWorkload.title)).toBeInTheDocument();
    expect(screen.getByText("Дохід")).toBeInTheDocument();
  });

  /** The owner's call: the team sees their tasks on the Overview, not money or each other's load. */
  it("shows a project manager no team load and no money panels", () => {
    role = "PROJECT_MANAGER";
    overview = { ...memberOverview() };
    renderPage();

    expect(screen.queryByText(uk.teamWorkload.title)).not.toBeInTheDocument();
    expect(screen.queryByText(uk.financeStrip.title)).not.toBeInTheDocument();
    expect(screen.queryByText(uk.financeStrip.personalTitle)).not.toBeInTheDocument();
  });

  it("shows an SMM no pay, revenue or team load on the Overview", () => {
    role = "SMM";
    overview = memberOverview();
    renderPage();

    expect(screen.queryByText(uk.financeStrip.personalTitle)).not.toBeInTheDocument();
    expect(screen.queryByText(uk.financeStrip.title)).not.toBeInTheDocument();
    expect(screen.queryByText(uk.teamWorkload.title)).not.toBeInTheDocument();
    expect(screen.queryByText("Дохід")).not.toBeInTheDocument();
  });

  it("adds an event from the event log", async () => {
    vi.mocked(createEvent).mockResolvedValue({ id: "e1" });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: uk.eventLedger.add }));
    fireEvent.change(screen.getByLabelText(uk.addEvent.nameLabel), {
      target: { value: " Фотосесія " },
    });
    fireEvent.click(screen.getByRole("radio", { name: uk.eventLedger.kind.SHOOT }));
    fireEvent.change(screen.getByLabelText(uk.addEvent.timeLabel), { target: { value: "14:30" } });
    fireEvent.click(screen.getByRole("button", { name: uk.addEvent.save }));

    await waitFor(() =>
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Фотосесія",
          kind: "SHOOT",
          time: "14:30",
          clientId: null,
        }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("lets a person move a block and keeps their order", async () => {
    vi.mocked(saveDashboardOrder).mockResolvedValue({
      order: ["attention", "today", "revenue", "content", "finance", "team", "events"],
    });
    renderPage();
    const copy = uk.dashboardPage.order;

    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    const editor = screen.getByRole("region", { name: copy.title });
    const items = () =>
      Array.from(editor.querySelectorAll("li")).map((li) => li.children[1]?.textContent);
    expect(items()[0]).toBe(copy.blocks.today);

    fireEvent.click(screen.getByRole("button", { name: `${copy.up}: ${copy.blocks.attention}` }));
    fireEvent.click(screen.getByRole("button", { name: `${copy.up}: ${copy.blocks.attention}` }));
    expect(items().slice(0, 3)).toEqual([
      copy.blocks.attention,
      copy.blocks.today,
      copy.blocks.revenue,
    ]);

    fireEvent.click(screen.getByRole("button", { name: copy.save }));
    await waitFor(() =>
      expect(vi.mocked(saveDashboardOrder).mock.calls[0][0]).toEqual([
        "attention",
        "today",
        "revenue",
        "content",
        "finance",
        "team",
        "events",
      ]),
    );
    await waitFor(() => expect(screen.queryByRole("region", { name: copy.title })).toBeNull());
    expect(getDashboardOrder).toHaveBeenCalled();
  });

  it("shows the event register a month at a time, with no amount column", async () => {
    overview = {
      ...ownerOverview(),
      eventLedger: [
        {
          time: "10:00",
          actorInitials: "Д",
          actorName: "Діана",
          description: "Оплатила рахунок",
          tag: "MONEY",
          amount: 5000,
          direction: "IN",
          date: "2026-12-24",
          kind: null,
          id: null,
          canDelete: false,
        },
      ],
    } as DashboardOverview;
    renderPage();

    expect(screen.queryByRole("columnheader", { name: uk.eventLedger.headers.amount })).toBeNull();
    expect(screen.getAllByText(/Оплатила рахунок/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: uk.eventLedger.nextMonth }));
    expect((await screen.findAllByText("Зйомка влітку")).length).toBeGreaterThan(0);
    expect(screen.queryAllByText(/Оплатила рахунок/)).toHaveLength(0);
  });
});
