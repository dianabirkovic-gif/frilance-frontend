import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { setTaxStatus } from "../../api/tax";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { TaxPanel } from "./TaxPanel";

const empty = {
  status: null,
  singleTax: null,
  militaryLevy: null,
  esv: null,
  total: null,
  yearIncome: null,
  yearLimit: null,
  limitPercent: null,
  deadlines: [],
};

vi.mock("../../api/tax", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/tax")>()),
  getTaxProfile: vi.fn().mockResolvedValue({
    status: null,
    schedule: "MONTHLY",
    singleTax: null,
    militaryLevy: null,
    esv: null,
    total: null,
    yearIncome: null,
    yearLimit: null,
    limitPercent: null,
    deadlines: [],
  }),
  setTaxStatus: vi.fn().mockResolvedValue({
    status: "FOP2",
    schedule: "MONTHLY",
    singleTax: 1909.2,
    militaryLevy: 954.6,
    esv: 2100.12,
    total: 4963.92,
    yearIncome: 7400000,
    yearLimit: 7961364,
    limitPercent: 93,
    deadlines: [
      { date: "2027-01-20", what: "Єдиний податок і військовий збір за січень", amount: 2863.8 },
    ],
  }),
}));

describe("TaxPanel", () => {
  it("works out the month's taxes, the limit and the next deadline once a status is picked", async () => {
    expect(empty.status).toBeNull();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleProvider>
          <TaxPanel />
        </LocaleProvider>
      </QueryClientProvider>,
    );
    const copy = uk.taxPanel;
    expect(await screen.findByText(copy.pick)).toBeInTheDocument();
    expect(screen.getByText(/не заміна бухгалтеру/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(copy.statusLabel), { target: { value: "FOP2" } });
    await waitFor(() => expect(vi.mocked(setTaxStatus).mock.calls[0][0]).toBe("FOP2"));
    expect(await screen.findByLabelText(copy.scheduleLabel)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(copy.scheduleLabel), { target: { value: "QUARTERLY" } });
    await waitFor(() =>
      expect(vi.mocked(setTaxStatus).mock.calls[1]).toEqual(["FOP2", "QUARTERLY"]),
    );
    expect(await screen.findByText(copy.total)).toBeInTheDocument();
    expect(screen.getByText(/4\s963,92 ₴/)).toBeInTheDocument();
    expect(screen.getByText(copy.limitWarning)).toBeInTheDocument();
    expect(screen.getByText(copy.reportsNote.FOP2)).toBeInTheDocument();
    expect(screen.getByText("Єдиний податок і військовий збір за січень")).toBeInTheDocument();
  });
});
