import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../hooks/AuthProvider";
import { LocaleProvider } from "../i18n/LocaleProvider";
import { ThemeProvider } from "../theme/ThemeProvider";
import { RouterProvider } from "react-router-dom";
import { DEMO_CABINET_TOKEN, demoAnswer, installDemoApi } from "./demoApi";

// The demo is an iPhone-app build: its router has the client sign-in screen.
vi.mock("../config/platform", () => ({ IS_NATIVE_APP: true }));

// The app build's absolute API address, set before any module reads it.
vi.hoisted(() => {
  (import.meta.env as Record<string, string>).VITE_API_BASE_URL = "https://vedy.com.ua/api/v1";
});

const realFetch = window.fetch;

// A phone: every width query is false, so the shell draws the mobile header and tab bar.
Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  window.fetch = realFetch;
  window.localStorage.clear();
});

describe("demo data for the app's screenshots", () => {
  it("answers the calls the main screens make and nothing else", () => {
    const today = new Date(2026, 11, 27);
    expect(demoAnswer("GET", "https://vedy.com.ua/api/v1/auth/me", today)).toMatchObject({ role: "OWNER" });
    expect(demoAnswer("GET", "https://vedy.com.ua/api/v1/clients", today)).toHaveLength(4);
    const plan = demoAnswer("GET", "https://vedy.com.ua/api/v1/content-plan?month=2026-12", today) as {
      posts: { scheduledDate: string }[];
    };
    expect(plan.posts.length).toBeGreaterThan(0);
    expect(plan.posts.every((post) => post.scheduledDate.startsWith("2026-12"))).toBe(true);
    expect(demoAnswer("GET", "https://vedy.com.ua/api/v1/finance", today)).toBeUndefined();
  });

  // The screenshots are taken by a machine nobody watches: a screen that crashes on the demo
  // data would only show up as a blank picture. So each one is rendered here through the real
  // router, with the demo standing in for the server.
  it.each([
    ["/", "Студія краси Lumi"],
    ["/clients", "Кав'ярня «Зерно»"],
    // The post planned for today: the week view always shows it, whatever day the tests run.
    ["/content", "Новорічні знижки на номери"],
    ["/client", "Вхід для клієнта"],
    [`/portal/${DEMO_CABINET_TOKEN}`, "Студія краси Lumi"],
  ])("renders %s from the demo data", async (path, text) => {
    installDemoApi();
    window.history.pushState({}, "", path);
    const { router } = await import("../router");
    await router.navigate(path);
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <RouterProvider router={router} />
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );
    expect((await screen.findAllByText(text, {}, { timeout: 15000 })).length).toBeGreaterThan(0);
  }, 30000);
});
