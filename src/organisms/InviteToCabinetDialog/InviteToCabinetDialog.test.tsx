import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addPortalPerson, getPortalPeople, type PortalPerson } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { InviteToCabinetDialog, type InviteTarget } from "./InviteToCabinetDialog";

vi.mock("../../api/portal", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../api/portal")>();
  return { ...actual, getPortalPeople: vi.fn(), addPortalPerson: vi.fn() };
});

const copy = uk.inviteDialog;

function person(overrides: Partial<PortalPerson>): PortalPerson {
  return {
    id: "p1",
    name: null,
    role: "OWNER",
    token: "tok-owner",
    createdAt: "2026-12-29T09:00:00Z",
    canApprove: true,
    seeAds: true,
    seePayments: true,
    canRequest: true,
    ...overrides,
  };
}

function renderDialog(target: InviteTarget, canEdit = true) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <InviteToCabinetDialog target={target} canEdit={canEdit} onClose={onClose} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
  return onClose;
}

describe("InviteToCabinetDialog", () => {
  beforeEach(() => {
    vi.mocked(getPortalPeople).mockReset();
    vi.mocked(addPortalPerson).mockReset();
  });

  it("uses the owner's existing link in a ready message and copies it", async () => {
    vi.mocked(getPortalPeople).mockResolvedValue([
      person({ id: "p2", role: "MANAGER", token: "tok-manager", name: "Ігор" }),
      person({ name: "Олена" }),
    ]);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    renderDialog({ id: "c1", name: "Кав'ярня" });

    const message = (await screen.findByLabelText(copy.messageLabel)) as HTMLTextAreaElement;
    expect(message.value).toContain(`${window.location.origin}/portal/tok-owner`);
    expect(message.value).toContain("без реєстрації й пароля");
    expect(screen.getByText(/Посилання для: Олена · Власник/)).toBeInTheDocument();
    expect(addPortalPerson).not.toHaveBeenCalled();

    fireEvent.change(message, { target: { value: "Мій текст" } });
    fireEvent.click(screen.getByRole("button", { name: copy.copy }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Мій текст"));
    expect(await screen.findByText(copy.copied)).toBeInTheDocument();
  });

  it("makes the owner's link when the client has none yet", async () => {
    vi.mocked(getPortalPeople)
      .mockResolvedValueOnce([])
      .mockResolvedValue([person({ token: "tok-new" })]);
    vi.mocked(addPortalPerson).mockResolvedValue(person({ token: "tok-new" }));

    renderDialog({ id: "c1", name: "Кав'ярня" });

    const message = (await screen.findByLabelText(copy.messageLabel)) as HTMLTextAreaElement;
    expect(message.value).toContain("/portal/tok-new");
    expect(addPortalPerson).toHaveBeenCalledTimes(1);
    expect(vi.mocked(addPortalPerson).mock.calls[0][1]).toMatchObject({
      role: "OWNER",
      canApprove: true,
    });
  });

  it("right after adding a client, asks first and makes nothing on «Пізніше»", () => {
    const onClose = renderDialog({ id: "c1", name: "Кав'ярня", offer: true });

    expect(screen.getByText("Клієнта «Кав'ярня» додано")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.offerLater }));
    expect(onClose).toHaveBeenCalled();
    expect(getPortalPeople).not.toHaveBeenCalled();
    expect(addPortalPerson).not.toHaveBeenCalled();
  });

  it("without the right to edit clients, makes no link", async () => {
    vi.mocked(getPortalPeople).mockResolvedValue([]);
    renderDialog({ id: "c1", name: "Кав'ярня" }, false);

    expect(await screen.findByText(copy.noRights)).toBeInTheDocument();
    expect(addPortalPerson).not.toHaveBeenCalled();
  });
});
