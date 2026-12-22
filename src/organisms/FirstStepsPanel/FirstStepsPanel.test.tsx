import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFirstSteps, hideFirstSteps } from "../../api/firstSteps";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { FirstStepsPanel } from "./FirstStepsPanel";

vi.mock("../../api/firstSteps", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/firstSteps")>()),
  getFirstSteps: vi.fn(),
  hideFirstSteps: vi.fn(),
}));

function renderPanel() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LocaleProvider>
          <FirstStepsPanel />
        </LocaleProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("FirstStepsPanel", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows what is done and links to the rest, and hides on request", async () => {
    vi.mocked(getFirstSteps).mockResolvedValue({
      show: true,
      steps: [
        { key: "CLIENT", done: true },
        { key: "POST", done: false },
        { key: "TELEGRAM", done: false },
      ],
    });
    vi.mocked(hideFirstSteps).mockResolvedValue({ show: false, steps: [] });
    renderPanel();

    expect(await screen.findByText(uk.firstSteps.title)).toBeInTheDocument();
    expect(screen.getByText("Зроблено 1 з 3")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: uk.firstSteps.go })).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: uk.firstSteps.hide }));
    await waitFor(() => expect(screen.queryByText(uk.firstSteps.title)).toBeNull());
  });

  it("shows nothing once closed", async () => {
    vi.mocked(getFirstSteps).mockResolvedValue({ show: false, steps: [] });
    renderPanel();
    await waitFor(() => expect(getFirstSteps).toHaveBeenCalled());
    expect(screen.queryByText(uk.firstSteps.title)).toBeNull();
  });
});
