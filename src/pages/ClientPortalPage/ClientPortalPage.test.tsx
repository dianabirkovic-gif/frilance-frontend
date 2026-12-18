import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { decidePortalPost, getPortal, type Portal } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { formatMoney } from "../../utils/money";
import { ClientPortalPage } from "./ClientPortalPage";

vi.mock("../../api/portal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/portal")>()),
  getPortal: vi.fn(),
  decidePortalPost: vi.fn(),
}));

const getMock = vi.mocked(getPortal);
const decideMock = vi.mocked(decidePortalPost);

const METRICS = {
  spend: 4200, impressions: 52000, reach: 31000, clicks: 640, leads: 21, revenue: 18000,
  ctr: 1.2, cpc: 6.5, cpl: 200, cpm: 80, roas: 4.3, sales: 6, costPerSale: 700, leadToSale: 28.6, profit: 13800,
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
        id: "p1", date: "2026-12-20", type: "REELS", title: "Новорічне меню", status: "REVIEW",
        platforms: ["INSTAGRAM", "TIKTOK"], caption: "Святкові напої\nвже в меню", clientDecision: null, clientComment: null,
        media: [],
      },
      {
        id: "p2", date: "2026-12-10", type: "POST", title: "Знижка дня", status: "PUBLISHED",
        platforms: ["INSTAGRAM"], caption: null, clientDecision: null, clientComment: null,
        media: [],
      },
    ],
    campaigns: [
      { name: "Грудень — заявки", platform: "META", status: "ACTIVE", startDate: "2026-12-01", endDate: null, metrics: METRICS },
    ],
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
  });

  it("shows the client's posts with their captions and what waits for approval", async () => {
    getMock.mockResolvedValue(portal());
    renderPage();

    expect(await screen.findByRole("heading", { name: "Кав’ярня Зерно" })).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith("secret-token-123456789", expect.stringMatching(/^\d{4}-\d{2}$/));
    expect(screen.getByText("від Money Agency")).toBeInTheDocument();
    expect(screen.getByText("Чекають на твоє погодження: 1")).toBeInTheDocument();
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
    expect(video.getAttribute("src")).toMatch(/\/portal\/secret-token-123456789\/media\/m2$/);
  });

  it("approves a post", async () => {
    getMock.mockResolvedValue(portal());
    decideMock.mockResolvedValue({ ...portal().posts[0], status: "READY", clientDecision: "APPROVED" });
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: uk.clientPortal.approve }));
    await waitFor(() => expect(decideMock).toHaveBeenCalledWith("secret-token-123456789", "p1", "APPROVE", null));
  });

  it("sends changes only with a comment", async () => {
    getMock.mockResolvedValue(portal());
    decideMock.mockResolvedValue({ ...portal().posts[0], status: "REVIEW", clientDecision: "CHANGES_REQUESTED" });
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: uk.clientPortal.requestChanges }));
    const send = screen.getByRole("button", { name: uk.clientPortal.send });
    expect(send).toBeDisabled();

    fireEvent.change(screen.getByLabelText(uk.clientPortal.commentLabel), { target: { value: "  Додайте ціну  " } });
    fireEvent.click(send);
    await waitFor(() =>
      expect(decideMock).toHaveBeenCalledWith("secret-token-123456789", "p1", "REQUEST_CHANGES", "Додайте ціну"),
    );
  });

  it("shows the month's ad results on the ads tab", async () => {
    getMock.mockResolvedValue(portal());
    renderPage();

    fireEvent.click(await screen.findByRole("tab", { name: uk.clientPortal.tabs.ads }));
    expect(screen.getByText("Грудень — заявки")).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === "DD" && el.textContent === formatMoney(4200))).toBeInTheDocument();
    expect(screen.getByText("×4.3")).toBeInTheDocument();
  });

  it("hides a section the agency turned off", async () => {
    getMock.mockResolvedValue(portal({ targetEnabled: false }));
    renderPage();

    await screen.findByRole("heading", { name: "Кав’ярня Зерно" });
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByText("Грудень — заявки")).not.toBeInTheDocument();
  });

  it("says the link no longer works on a 404", async () => {
    getMock.mockRejectedValue(new ApiError(404, "Not found", null, []));
    renderPage();

    expect(await screen.findByRole("heading", { name: uk.clientPortal.notFoundTitle })).toBeInTheDocument();
  });
});
