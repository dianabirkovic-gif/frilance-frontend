import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { RequireAuth, SHOW_FRONT_PAGE } from "../../guards/RequireAuth/RequireAuth";
import { AuthProvider } from "../../hooks/AuthProvider";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { LandingPage } from "./LandingPage";

describe("LandingPage", () => {
  it("opens with the client's approval, shows the everyday pains, the free price and the way in", () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <LandingPage />
        </LocaleProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: uk.landing.title })).toBeInTheDocument();
    expect(screen.queryByText(/Заробляй так само/)).toBeNull();
    expect(screen.getByText(/Скиньте ще раз/)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: uk.landing.features[0].title }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 грн")).toBeInTheDocument();
    expect(screen.queryByText(/Pro|назавжди|До 3 клієнтів/)).toBeNull();
    expect(screen.queryByText(/299|699/)).toBeNull();
    for (const name of [uk.landing.tryFree, uk.landing.finalCta]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", "/register");
    }
    expect(screen.getByRole("link", { name: uk.landing.login })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: uk.landing.terms })).toHaveAttribute("href", "/terms");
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
