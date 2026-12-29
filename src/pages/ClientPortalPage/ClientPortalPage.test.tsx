import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { createPortalRequest, decidePortalPost, getPortal, type Portal } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { downloadPdf } from "../../utils/downloadPdf";
import { formatMoney } from "../../utils/money";
import { ClientPortalPage } from "./ClientPortalPage";

vi.mock("../../api/portal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/portal")>()),
  getPortal: vi.fn(),
  decidePortalPost: vi.fn(),
  createPortalRequest: vi.fn(),
  getPortalTelegram: vi.fn().mockResolvedValue({ available: false, connected: false }),
}));

vi.mock("../../utils/downloadPdf", () => ({ downloadPdf: vi.fn().mockResolvedValue(undefined) }));

const getMock = vi.mocked(getPortal);
const decideMock = vi.mocked(decidePortalPost);
const createRequestMock = vi.mocked(createPortalRequest);

const METRICS = {
  spend: 4200,
  impressions: 52000,
  reach: 31000,
  clicks: 640,
  leads: 21,
  revenue: 18000,
  ctr: 1.2,
  cpc: 6.5,
  cpl: 200,
  cpm: 80,
  roas: 4.3,
  sales: 6,
  costPerSale: 700,
  leadToSale: 28.6,
  profit: 13800,
};

