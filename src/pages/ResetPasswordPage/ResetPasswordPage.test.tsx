import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confirmPasswordReset } from "../../api/auth";
import { ApiError } from "../../api/client";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ResetPasswordPage } from "./ResetPasswordPage";

vi.mock("../../api/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/auth")>()),
  confirmPasswordReset: vi.fn(),
}));

const confirmMock = vi.mocked(confirmPasswordReset);

function renderPage(url = "/reset-password?token=abc123") {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <MemoryRouter initialEntries={[url]}>
          <ResetPasswordPage />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

function submitPasswords(newPassword: string, repeat: string) {
  fireEvent.change(screen.getByLabelText(uk.resetPasswordPage.newPassword), {
    target: { value: newPassword },
  });
  fireEvent.change(screen.getByLabelText(uk.resetPasswordPage.repeatPassword), {
    target: { value: repeat },
  });
  fireEvent.click(screen.getByRole("button", { name: uk.resetPasswordPage.submitIdle }));
}

describe("ResetPasswordPage", () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it("says the link is invalid straight away when the URL has no token", () => {
    renderPage("/reset-password");

    expect(screen.getByRole("alert")).toHaveTextContent(uk.resetPasswordPage.invalidLink);
    expect(screen.getByRole("link", { name: uk.resetPasswordPage.requestNewLink })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.queryByLabelText(uk.resetPasswordPage.newPassword)).not.toBeInTheDocument();
  });

  it("renders the two password fields when the link carries a token", () => {
    renderPage();

    expect(screen.getByLabelText(uk.resetPasswordPage.newPassword)).toBeInTheDocument();
    expect(screen.getByLabelText(uk.resetPasswordPage.repeatPassword)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("refuses a password shorter than 6 characters without calling the server", () => {
    renderPage();
    submitPasswords("12345", "12345");

    expect(screen.getByText(uk.authForm.passwordTooShort)).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it("refuses passwords that don't match without calling the server", () => {
    renderPage();
    submitPasswords("secret1", "secret2");

    expect(screen.getByText(uk.resetPasswordPage.mismatch)).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it("sends the token with the new password and points to login on success", async () => {
    confirmMock.mockResolvedValue(undefined);
    renderPage();
    submitPasswords("secret1", "secret1");

    expect(await screen.findByRole("status")).toHaveTextContent(uk.resetPasswordPage.success);
    expect(confirmMock).toHaveBeenCalledWith({ token: "abc123", newPassword: "secret1" });
    expect(screen.getByRole("link", { name: uk.resetPasswordPage.loginLink })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("treats a 400 as an invalid or expired link and offers a new one", async () => {
    confirmMock.mockRejectedValue(new ApiError(400, "Invalid or expired reset link"));
    renderPage();
    submitPasswords("secret1", "secret1");

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.resetPasswordPage.invalidLink);
    expect(screen.getByRole("link", { name: uk.resetPasswordPage.requestNewLink })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.queryByText("Invalid or expired reset link")).not.toBeInTheDocument();
  });

  it("keeps the form and says to try later on 429", async () => {
    confirmMock.mockRejectedValue(new ApiError(429, "Too many attempts. Try again later."));
    renderPage();
    submitPasswords("secret1", "secret1");

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.authForm.tooManyAttempts);
    expect(screen.getByLabelText(uk.resetPasswordPage.newPassword)).toBeInTheDocument();
  });
});
