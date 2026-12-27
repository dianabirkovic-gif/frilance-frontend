import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getClientAgreement,
  getClientRequests,
  saveClientAgreement,
  updateClientRequestStatus,
  type ClientRequest,
} from "../../api/clientWork";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ClientRequestsTab } from "./ClientRequestsTab";

vi.mock("../../api/clientWork", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/clientWork")>()),
  getClientRequests: vi.fn(),
  updateClientRequestStatus: vi.fn(),
  getClientAgreement: vi.fn(),
  saveClientAgreement: vi.fn(),
}));

const request = (overrides: Partial<ClientRequest> = {}): ClientRequest => ({
  id: "r1",
  clientId: "c1",
  title: "Сторіс про акцію",
  details: "До п’ятниці",
  urgent: true,
  status: "NEW",
  createdAt: "2026-12-19T10:00:00Z",
  doneAt: null,
  ...overrides,
});

function renderTab(canEdit = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <ClientRequestsTab clientId="c1" canEdit={canEdit} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("ClientRequestsTab", () => {
  beforeEach(() => {
    vi.mocked(getClientRequests).mockReset();
    vi.mocked(updateClientRequestStatus).mockReset();
    vi.mocked(getClientAgreement).mockReset();
    vi.mocked(saveClientAgreement).mockReset();
    vi.mocked(getClientAgreement).mockResolvedValue({ text: null, updatedAt: null });
  });

  it("shows the client's urgent request and takes it into work", async () => {
    vi.mocked(getClientRequests).mockResolvedValue([request()]);
    vi.mocked(updateClientRequestStatus).mockResolvedValue(request({ status: "IN_PROGRESS" }));
    renderTab();

    expect(await screen.findByText("Сторіс про акцію")).toBeInTheDocument();
    expect(screen.getByText(uk.clientWork.urgent)).toBeInTheDocument();
    expect(screen.getByText(uk.clientWork.status.NEW)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: uk.clientWork.take }));
    await waitFor(() =>
      expect(updateClientRequestStatus).toHaveBeenCalledWith("r1", "IN_PROGRESS", undefined),
    );
    expect(await screen.findByText(uk.clientWork.status.IN_PROGRESS)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: uk.clientWork.done })).toBeInTheDocument();
  });

  it("answers a request in words and says when it can't be done", async () => {
    vi.mocked(getClientRequests).mockResolvedValue([request()]);
    vi.mocked(updateClientRequestStatus).mockResolvedValue(
      request({
        status: "DECLINED",
        reply: "Не входить у пакет",
        repliedAt: "2026-12-27T18:00:00Z",
      }),
    );
    renderTab();
    fireEvent.click(await screen.findByRole("button", { name: uk.clientWork.replyOpen }));

    // No reason, no «Не можемо виконати».
    fireEvent.click(screen.getByRole("button", { name: uk.clientWork.replyDecline }));
    expect(screen.getByText(uk.clientWork.replyNeeded)).toBeInTheDocument();
    expect(updateClientRequestStatus).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(uk.clientWork.replyLabel), {
      target: { value: "Не входить у пакет" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.clientWork.replyDecline }));
    await waitFor(() =>
      expect(updateClientRequestStatus).toHaveBeenCalledWith(
        "r1",
        "DECLINED",
        "Не входить у пакет",
      ),
    );
    expect(await screen.findByText("Не входить у пакет")).toBeInTheDocument();
    expect(screen.getByText(uk.clientWork.status.DECLINED)).toBeInTheDocument();
  });

  it("writes down the agreements", async () => {
    vi.mocked(getClientRequests).mockResolvedValue([]);
    vi.mocked(saveClientAgreement).mockResolvedValue({
      text: "12 постів на місяць",
      updatedAt: "2026-12-19T11:00:00Z",
    });
    renderTab();

    expect(await screen.findByText(uk.clientWork.empty)).toBeInTheDocument();
    const editor = await screen.findByRole("textbox", { name: uk.clientWork.agreementsTitle });
    const save = screen.getByRole("button", { name: uk.clientWork.save });
    expect(save).toBeDisabled();

    fireEvent.change(editor, { target: { value: "12 постів на місяць" } });
    fireEvent.click(save);
    await waitFor(() =>
      expect(saveClientAgreement).toHaveBeenCalledWith("c1", "12 постів на місяць"),
    );
    expect(await screen.findByText(uk.clientWork.saved)).toBeInTheDocument();
  });

  it("only shows the agreements and no buttons without edit rights", async () => {
    vi.mocked(getClientRequests).mockResolvedValue([request()]);
    vi.mocked(getClientAgreement).mockResolvedValue({
      text: "Оплата до 5 числа",
      updatedAt: "2026-12-19T11:00:00Z",
    });
    renderTab(false);

    expect(await screen.findByText("Оплата до 5 числа")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: uk.clientWork.take })).not.toBeInTheDocument();
  });
});