function portal(overrides: Partial<Portal> = {}): Portal {
  return {
    clientName: "Кав’ярня Зерно",
    agencyName: "Money Agency",
    month: "2026-12",
    contentEnabled: true,
    targetEnabled: true,
    posts: [
      {
        id: "p1",
        date: "2026-12-20",
        type: "REELS",
        title: "Новорічне меню",
        status: "REVIEW",
        platforms: ["INSTAGRAM", "TIKTOK"],
        caption: "Святкові напої\nвже в меню",
        clientDecision: null,
        clientComment: null,
        media: [],
      },
      {
        id: "p2",
        date: "2026-12-10",
        type: "POST",
        title: "Знижка дня",
        status: "PUBLISHED",
        platforms: ["INSTAGRAM"],
        caption: null,
        clientDecision: null,
        clientComment: null,
        media: [],
      },
    ],
    campaigns: [
      {
        name: "Грудень — заявки",
        platform: "META",
        status: "ACTIVE",
        startDate: "2026-12-01",
        endDate: null,
        metrics: METRICS,
      },
    ],
    financeEnabled: true,
    invoices: [],
    paymentDetails: null,
    agreements: null,
    requests: [],
    ...overrides,
  };
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <MemoryRouter initialEntries={["/portal/secret-token-123456789"]}>
          <Routes>
            <Route path="/portal/:token" element={<ClientPortalPage />} />
          </Routes>
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("ClientPortalPage", () => {
  beforeEach(() => {
    getMock.mockReset();
    decideMock.mockReset();
    createRequestMock.mockReset();
  });

  it("lists the meetings the team shows, with «Приєднатися» (Diana, Dec 29)", async () => {
    getMock.mockResolvedValue(
      portal({
        meetings: [
          {
            id: "m1",
            title: "Стратегія на січень",
            kind: "ZOOM",
            startsAt: "2027-01-05T10:00:00Z",
            meetingUrl: "https://zoom.us/j/1",
          },
          {
            id: "m2",
            title: "Зйомка",
            kind: "SHOOT",
            startsAt: "2027-01-06T10:00:00Z",
            meetingUrl: null,
          },
        ],
      }),
    );
    renderPage();

    expect(
      await screen.findByRole("heading", { name: uk.clientPortal.meetings.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Стратегія на січень/)).toBeInTheDocument();
    // 10:00 UTC is 12:00 in Kyiv in winter.
    expect(screen.getAllByText(/12:00/).length).toBeGreaterThan(0);
    const join = screen.getAllByRole("link", { name: uk.clientPortal.meetings.join });
    expect(join).toHaveLength(1);
    expect(join[0]).toHaveAttribute("href", "https://zoom.us/j/1");
  });

  it("explains the cabinet on the first visit, then folds it into a link", async () => {
    window.localStorage.clear();
    getMock.mockResolvedValue(portal({ canApprove: true, financeEnabled: false }));
    renderPage();

    const help = uk.clientPortal.help;
    expect(await screen.findByRole("heading", { name: help.title })).toBeInTheDocument();
    expect(screen.getByText(help.content)).toBeInTheDocument();
    expect(screen.getByText(help.link)).toBeInTheDocument();
    expect(screen.queryByText(help.payments)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: help.close }));
    expect(screen.queryByText(help.content)).toBeNull();
    expect(window.localStorage.getItem("vedy.portalHelp.seen.23456789")).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: help.open }));
    expect(screen.getByText(help.content)).toBeInTheDocument();
  });

  it("shows the client's posts with their captions and what waits for approval", async () => {
    getMock.mockResolvedValue(portal());
    renderPage();

    expect(await screen.findByRole("heading", { name: "Кав’ярня Зерно" })).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith(
      "secret-token-123456789",
      expect.stringMatching(/^\d{4}-\d{2}$/),
    );
    expect(screen.getByText("від Money Agency")).toBeInTheDocument();
    expect(screen.getByText("Чекають на ваше погодження: 1")).toBeInTheDocument();
    expect(screen.getByText(/Святкові напої/)).toBeInTheDocument();
    expect(screen.getByText(uk.clientPortal.status.PUBLISHED)).toBeInTheDocument();
    // Only the post in review can be decided on.
    expect(screen.getAllByRole("button", { name: uk.clientPortal.approve })).toHaveLength(1);
  });

  it("shows the post's photos and videos straight from the cabinet link", async () => {
    const base = portal();
    getMock.mockResolvedValue({
      ...base,
      posts: [
        {
          ...base.posts[0],
          media: [
            { id: "m1", kind: "IMAGE", name: "menu.jpg" },
            { id: "m2", kind: "VIDEO", name: "reel.mp4" },
          ],
        },
        base.posts[1],
      ],
    });
    renderPage();

    const image = await screen.findByRole("img", { name: "menu.jpg" });
    expect(image.getAttribute("src")).toMatch(/\/portal\/secret-token-123456789\/media\/m1$/);
    const video = screen.getByLabelText("reel.mp4");
    expect(video.tagName).toBe("VIDEO");
    // The first frame as the tile's picture; the original file plays in the viewer.
    expect(video.getAttribute("src")).toMatch(
      /\/portal\/secret-token-123456789\/media\/m2#t=0\.1$/,
    );
  });

  it("opens a photo on the page itself, not in a new tab", async () => {
    const base = portal();
    getMock.mockResolvedValue({
      ...base,
      posts: [
        { ...base.posts[0], media: [{ id: "m1", kind: "IMAGE", name: "menu.jpg" }] },
        base.posts[1],
      ],
    });
    renderPage();

    const image = await screen.findByRole("img", { name: "menu.jpg" });
    expect(image.closest("a")).toBeNull();
    fireEvent.click(image);
    expect(screen.getByRole("dialog", { name: "menu.jpg" })).toBeInTheDocument();
  });

  it("approves a post", async () => {
    getMock.mockResolvedValue(portal());
    decideMock.mockResolvedValue({
      ...portal().posts[0],
      status: "READY",
      clientDecision: "APPROVED",
    });
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: uk.clientPortal.approve }));
    await waitFor(() =>
      expect(decideMock).toHaveBeenCalledWith("secret-token-123456789", "p1", "APPROVE", null),
    );
  });

  it("sends changes only with a comment", async () => {
    getMock.mockResolvedValue(portal());
    decideMock.mockResolvedValue({
      ...portal().posts[0],
      status: "REVIEW",
      clientDecision: "CHANGES_REQUESTED",
    });
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: uk.clientPortal.requestChanges }));
    const send = screen.getByRole("button", { name: uk.clientPortal.send });
    expect(send).toBeDisabled();

    fireEvent.change(screen.getByLabelText(uk.clientPortal.commentLabel), {
      target: { value: "  Додайте ціну  " },
    });
    fireEvent.click(send);
    await waitFor(() =>
      expect(decideMock).toHaveBeenCalledWith(
        "secret-token-123456789",
        "p1",
        "REQUEST_CHANGES",
        "Додайте ціну",
      ),
    );
  });

  it("shows the month's ad results on the ads tab", async () => {
    getMock.mockResolvedValue(portal());
    renderPage();

    fireEvent.click(await screen.findByRole("tab", { name: uk.clientPortal.tabs.ads }));
    expect(screen.getByText("Грудень — заявки")).toBeInTheDocument();
    expect(
      screen.getByText((_, el) => el?.tagName === "DD" && el.textContent === formatMoney(4200)),
    ).toBeInTheDocument();
    expect(screen.getByText("×4.3")).toBeInTheDocument();
  });

  it("shows what the client owes and where to pay on the payments tab", async () => {
    getMock.mockResolvedValue(
      portal({
        invoices: [
          {
            id: "i1",
            title: "SMM за листопад",
            invoiceNumber: "0141",
            amount: 12000,
            currency: "UAH",
            issueDate: "2026-11-25",
            dueDate: "2026-12-05",
            status: "OVERDUE",
          },
          {
            id: "i2",
            title: "SMM за грудень",
            invoiceNumber: null,
            amount: 12000,
            currency: "UAH",
            issueDate: "2026-12-15",
            dueDate: "2026-12-25",
            status: "PENDING",
          },
          {
            id: "i3",
            title: "Таргет за грудень",
            invoiceNumber: null,
            amount: 5000,
            currency: "UAH",
            issueDate: "2026-12-01",
            dueDate: "2026-12-05",
            status: "PAID",
          },
        ],
        paymentDetails: "ФОП Тест\nIBAN UA00 0000",
      }),
    );
    renderPage();

    fireEvent.click(await screen.findByRole("tab", { name: uk.clientPortal.tabs.payments }));
    expect(
      screen.getByText(
        (_, el) => el?.tagName === "P" && el.textContent === `До оплати: ${formatMoney(24000)}`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Рахунок № 0141")).toBeInTheDocument();
    expect(screen.getByText(uk.clientPortal.invoiceStatus.OVERDUE)).toBeInTheDocument();
    expect(screen.getByText(uk.clientPortal.invoiceStatus.PAID)).toBeInTheDocument();
    expect(screen.getByText(/IBAN UA00 0000/)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: uk.invoicePdf.download })[0]);
    await waitFor(() => expect(vi.mocked(downloadPdf)).toHaveBeenCalledTimes(1));
    const [definition, filename] = vi.mocked(downloadPdf).mock.calls[0];
    expect(JSON.stringify(definition.content)).toContain("Рахунок № 0141");
    expect(filename).toBe("invoice-кав-ярня-зерно-0141.pdf");
  });

  it("hides a section the agency turned off", async () => {
    getMock.mockResolvedValue(portal({ targetEnabled: false, financeEnabled: false }));
    renderPage();

    await screen.findByRole("heading", { name: "Кав’ярня Зерно" });
    expect(screen.queryByRole("tab", { name: uk.clientPortal.tabs.ads })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: uk.clientPortal.tabs.payments }),
    ).not.toBeInTheDocument();
    // No agreements written: no «Домовленості» tab either.
    expect(
      screen.queryByRole("tab", { name: uk.clientPortal.tabs.agreements }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Грудень — заявки")).not.toBeInTheDocument();
  });

  it("sends the team an urgent request and lists the client's requests", async () => {
    getMock.mockResolvedValue(
      portal({
        requests: [
          {
            id: "r1",
            clientId: "c1",
            title: "Сторіс про акцію",
            details: null,
            urgent: false,
            status: "IN_PROGRESS",
            createdAt: "2026-12-18T10:00:00Z",
            doneAt: null,
          },
        ],
      }),
    );
    createRequestMock.mockResolvedValue({
      id: "r2",
      clientId: "c1",
      title: "Змінити ціну в пості",
      details: "Нова ціна 120 грн",
      urgent: true,
      status: "NEW",
      createdAt: "2026-12-19T10:00:00Z",
      doneAt: null,
    });
    renderPage();

    fireEvent.click(await screen.findByRole("tab", { name: uk.clientPortal.tabs.requests }));
    expect(screen.getByText("Сторіс про акцію")).toBeInTheDocument();
    expect(screen.getByText(uk.clientPortal.requests.status.IN_PROGRESS)).toBeInTheDocument();

    const submit = screen.getByRole("button", { name: uk.clientPortal.requests.submit });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(uk.clientPortal.requests.titleLabel), {
      target: { value: " Змінити ціну в пості " },
    });
    fireEvent.change(screen.getByLabelText(uk.clientPortal.requests.detailsLabel), {
      target: { value: "Нова ціна 120 грн" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(submit);

    await waitFor(() =>
      expect(createRequestMock).toHaveBeenCalledWith("secret-token-123456789", {
        title: "Змінити ціну в пості",
        details: "Нова ціна 120 грн",
        urgent: true,
      }),
    );
    expect(await screen.findByText(uk.clientPortal.requests.sent)).toBeInTheDocument();
  });

  it("shows the agreements read-only", async () => {
    getMock.mockResolvedValue(portal({ agreements: "12 постів на місяць.\nОплата до 5 числа." }));
    renderPage();

    fireEvent.click(await screen.findByRole("tab", { name: uk.clientPortal.tabs.agreements }));
    expect(screen.getByText(/12 постів на місяць/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("says the link no longer works on a 404", async () => {
    getMock.mockRejectedValue(new ApiError(404, "Not found", null, []));
    renderPage();

    expect(
      await screen.findByRole("heading", { name: uk.clientPortal.notFoundTitle }),
    ).toBeInTheDocument();
  });
});
