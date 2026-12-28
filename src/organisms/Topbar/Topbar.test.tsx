import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { Topbar } from "./Topbar";

const logout = vi.fn();
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ logout }),
}));

describe("Topbar", () => {
  it("signs out, forgets the cached data and goes to the sign-in page", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["clients"], [{ id: "c-1" }]);
    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LocaleProvider>
            <MemoryRouter initialEntries={["/clients"]}>
              <Routes>
                <Route path="/clients" element={<Topbar title="Клієнти" subtitle="" />} />
                <Route path="/login" element={<div>сторінка входу</div>} />
              </Routes>
            </MemoryRouter>
          </LocaleProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    // Diana, Dec 28: the theme switch lives in «Налаштування», not in the top bar.
    expect(screen.queryByRole("button", { name: uk.themeToggle.ariaLabel })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: uk.topbar.logoutLabel }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(["clients"])).toBeUndefined();
    expect(screen.getByText("сторінка входу")).toBeInTheDocument();
  });
});
