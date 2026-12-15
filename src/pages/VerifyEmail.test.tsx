import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import VerifyEmail from "./VerifyEmail";

const { verifyEmailMock, authState } = vi.hoisted(() => ({
  verifyEmailMock: vi.fn(),
  authState: { isAuthenticated: false, loading: false },
}));

vi.mock("@/services/auth.service", () => ({
  authService: { verifyEmail: verifyEmailMock, resendVerificationEmail: vi.fn() },
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => authState,
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("VerifyEmail (F-H1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.isAuthenticated = false;
    authState.loading = false;
  });

  it("does not call the API on page load", () => {
    renderAt("/verify-email/abc123");
    expect(screen.getByRole("button", { name: /verify my email/i })).toBeInTheDocument();
    expect(verifyEmailMock).not.toHaveBeenCalled();
  });

  it("verifies with the token when the button is clicked", async () => {
    verifyEmailMock.mockResolvedValue({ data: { status: "success" } });
    renderAt("/verify-email/abc123");
    fireEvent.click(screen.getByRole("button", { name: /verify my email/i }));
    expect(verifyEmailMock).toHaveBeenCalledWith("abc123");
    expect(await screen.findByText(/email verified!/i)).toBeInTheDocument();
  });

  it("shows the error and a resend form when the token is rejected", async () => {
    verifyEmailMock.mockRejectedValue(new Error("bad token"));
    renderAt("/verify-email/expired");
    fireEvent.click(screen.getByRole("button", { name: /verify my email/i }));
    expect(await screen.findByText(/verification failed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send new link/i })).toBeInTheDocument();
  });

  it("tells a signed-in user they are already verified, without calling the API", () => {
    authState.isAuthenticated = true;
    renderAt("/verify-email/abc123");
    expect(screen.getByText(/already verified/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /verify my email/i })).toBeNull();
    expect(verifyEmailMock).not.toHaveBeenCalled();
  });
});
