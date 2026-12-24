import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getFinanceGoal, saveFinanceGoal } from "../../api/financeGoal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { FinanceStrip } from "./FinanceStrip";

vi.mock("../../api/financeGoal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/financeGoal")>()),
  getFinanceGoal: vi.fn().mockResolvedValue({ revenueGoal: null, taxPercent: null, since: null }),
  saveFinanceGoal: vi.fn().mockResolvedValue({ revenueGoal: 100000, taxPercent: 5, since: "2026-12" }),
}));

describe("FinanceStrip goal", () => {
  it("asks for a goal when none is set and saves the income goal and tax share", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleProvider>
          <FinanceStrip
            summary={{
              scope: "AGENCY",
              goalSet: false,
              rows: [{ label: "Дохід", amount: 40000, percentOfGoal: 0, colorRole: "brand", target: null }],
            }}
          />
        </LocaleProvider>
      </QueryClientProvider>,
    );
    const copy = uk.financeStrip.goal;
    expect(screen.getByText(copy.hint)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    await waitFor(() => expect(getFinanceGoal).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText(copy.revenue), { target: { value: "100 000" } });
    fireEvent.change(screen.getByLabelText(copy.tax), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: copy.save }));
    await waitFor(() =>
      expect(vi.mocked(saveFinanceGoal).mock.calls[0][0]).toEqual({ revenueGoal: 100000, taxPercent: 5 }),
    );
  });

  it("shows what each bar is measured against", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleProvider>
          <FinanceStrip
            summary={{
              scope: "AGENCY",
              goalSet: true,
              rows: [{ label: "Дохід", amount: 40000, percentOfGoal: 40, colorRole: "brand", target: 100000 }],
            }}
          />
        </LocaleProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText(/\/ ₴100/)).toBeInTheDocument();
    expect(screen.queryByText(uk.financeStrip.goal.hint)).toBeNull();
  });
});
