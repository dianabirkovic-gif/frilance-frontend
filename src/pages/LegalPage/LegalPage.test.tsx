import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LegalPage, parseLegalText } from "./LegalPage";
import { fillOwner } from "./legalText";

vi.mock("../../api/legal", () => ({
  getLegalOwner: vi
    .fn()
    .mockResolvedValue({ name: "Тестова Власниця", taxId: "0000000000", address: "м. Тест, 1" }),
}));

function renderPage(document: "terms" | "privacy") {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <MemoryRouter>
          <LegalPage document={document} />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("LegalPage", () => {
  it("shows the terms: free during launch, the refund rule and the owner from the server", async () => {
    renderPage("terms");
    expect(
      screen.getByRole("heading", { level: 1, name: uk.legalPage.termsTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText(/усі можливості Сервісу безкоштовні/)).toBeInTheDocument();
    expect(screen.getByText(/протягом 14 днів після першої оплати тарифу/)).toBeInTheDocument();
    expect(
      await screen.findByText(/^ФОП Тестова Власниця, РНОКПП 0000000000, м\. Тест, 1\./),
    ).toHaveTextContent("Підтримка: vedy.support@gmail.com і Telegram-бот @vedy_ua_bot.");
    expect(screen.queryByText(/\[|\{\{/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: uk.legalPage.privacyTitle })).toHaveAttribute(
      "href",
      "/privacy",
    );
  });

  it("shows the privacy policy with bold labels", () => {
    renderPage("privacy");
    expect(
      screen.getByRole("heading", { level: 1, name: uk.legalPage.privacyTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText("Дані акаунта:").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: uk.legalPage.termsTitle })).toHaveAttribute(
      "href",
      "/terms",
    );
  });

  it("keeps a neutral word in place of owner details the server doesn't have", () => {
    expect(
      fillOwner("{{OWNER_NAME}}, {{OWNER_TAX_ID}}, {{OWNER_ADDRESS}}", undefined, "уточнюється"),
    ).toBe("уточнюється, уточнюється, уточнюється");
  });

  it("groups consecutive bullets into one list", () => {
    expect(parseLegalText("## A\n\n- one\n- two\n\nText")).toEqual([
      { kind: "h2", text: "A" },
      { kind: "ul", items: ["one", "two"] },
      { kind: "p", text: "Text" },
    ]);
  });
});
