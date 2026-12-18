import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LegalPage, parseLegalText } from "./LegalPage";

function renderPage(document: "terms" | "privacy") {
  render(
    <LocaleProvider>
      <MemoryRouter>
        <LegalPage document={document} />
      </MemoryRouter>
    </LocaleProvider>,
  );
}

describe("LegalPage", () => {
  it("shows the terms with the agreed prices and trial", () => {
    renderPage("terms");
    expect(screen.getByRole("heading", { level: 1, name: uk.legalPage.termsTitle })).toBeInTheDocument();
    expect(screen.getByText(/«Фрілансер» 299 грн на місяць, «Агенція» 699 грн на місяць/)).toBeInTheDocument();
    expect(screen.getByText(/пробний період на 14 днів/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: uk.legalPage.privacyTitle })).toHaveAttribute("href", "/privacy");
  });

  it("shows the privacy policy with bold labels", () => {
    renderPage("privacy");
    expect(screen.getByRole("heading", { level: 1, name: uk.legalPage.privacyTitle })).toBeInTheDocument();
    expect(screen.getByText("Дані акаунта:").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: uk.legalPage.termsTitle })).toHaveAttribute("href", "/terms");
  });

  it("groups consecutive bullets into one list", () => {
    expect(parseLegalText("## A\n\n- one\n- two\n\nText")).toEqual([
      { kind: "h2", text: "A" },
      { kind: "ul", items: ["one", "two"] },
      { kind: "p", text: "Text" },
    ]);
  });
});
