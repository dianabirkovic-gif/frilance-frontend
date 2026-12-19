import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deactivateTeamMember, getTeam, reactivateTeamMember, type TeamMember } from "../../api/team";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { interpolate } from "../../i18n/interpolate";
import { uk } from "../../i18n/locales/uk";
import { PageHeaderProvider } from "../../templates/AppShell/PageHeaderContext";
import { TeamPage } from "./TeamPage";

vi.mock("../../api/team", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/team")>()),
  getTeam: vi.fn(),
  deactivateTeamMember: vi.fn(),
  reactivateTeamMember: vi.fn(),
}));
vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ user: { fullName: "Діана", role: "OWNER", access: {} } }) }));
vi.mock("../../templates/AppShell/PageFabContext", () => ({ usePageFab: () => undefined }));

const ACCESS = { CLIENTS: "FULL", CONTENT: "FULL", TARGET: "NONE", FINANCE: "NONE", ANALYTICS: "NONE" } as const;

function member(id: string, fullName: string, overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id,
    fullName,
    email: `${id}@example.com`,
    role: "SMM",
    status: "ACTIVE",
    loadPercent: 40,
    clientCount: 2,
    access: { ...ACCESS },
    ...overrides,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <PageHeaderProvider>
          <TeamPage />
        </PageHeaderProvider>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("TeamPage removing a member", () => {
  beforeEach(() => {
    vi.mocked(getTeam).mockResolvedValue([member("lera", "Лера"), member("alina", "Аліна")]);
  });

  it("removes a member, hands their clients to the person picked and says so", async () => {
    vi.mocked(deactivateTeamMember).mockResolvedValue({
      member: member("lera", "Лера", { status: "DEACTIVATED" }),
      clientCount: 2,
      replacementName: "Аліна",
    });
    const { container } = renderPage();

    const leraRow = (await within(container).findAllByText("Лера"))[0].closest("tr") as HTMLElement;
    fireEvent.click(within(leraRow).getByRole("button", { name: uk.teamTable.removeAction }));

    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(interpolate(uk.teamPage.removeMessageTemplate, { name: "Лера" }))).toBeInTheDocument();
    const select = within(dialog).getByLabelText(uk.teamPage.replacementLabel) as HTMLSelectElement;
    // Only other active people can take over, never the person leaving.
    expect(within(select).queryByText("Лера")).not.toBeInTheDocument();
    fireEvent.change(select, { target: { value: "alina" } });
    fireEvent.click(within(dialog).getByRole("button", { name: uk.teamPage.removeConfirm }));

    await waitFor(() => expect(vi.mocked(deactivateTeamMember)).toHaveBeenCalledWith("lera", "alina"));
    expect(
      await screen.findByText(
        `${interpolate(uk.teamPage.removedTemplate, { name: "Лера" })} ${interpolate(uk.teamPage.handedOverTemplate, {
          count: 2,
          replacement: "Аліна",
        })}`,
      ),
    ).toBeInTheDocument();
  });

  it("gives a removed member access back", async () => {
    vi.mocked(getTeam).mockResolvedValue([member("lera", "Лера", { status: "DEACTIVATED" }), member("alina", "Аліна")]);
    vi.mocked(reactivateTeamMember).mockResolvedValue(member("lera", "Лера"));
    const { container } = renderPage();

    const button = (await within(container).findAllByRole("button", { name: uk.teamTable.reactivateAction }))[0];
    fireEvent.click(button);

    await waitFor(() => expect(vi.mocked(reactivateTeamMember)).toHaveBeenCalled());
    expect(vi.mocked(reactivateTeamMember).mock.calls[0][0]).toBe("lera");
    expect(await screen.findByText(interpolate(uk.teamPage.reactivatedTemplate, { name: "Лера" }))).toBeInTheDocument();
  });
});
