import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { RequireAuth, SHOW_FRONT_PAGE } from "../../guards/RequireAuth/RequireAuth";
import { AuthProvider } from "../../hooks/AuthProvider";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LandingPage } from "./LandingPage";

describe("LandingPage", () => {
  it("says what Vedy is, shows the free plan and the way in", () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <LandingPage />
        </LocaleProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: uk.landing.title })).toBeInTheDocument();
    expect(screen.getByText("0 грн")).toBeInTheDocument();
    expect(screen.getByText("Скільки завгодно клієнтів")).toBeInTheDocument();
    expect(screen.queryByText(/Pro|назавжди|До 3 клієнтів/)).toBeNull();
    expect(screen.queryByText(/299|699/)).toBeNull();
    for (const link of screen.getAllByRole("link", { name: uk.landing.tryFree })) {
      expect(link).toHaveAttribute("href", "/register");
    }
    expect(screen.getByRole("link", { name: uk.landing.login })).toHaveAttribute("href", "/login");
  });

  it.skipIf(!SHOW_FRONT_PAGE)("is where a signed-out visitor to the bare address lands", () => {
    localStorage.clear();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <LocaleProvider>
          <AuthProvider>
            <Routes>
              <Route path="/welcome" element={<LandingPage />} />
              <Route path="/login" element={<p>login</p>} />
              <Route
                path="/"
                element={
                  <RequireAuth>
                    <p>app</p>
                  </RequireAuth>
                }
              />
            </Routes>
          </AuthProvider>
        </LocaleProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: uk.landing.title })).toBeInTheDocument();
  });
});
