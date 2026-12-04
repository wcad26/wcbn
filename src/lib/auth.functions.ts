import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { normalizePhone } from "@/lib/login-identifier";

const phoneSignInSchema = z.object({
  phone: z.string().trim().min(7).max(32),
  password: z.string().min(1).max(1024),
});

export type PhoneSignInResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false };

/** Resolves a WCA phone privately, then verifies the password with Supabase Auth. */
export const signInWithPhone = createServerFn({ method: "POST" })
  .inputValidator(phoneSignInSchema)
  .handler(async ({ data }): Promise<PhoneSignInResult> => {
    setResponseHeader("Cache-Control", "no-store");
    const phone = normalizePhone(data.phone);
    if (phone.length < 7 || phone.length > 15) return { ok: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: resolvedEmail, error: lookupError } = await supabaseAdmin.rpc(
      "wcbn_login_email_for_phone",
      { _phone: phone },
    );
    if (lookupError) {
      console.error("Phone sign-in lookup failed");
      return { ok: false };
    }

    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Sign in is temporarily unavailable.");

    const authClient = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    // A reserved invalid address keeps unresolved and resolved attempts on the same Auth path.
    const email = resolvedEmail ?? "unresolved-phone-login@wcbn.invalid";
    const { data: authData, error } = await authClient.auth.signInWithPassword({
      email,
      password: data.password,
    });
    if (error || !authData.session) return { ok: false };

    return {
      ok: true,
      accessToken: authData.session.access_token,
      refreshToken: authData.session.refresh_token,
    };
  });
