import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import api from "@/lib/api";
import { authService } from "./auth.service";

vi.mock("@/lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

describe("authService path encoding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.post as Mock).mockResolvedValue({ data: {} });
    (api.patch as Mock).mockResolvedValue({ data: {} });
  });

  it("verifies email with POST, never GET (F-H1)", async () => {
    await authService.verifyEmail("abc123");
    expect(api.post).toHaveBeenCalledWith("/users/verifyEmail/abc123");
    expect(api.get).not.toHaveBeenCalled();
  });

  it("encodes the token as a single path segment (F-M1)", async () => {
    await authService.verifyEmail("../bookings/checkout-session/x?qty=1");
    expect(api.post).toHaveBeenCalledWith(
      "/users/verifyEmail/..%2Fbookings%2Fcheckout-session%2Fx%3Fqty%3D1",
    );
    await authService.resetPassword("..", { password: "p", passwordConfirm: "p" });
    expect(api.patch).toHaveBeenCalledWith("/users/resetPassword/%2E%2E", {
      password: "p",
      passwordConfirm: "p",
    });
  });
});
