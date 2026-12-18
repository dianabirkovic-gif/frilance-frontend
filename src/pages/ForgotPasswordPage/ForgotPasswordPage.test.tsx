import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestPasswordReset } from "../../api/auth";
import { ApiError } from "../../api/client";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ForgotPasswordPage } from "./ForgotPasswordPage";

vi.mock("../../api/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/auth")>()),
  requestPasswordReset: vi.fn(),
}));

const requestMock = vi.mocked(requestPasswordReset);

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <MemoryRouter>
          <ForgotPasswordPage />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

function submitEmail(value: string) {
  fireEvent.change(screen.getByLabelText(uk.forgotPasswordPage.email), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: uk.forgotPasswordPage.submitIdle }));
}

describe("ForgotPasswordPage", () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it("renders the email form with a way back to login", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: uk.forgotPasswordPage.title })).toBeInTheDocument();
    expect(screen.getByText(uk.forgotPasswordPage.intro)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: uk.authForm.backToLogin })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.queryByText(uk.forgotPasswordPage.sent)).not.toBeInTheDocument();
  });

  it("rejects a malformed email without calling the server", () => {
    renderPage();
    submitEmail("anna@studio");

    expect(screen.getByText(uk.authForm.emailInvalid)).toBeInTheDocument();
    expect(requestMock).not.toHaveBeenCalled();
  });

  it("shows the same neutral confirmation after an accepted request", async () => {
    requestMock.mockResolvedValue(undefined);
    renderPage();
    submitEmail(" nobody-or-somebody@studio.ua ");

    expect(await screen.findByRole("status")).toHaveTextContent(uk.forgotPasswordPage.sent);
    expect(requestMock).toHaveBeenCalledWith({ email: "nobody-or-somebody@studio.ua" });
    expect(screen.queryByLabelText(uk.forgotPasswordPage.email)).not.toBeInTheDocument();
  });

  it("says to try later on 429, without the confirmation", async () => {
    requestMock.mockRejectedValue(new ApiError(429, "Too many attempts. Try again later."));
    renderPage();
    submitEmail("anna@studio.ua");

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.authForm.tooManyAttempts);
    expect(screen.queryByText(uk.forgotPasswordPage.sent)).not.toBeInTheDocument();
  });

  it("reports a failed request as a failure, not as a sent email", async () => {
    requestMock.mockRejectedValue(new ApiError(500, "Internal Server Error"));
    renderPage();
    submitEmail("anna@studio.ua");

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.forgotPasswordPage.genericError);
    expect(screen.queryByText(uk.forgotPasswordPage.sent)).not.toBeInTheDocument();
  });
});
