import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { visibleNavGroups } from "../../config/navItems/navItems";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { Sidebar } from "./Sidebar";

describe("Sidebar while everything is free for the launch", () => {
  it("shows no trial pill, even for an account still counting trial days", () => {
    render(
      <LocaleProvider>
        <MemoryRouter>
          <Sidebar
            userName="Діана"
            userRole="OWNER"
            navGroups={visibleNavGroups(() => true, true, false)}
            subscription={{ status: "TRIAL", daysLeft: 12 }}
          />
        </MemoryRouter>
      </LocaleProvider>,
    );
    expect(screen.queryByText(/Пробний період/)).not.toBeInTheDocument();
    expect(screen.queryByText(uk.sidebar.trialExpiredPill)).not.toBeInTheDocument();
  });
});
