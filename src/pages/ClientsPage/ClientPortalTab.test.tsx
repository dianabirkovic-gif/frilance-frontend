import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addPortalPerson, getPortalPeople, type PortalPerson } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { ClientPortalTab } from "./ClientPortalTab";

vi.mock("../../api/portal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/portal")>()),
  getPortalPeople: vi.fn(),
  addPortalPerson: vi.fn(),
}));

const person = (overrides: Partial<PortalPerson> = {}): PortalPerson => ({
  id: "p1",
  name: "Олена",
  role: "OWNER",
  token: "t".repeat(43),
  createdAt: "2026-12-22T10:00:00Z",
  canApprove: true,
  seeAds: true,
  seePayments: true,
  canRequest: true,
  ...overrides,
});

function renderTab() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <ClientPortalTab clientId="c1" canEdit />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("ClientPortalTab", () => {
  beforeEach(() => {
    vi.mocked(getPortalPeople).mockReset();
    vi.mocked(addPortalPerson).mockReset();
  });

  it("lists each person with their own link and access", async () => {
    vi.mocked(getPortalPeople).mockResolvedValue([
      person(),
      person({ id: "p2", name: "Ігор", role: "MANAGER", token: "m".repeat(43), canApprove: false, seePayments: false }),
    ]);
    renderTab();

    expect(await screen.findByText("Олена · Власник")).toBeInTheDocument();
    expect(screen.getByText("Ігор · Менеджер")).toBeInTheDocument();
    expect(screen.getByText("Бачити результати реклами · Надсилати запити")).toBeInTheDocument();
  });

  it("adds a manager with the manager's access to start from", async () => {
    vi.mocked(getPortalPeople).mockResolvedValue([]);
    vi.mocked(addPortalPerson).mockResolvedValue(person({ role: "MANAGER" }));
    renderTab();

    fireEvent.click(await screen.findByRole("button", { name: "+ Додати людину" }));
    fireEvent.change(screen.getByPlaceholderText("Наприклад, Олена"), { target: { value: "Ігор" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "MANAGER" } });
    fireEvent.click(screen.getByRole("button", { name: "Зберегти" }));

    await waitFor(() =>
      expect(addPortalPerson).toHaveBeenCalledWith("c1", {
        name: "Ігор",
        role: "MANAGER",
        canApprove: false,
        seeAds: true,
        approveTypes: [],
        seePayments: false,
        canRequest: true,
      }),
    );
  });
});
