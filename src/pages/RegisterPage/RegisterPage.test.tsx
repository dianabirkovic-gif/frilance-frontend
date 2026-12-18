import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, register, type AuthResponse } from "../../api/auth";
import { ApiError, getStoredAccessToken, getStoredUser } from "../../api/client";
import { AuthProvider } from "../../hooks/AuthProvider";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { RegisterPage } from "./RegisterPage";

vi.mock("../../api/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/auth")>()),
  register: vi.fn(),
  getCurrentUser: vi.fn(),
}));

const registerMock = vi.mocked(register);
const getCurrentUserMock = vi.mocked(getCurrentUser);

const ACCESS = {
  CLIENTS: "FULL",
  CONTENT: "FULL",
  TARGET: "FULL",
  FINANCE: "FULL",
  ANALYTICS: "FULL",
} as const;

function authResponse(): AuthResponse {
  return {
    accessToken: "new-token",
    fullName: "Анна Коваль",
    role: "OWNER",
    access: { ...ACCESS },
  };
}

function renderPage() {
  render(
    <LocaleProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={["/register"]}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<div>Overview page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </LocaleProvider>,
  );
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText(uk.registerPage.fullName), {
    target: { value: "  Анна Коваль " },
  });
  fireEvent.change(screen.getByLabelText(uk.registerPage.email), {
    target: { value: "anna@studio.ua" },
  });
  fireEvent.change(screen.getByLabelText(uk.registerPage.password), {
    target: { value: "secret1" },
  });
  fireEvent.click(screen.getByLabelText(uk.registerPage.workModeAgency));
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: uk.registerPage.submitIdle }));
}

describe("RegisterPage", () => {
  beforeEach(() => {
    registerMock.mockReset();
    getCurrentUserMock.mockReset();
    getCurrentUserMock.mockResolvedValue({
      fullName: "Анна Коваль",
      role: "OWNER",
      access: { ...ACCESS },
    });
    window.localStorage.clear();
  });

  it("renders the form, both work modes, the consent links and the way back to login", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: uk.registerPage.title })).toBeInTheDocument();
    expect(screen.getByLabelText(uk.registerPage.workModeFreelancer)).not.toBeChecked();
    expect(screen.getByLabelText(uk.registerPage.workModeAgency)).not.toBeChecked();
    expect(screen.getByRole("link", { name: uk.registerPage.consentTerms })).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(screen.getByRole("link", { name: uk.registerPage.consentPrivacy })).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(screen.getByRole("link", { name: uk.registerPage.loginLink })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("names every invalid field in Ukrainian and sends nothing", () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(uk.registerPage.email), { target: { value: "anna@" } });
    fireEvent.change(screen.getByLabelText(uk.registerPage.password), {
      target: { value: "12345" },
    });
    submit();

    expect(screen.getByText(uk.registerPage.fullNameRequired)).toBeInTheDocument();
    expect(screen.getByText(uk.authForm.emailInvalid)).toBeInTheDocument();
    expect(screen.getByText(uk.authForm.passwordTooShort)).toBeInTheDocument();
    expect(screen.getByText(uk.registerPage.workModeRequired)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it("signs the new account in like login does and goes to the Overview", async () => {
    registerMock.mockResolvedValue(authResponse());
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByText("Overview page")).toBeInTheDocument();
    expect(registerMock).toHaveBeenCalledWith({
      fullName: "Анна Коваль",
      email: "anna@studio.ua",
      password: "secret1",
      workMode: "AGENCY",
    });
    expect(getStoredAccessToken()).toBe("new-token");
    expect(getStoredUser()?.role).toBe("OWNER");
  });

  it("says the email is taken on 409 and stays on the form", async () => {
    registerMock.mockRejectedValue(new ApiError(409, "Email is already registered"));
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.registerPage.emailTaken);
    expect(screen.queryByText("Overview page")).not.toBeInTheDocument();
    expect(getStoredAccessToken()).toBeNull();
  });

  it("shows the server's field details on a 400, never its bare English message", async () => {
    registerMock.mockRejectedValue(
      new ApiError(400, "Validation failed", null, ["email: некоректна адреса"]),
    );
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("email: некоректна адреса");
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
  });

  it("falls back to a generic message when the server can't be reached", async () => {
    registerMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(uk.registerPage.genericError);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: uk.registerPage.submitIdle })).toBeEnabled(),
    );
  });
});
