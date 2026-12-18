import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { SubscriptionResponse } from "../../api/billing";
import { visibleNavGroups } from "../../config/navItems/navItems";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { interpolate } from "../../i18n/interpolate";
import { uk } from "../../i18n/locales/uk";
import { Sidebar } from "./Sidebar";

function renderSidebar(subscription: Pick<SubscriptionResponse, "status" | "daysLeft"> | null) {
  return render(
    <LocaleProvider>
      <MemoryRouter>
        <Sidebar
          userName="Діана"
          userRole="OWNER"
          navGroups={visibleNavGroups(() => true, true, false)}
          subscription={subscription}
        />
      </MemoryRouter>
    </LocaleProvider>,
  );
}

describe("Sidebar", () => {
  it("links the plan page for everyone", () => {
    renderSidebar(null);
    expect(screen.getByRole("link", { name: uk.nav.items.plan })).toHaveAttribute("href", "/plan");
  });

  it("shows the trial's days left as a link to the plan", () => {
    renderSidebar({ status: "TRIAL", daysLeft: 12 });
    const pill = screen.getByRole("link", { name: interpolate(uk.sidebar.trialPillTemplate, { count: 12 }) });
    expect(pill).toHaveAttribute("href", "/plan");
  });

  it("says when the trial has ended", () => {
    renderSidebar({ status: "EXPIRED", daysLeft: 0 });
    expect(screen.getByRole("link", { name: uk.sidebar.trialExpiredPill })).toHaveAttribute("href", "/plan");
  });

  it("shows no pill on a paid plan, or while the subscription is unknown", () => {
    const { unmount } = renderSidebar({ status: "ACTIVE", daysLeft: 30 });
    expect(screen.queryByText(/Пробний період/)).not.toBeInTheDocument();
    unmount();
    renderSidebar(null);
    expect(screen.queryByText(/Пробний період/)).not.toBeInTheDocument();
  });
});
