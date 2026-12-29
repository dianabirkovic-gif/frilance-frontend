import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getContentAnalytics, type ContentAnalytics } from "../../api/analytics";
import { getClients, type ClientListItem } from "../../api/clients";
import { getAnalytics, type Analytics } from "../../api/targetAds";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PageFabProvider } from "../../templates/AppShell/PageFabContext";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { downloadPdf } from "../../utils/downloadPdf";
import { ReportsPage } from "../ReportsPage/ReportsPage";
import { AnalyticsPage } from "./AnalyticsPage";

vi.mock("../../api/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/analytics")>()),
  getContentAnalytics: vi.fn(),
}));
vi.mock("../../api/clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/clients")>()),
  getClients: vi.fn(),
}));
vi.mock("../../api/targetAds", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/targetAds")>()),
  getAnalytics: vi.fn(),
}));
vi.mock("../../utils/downloadPdf", () => ({ downloadPdf: vi.fn().mockResolvedValue(undefined) }));
let seeTarget = true;
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ canView: (section: string) => section !== "TARGET" || seeTarget }),
}));

const counts = {
  planned: 12,
  published: 9,
  inWork: 3,
  rated: 4,
  averageRating: 2.5,
  sentToClient: 8,
  approvedFirstTime: 6,
  withChanges: 2,
};

const content: ContentAnalytics = {
  month: "2026-12",
  selectedClientId: null,
  totals: counts,
  byType: { REELS: 5, POST: 7 },
  byClient: [
    { clientId: "c1", clientName: "Готель", counts },
    { clientId: "c2", clientName: "Кав'ярня", counts: { ...counts, planned: 2 } },
  ],
  published: [
    {
      date: "2026-12-10",
      title: "Новорічний ролик",
      type: "REELS",
      platforms: ["INSTAGRAM"],
      clientName: "Готель",
      rating: 3,
    },
  ],
};

const metrics = {
  spend: 4200,
  impressions: 1,
  reach: 1,
  clicks: 1,
  leads: 21,
  revenue: 0,
  ctr: null,
  cpc: null,
  cpl: 200,
  cpm: null,
  roas: null,
  sales: 6,
  costPerSale: null,
  leadToSale: null,
  profit: null,
};
const ads: Analytics = {
  selectedClientId: null,
  from: "2026-12-01",
  to: "2026-12-31",
  clients: [],
  totals: metrics,
  byCampaign: [
    { campaignId: "k1", name: "Новий рік", clientName: "Готель", platform: "META", metrics },
  ],
  byPlatform: [],
  daily: [],
};

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <PageHeaderProvider>
          <PageFabProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Routes>
            </MemoryRouter>
          </PageFabProvider>
        </PageHeaderProvider>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("«Аналітика» and «Звіти» (Diana, Dec 29)", () => {
  beforeEach(() => {
    seeTarget = true;
    vi.mocked(getContentAnalytics).mockResolvedValue(content);
    vi.mocked(getAnalytics).mockResolvedValue(ads);
    vi.mocked(getClients).mockResolvedValue([
      { id: "c1", name: "Готель", status: "ACTIVE" } as ClientListItem,
      { id: "c2", name: "Кав'ярня", status: "ACTIVE" } as ClientListItem,
    ]);
    vi.mocked(downloadPdf).mockClear();
    vi.mocked(getAnalytics).mockClear();
  });

  it("shows a month of content and ads together", async () => {
    renderAt("/analytics");
    const copy = uk.analyticsPage;

    expect((await screen.findAllByText("6 з 8")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("2,5 / 3").length).toBeGreaterThan(0);
    expect(screen.getByText(`${uk.postType.REELS} · 5`)).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent("Кав'ярня");
    expect(await screen.findByText(copy.adsTitle)).toBeInTheDocument();
    expect((await screen.findAllByText("21")).length).toBeGreaterThan(0);
  });

  it("leaves out ads for someone who doesn't see Таргет", async () => {
    seeTarget = false;
    renderAt("/analytics");
    await screen.findAllByText("6 з 8");
    expect(screen.queryByText(uk.analyticsPage.adsTitle)).toBeNull();
    expect(getAnalytics).not.toHaveBeenCalled();
  });

  it("makes the client's monthly PDF from «Звіти»", async () => {
    renderAt("/reports?month=2026-12&client=c1");
    const button = await screen.findByRole("button", { name: uk.reportsPage.download });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);

    await waitFor(() => expect(downloadPdf).toHaveBeenCalled());
    const [definition, filename] = vi.mocked(downloadPdf).mock.calls[0];
    expect(filename).toBe("monthly-report-готель-2026-12.pdf");
    const text = JSON.stringify(definition.content);
    expect(text).toContain("Новорічний ролик");
    expect(text).toContain("Новий рік");
    expect(getContentAnalytics).toHaveBeenCalledWith("2026-12", "c1");
  });
});
