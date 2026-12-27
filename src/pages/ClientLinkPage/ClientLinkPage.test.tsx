import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { getPortal, type Portal } from "../../api/portal";
import { savedCabinets } from "../../config/clientCabinets";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ClientLinkPage } from "./ClientLinkPage";

vi.mock("../../api/portal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/portal")>()),
  getPortal: vi.fn(),
}));

const getMock = vi.mocked(getPortal);
const copy = uk.clientLink;

function renderPage() {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={["/client"]}>
        <Routes>
          <Route path="/client" element={<ClientLinkPage />} />
          <Route path="/portal/:token" element={<p>кабінет відкрито</p>} />
        </Routes>
      </MemoryRouter>
    </LocaleProvider>,
  );
}

function submit(link: string) {
  fireEvent.change(screen.getByLabelText(copy.linkLabel, { exact: false }), { target: { value: link } });
  fireEvent.click(screen.getByRole("button", { name: copy.submitIdle }));
}

afterEach(() => {
  window.localStorage.clear();
  getMock.mockReset();
});

describe("ClientLinkPage", () => {
  it("opens the cabinet and keeps it on the phone when the link works", async () => {
    getMock.mockResolvedValue({ clientName: "Lumi", agencyName: "Money Agency" } as Portal);
    renderPage();
    submit("https://vedy.com.ua/portal/AbC123xyz789QWErty");
    expect(await screen.findByText("кабінет відкрито")).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith("AbC123xyz789QWErty", expect.stringMatching(/^\d{4}-\d{2}$/));
    expect(savedCabinets()).toEqual([{ token: "AbC123xyz789QWErty", clientName: "Lumi", agencyName: "Money Agency" }]);
  });

  it("says so when the text is not a cabinet link, without asking the server", () => {
    renderPage();
    submit("https://vedy.com.ua/login");
    expect(screen.getByText(copy.notALink)).toBeInTheDocument();
    expect(getMock).not.toHaveBeenCalled();
  });

  it("says the link no longer works when the server does not know it", async () => {
    getMock.mockRejectedValue(new ApiError(404, "Not found"));
    renderPage();
    submit("AbC123xyz789QWErty");
    expect(await screen.findByText(copy.linkNotValid)).toBeInTheDocument();
    expect(savedCabinets()).toEqual([]);
  });

  it("lists cabinets already on the phone", () => {
    window.localStorage.setItem(
      "vedy.clientCabinets",
      JSON.stringify([{ token: "t1", clientName: "Зерно", agencyName: "Money Agency" }]),
    );
    renderPage();
    expect(screen.getByRole("link", { name: /Зерно/ })).toHaveAttribute("href", "/portal/t1");
  });

  it("waits for the check before letting the client press again", async () => {
    getMock.mockReturnValue(new Promise(() => {}));
    renderPage();
    submit("AbC123xyz789QWErty");
    await waitFor(() => expect(screen.getByRole("button", { name: copy.submitLoading })).toBeDisabled());
  });
});
