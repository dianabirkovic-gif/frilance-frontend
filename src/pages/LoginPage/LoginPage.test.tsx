import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LoginPage } from "./LoginPage";

vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ login: vi.fn() }) }));

describe("LoginPage", () => {
  it("links to password recovery and to sign-up", () => {
    render(
      <LocaleProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </LocaleProvider>,
    );

    expect(screen.getByRole("button", { name: uk.loginPage.submitIdle })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: uk.loginPage.forgotPassword })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.getByText(uk.loginPage.noAccount)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: uk.loginPage.registerLink })).toHaveAttribute(
      "href",
      "/register",
    );
  });
});
