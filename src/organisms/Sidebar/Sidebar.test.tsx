import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { SubscriptionResponse } from "../../api/billing";
import { visibleNavGroups } from "../../config/navItems/navItems";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { interpolate } from "../../i18n/interpolate";
import { uk } from "../../i18n/locales/uk";
import { Sidebar } from "./Sidebar";

// The trial pill only exists once paid plans are on sale; while everything is free
// for the launch the sidebar hides it (see Sidebar.launch.test.tsx).
vi.mock("../../config/launch", () => ({ LAUNCH_FREE: false }));

function renderSidebar(
  subscription: Pick<SubscriptionResponse, "status" | "daysLeft"> | null,
  userRole: "OWNER" | "FREELANCER" = "OWNER",
) {
  return render(
    <LocaleProvider>
      <MemoryRouter>
        <Sidebar
          userName="Діана"
          userRole={userRole}
          navGroups={visibleNavGroups(() => true, true, false)}
          subscription={subscription}
        />
      </MemoryRouter>
    </LocaleProvider>,
  );
}

describe("Sidebar", () => {
  it("names a freelancer's account as a freelancer's and an owner's as an agency", () => {
    const { unmount } = renderSidebar(null, "FREELANCER");
    // Once as the mode, once as the role under the name.
    expect(screen.getAllByText(uk.workspace.freelancer)).toHaveLength(2);
    expect(screen.queryByText(uk.workspace.agency)).not.toBeInTheDocument();
    unmount();
    renderSidebar(null, "OWNER");
    expect(screen.getByText(uk.workspace.agency)).toBeInTheDocument();
  });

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
