import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPortalTelegram, startPortalTelegram, stopPortalTelegram } from "../../api/portal";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { PortalTelegram } from "./PortalTelegram";

vi.mock("../../api/portal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/portal")>()),
  getPortalTelegram: vi.fn(),
  startPortalTelegram: vi.fn(),
  stopPortalTelegram: vi.fn(),
}));

const copy = uk.clientPortal.telegram;

function renderBlock() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <PortalTelegram token="secret-token-123456789" />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("PortalTelegram", () => {
  beforeEach(() => vi.clearAllMocks());

  it("gets a bot link on the first tap and opens Telegram on the second", async () => {
    vi.mocked(getPortalTelegram).mockResolvedValue({ available: true, connected: false });
    vi.mocked(startPortalTelegram).mockResolvedValue({ url: "https://t.me/VedyBot?start=cABC" });
    renderBlock();

    fireEvent.click(await screen.findByRole("button", { name: copy.connect }));
    const open = await screen.findByRole("link", { name: copy.open });
    expect(open).toHaveAttribute("href", "https://t.me/VedyBot?start=cABC");
    expect(startPortalTelegram).toHaveBeenCalledWith("secret-token-123456789");
    expect(screen.getByText(copy.afterOpen)).toBeInTheDocument();
  });

  it("lets a connected person turn it off", async () => {
    vi.mocked(getPortalTelegram).mockResolvedValue({ available: true, connected: true });
    vi.mocked(stopPortalTelegram).mockResolvedValue({ available: true, connected: false });
    renderBlock();

    expect(await screen.findByText(copy.connected)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.turnOff }));
    expect(await screen.findByRole("button", { name: copy.connect })).toBeInTheDocument();
  });

  it("stays out of the way when the agency has no bot", async () => {
    vi.mocked(getPortalTelegram).mockResolvedValue({ available: false, connected: false });
    const { container } = renderBlock();
    await vi.waitFor(() => expect(getPortalTelegram).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
