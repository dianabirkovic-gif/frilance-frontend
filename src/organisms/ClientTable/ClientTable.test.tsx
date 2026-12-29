import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ClientListItem } from "../../api/clients";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ClientTable } from "./ClientTable";

const sample: ClientListItem = {
  id: "1",
  name: "MUSE'23",
  niche: "Beauty-простір",
  assignees: [{ id: "u1", name: "Оксана", initials: "ОК", role: "SMM" as const }],
  status: "ACTIVE",
  nextPostLabel: "Пн, Reels",
  monthlyRevenue: 32000,
  revenueScope: "AGENCY",
  lastActivityLabel: "2 год тому",
};

describe("ClientTable", () => {
  it("renders each client's name, assignee and revenue (desktop table + mobile cards)", () => {
    render(
      <LocaleProvider>
        <ClientTable clients={[sample]} onSelectClient={vi.fn()} />
      </LocaleProvider>,
    );

    expect(screen.getAllByText(sample.name).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText("Оксана").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₴32 000").length).toBeGreaterThan(0);
  });

  it("shows a placeholder for a client with no revenue yet", () => {
    render(
      <LocaleProvider>
        <ClientTable clients={[{ ...sample, monthlyRevenue: null }]} onSelectClient={vi.fn()} />
      </LocaleProvider>,
    );

    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("shows an empty state instead of an empty table when there are no clients", () => {
    render(
      <LocaleProvider>
        <ClientTable clients={[]} onSelectClient={vi.fn()} />
      </LocaleProvider>,
    );

    expect(screen.getByText(uk.clientTable.empty)).toBeInTheDocument();
  });

  it("«Запросити» opens the cabinet invite, not the card, and isn't offered for archived clients", () => {
    const onSelectClient = vi.fn();
    const onInvite = vi.fn();
    render(
      <LocaleProvider>
        <ClientTable
          clients={[sample, { ...sample, id: "2", name: "Архівний", status: "ARCHIVED" }]}
          onSelectClient={onSelectClient}
          onInvite={onInvite}
        />
      </LocaleProvider>,
    );

    const buttons = screen.getAllByRole("button", {
      name: `${uk.clientTable.invite}: ${sample.name}`,
    });
    fireEvent.click(buttons[0]);
    expect(onInvite).toHaveBeenCalledWith(sample);
    expect(onSelectClient).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: `${uk.clientTable.invite}: Архівний` })).toBeNull();
  });
});
