import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as meta from "../../api/meta";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { ClientMetaSection } from "./ClientMetaSection";

vi.mock("../../api/meta", () => ({
  getMetaStatus: vi.fn(),
  getMetaAccounts: vi.fn().mockResolvedValue({
    adAccounts: [{ id: "act_111", name: "Кав'ярня Зерно" }],
    instagramAccounts: [{ id: "1784", name: "@zerno.coffee" }],
  }),
  getMetaLink: vi.fn().mockResolvedValue({ adAccountId: null, instagramAccountId: null }),
  saveMetaLink: vi.fn().mockImplementation((_id, link) => Promise.resolve(link)),
}));

function renderSection() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <ClientMetaSection clientId="c1" />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("ClientMetaSection", () => {
  it("lets the owner pick the client's ad account and Instagram", async () => {
    vi.mocked(meta.getMetaStatus).mockResolvedValue({ available: true });
    renderSection();
    const ad = await screen.findByLabelText("Рекламний кабінет");
    await screen.findByRole("option", { name: "Кав'ярня Зерно" });
    fireEvent.change(ad, { target: { value: "act_111" } });
    fireEvent.change(screen.getByLabelText("Instagram"), { target: { value: "1784" } });
    fireEvent.click(screen.getByRole("button", { name: "Зберегти" }));
    await waitFor(() =>
      expect(meta.saveMetaLink).toHaveBeenCalledWith("c1", {
        adAccountId: "act_111",
        instagramAccountId: "1784",
      }),
    );
    expect(await screen.findByText("Збережено")).toBeInTheDocument();
  });

  it("shows nothing where Meta isn't connected for this workspace", async () => {
    vi.mocked(meta.getMetaStatus).mockResolvedValue({ available: false });
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleProvider>
          <ClientMetaSection clientId="c1" />
        </LocaleProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(meta.getMetaStatus).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
