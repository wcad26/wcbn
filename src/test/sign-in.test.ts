import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { signInWithIdentifier } from "@/lib/sign-in";

const { signInWithPassword, setSession } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  setSession: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithPassword, setSession } },
}));

describe("sign in with email or phone", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses the email directly with Supabase Auth", async () => {
    const user = { id: "member-1" } as User;
    signInWithPassword.mockResolvedValue({ data: { user }, error: null });
    const phoneSignIn = vi.fn();

    const result = await signInWithIdentifier("member@example.com", "secret", phoneSignIn);

    expect(signInWithPassword).toHaveBeenCalledWith({ email: "member@example.com", password: "secret" });
    expect(phoneSignIn).not.toHaveBeenCalled();
    expect(result).toEqual({ user, error: null });
  });

  it("creates the browser session from a successful private phone sign-in", async () => {
    const user = { id: "member-2" } as User;
    setSession.mockResolvedValue({ data: { user }, error: null });
    const phoneSignIn = vi.fn().mockResolvedValue({
      ok: true,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    } as const);

    const result = await signInWithIdentifier("+237 690-123-456", "secret", phoneSignIn);

    expect(phoneSignIn).toHaveBeenCalledWith({
      data: { phone: "237690123456", password: "secret" },
    });
    expect(setSession).toHaveBeenCalledWith({
      access_token: "access-token",
      refresh_token: "refresh-token",
    });
    expect(result).toEqual({ user, error: null });
  });

  it("uses one generic error for a failed phone sign-in", async () => {
    const phoneSignIn = vi.fn().mockResolvedValue({ ok: false } as const);

    const result = await signInWithIdentifier("0690123456", "wrong", phoneSignIn);

    expect(result).toEqual({
      user: null,
      error: "We couldn’t sign you in. Check your email or phone number and password.",
    });
    expect(setSession).not.toHaveBeenCalled();
  });
});
