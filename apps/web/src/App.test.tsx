import { cleanup, render, screen } from "@testing-library/react";
import { Tooltip } from "radix-ui";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

// The landing page (lazy, with the engine-drawn showcases) is covered by its own checks; here only
// the routing to it matters.
vi.mock("./pages/LandingPage.tsx", () => ({
  LandingPage: () => <h1>Lumacut landing</h1>,
}));
import { AppRoutes } from "./App.tsx";
import { useAuthStore } from "./stores/auth.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderAt(path: string) {
  return render(
    <Tooltip.Provider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </Tooltip.Provider>,
  );
}

describe("routing", () => {
  it("shows signed-out visitors the landing page at /", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "Lumacut landing" })).toBeTruthy();
  });

  it("shows the login page with the stack's health under System status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json({ status: "ok", checks: { database: { status: "ok", detail: null } } }),
        ),
      ),
    );
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    renderAt("/login");
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeTruthy();
    expect(screen.getByText("System status")).toBeTruthy();
    expect(await screen.findByText("All services are healthy.")).toBeTruthy();
  });

  it("offers registration from the login page", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    renderAt("/register");
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
  });
});
