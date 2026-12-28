import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getPaymentSettings, updatePaymentSettings } from "../../api/finance";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PaymentSettingsCard } from "./PaymentSettingsCard";

vi.mock("../../api/finance", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/finance")>()),
  getPaymentSettings: vi.fn(),
  updatePaymentSettings: vi.fn(),
}));

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <PaymentSettingsCard />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("PaymentSettingsCard", () => {
  it("saves the payment details and the morning email switch", async () => {
    vi.mocked(getPaymentSettings).mockResolvedValue({
      paymentDetails: "IBAN UA00",
      reminderEmails: true,
    });
    vi.mocked(updatePaymentSettings).mockImplementation(async (payload) => payload);
    renderCard();

    const textarea = await screen.findByDisplayValue("IBAN UA00");
    fireEvent.change(textarea, { target: { value: "  ФОП Тест\nIBAN UA11  " } });
    fireEvent.click(
      screen.getByRole("checkbox", { name: new RegExp(uk.settingsPage.reminderEmailsLabel) }),
    );
    fireEvent.click(screen.getByRole("button", { name: uk.settingsPage.save }));

    await waitFor(() => expect(updatePaymentSettings).toHaveBeenCalled());
    expect(vi.mocked(updatePaymentSettings).mock.calls[0][0]).toEqual({
      paymentDetails: "ФОП Тест\nIBAN UA11",
      reminderEmails: false,
    });
    expect(await screen.findByText(uk.settingsPage.saved)).toBeInTheDocument();
  });
});
