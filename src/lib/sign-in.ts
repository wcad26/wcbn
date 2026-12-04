import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { PhoneSignInResult } from "@/lib/auth.functions";
import { parseLoginIdentifier } from "@/lib/login-identifier";

type PhoneSignIn = (input: {
  data: { phone: string; password: string };
}) => Promise<PhoneSignInResult>;

export type SignInResult = { user: User | null; error: string | null };

const INVALID_CREDENTIALS = "We couldn’t sign you in. Check your email or phone number and password.";

export async function signInWithIdentifier(
  identifier: string,
  password: string,
  signInByPhone: PhoneSignIn,
): Promise<SignInResult> {
  const parsed = parseLoginIdentifier(identifier);
  if (!parsed) return { user: null, error: "Enter a valid email address or phone number." };

  try {
    if (parsed.kind === "email") {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.value,
        password,
      });
      return error || !data.user
        ? { user: null, error: INVALID_CREDENTIALS }
        : { user: data.user, error: null };
    }

    const result = await signInByPhone({ data: { phone: parsed.value, password } });
    if (!result.ok) return { user: null, error: INVALID_CREDENTIALS };

    const { data, error } = await supabase.auth.setSession({
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
    });
    return error || !data.user
      ? { user: null, error: INVALID_CREDENTIALS }
      : { user: data.user, error: null };
  } catch {
    return { user: null, error: INVALID_CREDENTIALS };
  }
}
