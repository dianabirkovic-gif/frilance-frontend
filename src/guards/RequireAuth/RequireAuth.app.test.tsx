import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RequireAuth } from "./RequireAuth";

vi.mock("../../config/platform", () => ({ IS_NATIVE_APP: true }));
vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<RequireAuth><p>огляд</p></RequireAuth>} />
        <Route path="/clients" element={<RequireAuth><p>клієнти</p></RequireAuth>} />
        <Route path="/login" element={<p>вхід</p>} />
        <Route path="/welcome" element={<p>титульна</p>} />
        <Route path="/portal/:token" element={<p>кабінет клієнта</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => window.localStorage.clear());

describe("RequireAuth in the iPhone app", () => {
  it("opens on sign-in, never on the site's front page", () => {
    renderAt("/");
    expect(screen.getByText("вхід")).toBeInTheDocument();
  });

  it("opens a client's saved cabinet straight away", () => {
    window.localStorage.setItem("vedy.clientCabinets", JSON.stringify([{ token: "t1", clientName: "Зерно", agencyName: null }]));
    renderAt("/");
    expect(screen.getByText("кабінет клієнта")).toBeInTheDocument();
  });

  it("still sends a deeper address to sign-in", () => {
    window.localStorage.setItem("vedy.clientCabinets", JSON.stringify([{ token: "t1", clientName: "Зерно", agencyName: null }]));
    renderAt("/clients");
    expect(screen.getByText("вхід")).toBeInTheDocument();
  });
});
