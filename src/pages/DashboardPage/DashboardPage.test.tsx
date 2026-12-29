import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardOverview } from "../../api/dashboard";
import { createEvent } from "../../api/events";
import { getDashboardOrder, saveDashboardOrder } from "../../api/dashboardOrder";
import { getClients, type ClientListItem } from "../../api/clients";
import type { Role } from "../../api/auth";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PageFabProvider } from "../../templates/AppShell/PageFabContext";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { DashboardPage } from "./DashboardPage";

vi.mock("../../api/events", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/events")>()),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
}));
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

  it("a Zoom with a client: a link, and shown to the client unless unticked (Diana, Dec 29)", async () => {
    vi.mocked(createEvent).mockReset();
    vi.mocked(createEvent).mockResolvedValue({ id: "e2" });
    vi.mocked(getClients).mockResolvedValue([{ id: "c1", name: "Готель" } as ClientListItem]);
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: uk.eventLedger.add }));
    fireEvent.change(screen.getByLabelText(uk.addEvent.nameLabel), {
      target: { value: "Стратегія" },
    });
    fireEvent.change(screen.getByLabelText(uk.addEvent.linkLabel), {
      target: { value: "https://zoom.us/j/123" },
    });
    expect(screen.queryByLabelText(new RegExp(uk.addEvent.showToClient))).toBeNull();
    await screen.findByRole("option", { name: "Готель" });
    fireEvent.change(screen.getByLabelText(uk.addEvent.clientLabel), { target: { value: "c1" } });
    const show = screen.getByRole("checkbox", { name: new RegExp(uk.addEvent.showToClient) });
    expect(show).toBeChecked();
    // A shoot is not shown by default.
    fireEvent.click(screen.getByRole("radio", { name: uk.eventLedger.kind.SHOOT }));
    expect(show).not.toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: uk.eventLedger.kind.ZOOM }));
    fireEvent.click(screen.getByRole("button", { name: uk.addEvent.save }));

    await waitFor(() =>
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          clientId: "c1",
          showToClient: true,
          meetingUrl: "https://zoom.us/j/123",
        }),
      ),
    );
    vi.mocked(getClients).mockResolvedValue([]);
  });

  it("lets a person move a block and keeps their order", async () => {
    vi.mocked(saveDashboardOrder).mockResolvedValue({
      order: ["attention", "today", "revenue", "content", "finance", "team", "events"],
    });
    renderPage();
    const copy = uk.dashboardPage.order;

    fireEvent.click(await screen.findByRole("button", { name: copy.open }));
    expect(screen.getByRole("region", { name: copy.title })).toBeInTheDocument();
    // While arranging, the blocks fold into short cards named by the block.
    const items = () =>
      Array.from(document.querySelectorAll("[class*='arrangeCard']")).map(
        (card) => card.children[1]?.textContent,
      );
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

// jsdom has no PointerEvent; a MouseEvent with the pointer fields is enough for the drag hook.
beforeAll(() => {
  if (!("PointerEvent" in window)) {
    class PointerEventPolyfill extends MouseEvent {
      pointerId: number;
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
        this.pointerType = init.pointerType ?? "mouse";
      }
    }
    Object.assign(window, { PointerEvent: PointerEventPolyfill });
  }
});

describe("DashboardPage: dragging the blocks themselves (Diana, Dec 29)", () => {
  const copy = uk.dashboardPage.order;
  const cells = () =>
    Array.from(document.querySelectorAll("[class*='blocks'] > [class*='cell']")) as HTMLElement[];
  const cardNames = () =>
    Array.from(document.querySelectorAll("[class*='arrangeCard']")).map(
      (card) => card.children[1]?.textContent,
    );

  beforeEach(() => {
    role = "OWNER";
    overview = ownerOverview();
    vi.mocked(saveDashboardOrder).mockReset();
    vi.mocked(saveDashboardOrder).mockImplementation((order) => Promise.resolve({ order }));
    // jsdom lays nothing out: each block gets a place 50px apart by its current position.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const top = cells().indexOf(this) * 50;
      return {
        top,
        bottom: top + 44,
        height: 44,
        left: 0,
        right: 300,
        width: 300,
        x: 0,
        y: top,
        toJSON: () => ({}),
      };
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("a mouse drags a block by its grip: the blocks fold, the block moves, «Зберегти» keeps it", async () => {
    renderPage();
    const grip = await screen.findByRole("button", { name: `${copy.open}: ${copy.blocks.today}` });

    fireEvent.pointerDown(grip, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 10,
      clientY: 20,
    });
    fireEvent.pointerMove(window, { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 30 });
    expect(screen.getByRole("region", { name: copy.title })).toBeInTheDocument();
    fireEvent.pointerMove(window, { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 80 });
    fireEvent.pointerUp(window, { pointerId: 1, pointerType: "mouse" });

    expect(cardNames().slice(0, 2)).toEqual([copy.blocks.revenue, copy.blocks.today]);
    fireEvent.click(screen.getByRole("button", { name: copy.save }));
    await waitFor(() =>
      expect(vi.mocked(saveDashboardOrder).mock.calls[0][0].slice(0, 2)).toEqual([
        "revenue",
        "today",
      ]),
    );
    await waitFor(() => expect(screen.queryByRole("region", { name: copy.title })).toBeNull());
  });

  it("a finger holds a block anywhere, then drags it; a quick swipe only scrolls", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      renderPage();
      await screen.findByRole("button", { name: `${copy.open}: ${copy.blocks.today}` });
      const first = cells()[0];

      // A swipe: moves at once, so it is the page scrolling.
      fireEvent.pointerDown(first, {
        pointerId: 2,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });
      fireEvent.pointerMove(window, {
        pointerId: 2,
        pointerType: "touch",
        clientX: 10,
        clientY: 90,
      });
      act(() => vi.advanceTimersByTime(500));
      fireEvent.pointerUp(window, { pointerId: 2, pointerType: "touch" });
      expect(screen.queryByRole("region", { name: copy.title })).toBeNull();

      // A hold, then a drag.
      fireEvent.pointerDown(first, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 20,
      });
      act(() => vi.advanceTimersByTime(500));
      expect(screen.getByRole("region", { name: copy.title })).toBeInTheDocument();
      fireEvent.pointerMove(window, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 80,
      });
      fireEvent.pointerMove(window, {
        pointerId: 3,
        pointerType: "touch",
        clientX: 10,
        clientY: 130,
      });
      fireEvent.pointerUp(window, { pointerId: 3, pointerType: "touch" });
      expect(cardNames().slice(0, 3)).toEqual([
        copy.blocks.revenue,
        copy.blocks.attention,
        copy.blocks.today,
      ]);

      fireEvent.click(screen.getByRole("button", { name: copy.cancel }));
      expect(screen.queryByRole("region", { name: copy.title })).toBeNull();
      expect(vi.mocked(saveDashboardOrder)).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
