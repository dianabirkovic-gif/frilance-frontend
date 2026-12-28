import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteAccount } from "../../api/account";
import { ApiError } from "../../api/client";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { DeleteAccountCard } from "./DeleteAccountCard";

const logout = vi.fn();
let role = "OWNER";

vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ user: { role }, logout }),
}));

vi.mock("../../api/account", () => ({ deleteAccount: vi.fn() }));

function LoginProbe() {
  const location = useLocation();
  return <p>login {String((location.state as { accountDeleted?: boolean } | null)?.accountDeleted)}</p>;
}

function renderCard() {
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <LocaleProvider>
        <Routes>
          <Route path="/settings" element={<DeleteAccountCard />} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </LocaleProvider>
    </MemoryRouter>,
  );
}

const copy = uk.settingsPage.deleteAccount;

describe("DeleteAccountCard", () => {
  beforeEach(() => {
    logout.mockReset();
    vi.mocked(deleteAccount).mockReset();
  });

  it("says what goes for each kind of account", () => {
    role = "OWNER";
    renderCard();
    expect(screen.getByText(copy.hintOwner)).toBeInTheDocument();
  });

  it("tells a team member that only their own account goes", () => {
    role = "SMM";
    renderCard();
    expect(screen.getByText(copy.hintMember)).toBeInTheDocument();
  });

  it("asks for the password, deletes, signs out and says so on the login screen", async () => {
    role = "FREELANCER";
    vi.mocked(deleteAccount).mockResolvedValue(undefined);
    renderCard();
    expect(screen.getByText(copy.hintFreelancer)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    fireEvent.change(screen.getByLabelText(copy.password), { target: { value: "secret12" } });
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));

    await waitFor(() => expect(screen.getByText("login true")).toBeInTheDocument());
    expect(deleteAccount).toHaveBeenCalledWith("secret12");
    expect(logout).toHaveBeenCalled();
  });

  it("keeps the account on a wrong password", async () => {
    role = "OWNER";
    vi.mocked(deleteAccount).mockRejectedValue(new ApiError(400, "Wrong password", "WRONG_PASSWORD"));
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    fireEvent.change(screen.getByLabelText(copy.password), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));

    expect(await screen.findByRole("alert")).toHaveTextContent(copy.wrongPassword);
    expect(logout).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: copy.cancel }));
    expect(screen.getByRole("button", { name: copy.open })).toBeInTheDocument();
  });
});
