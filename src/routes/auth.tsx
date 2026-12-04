import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import heroImage from "@/assets/wcbn-network.jpg";
import { signInWithPhone } from "@/lib/auth.functions";
import { identityQueryOptions } from "@/lib/wcbn";
import { signInWithIdentifier } from "@/lib/sign-in";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Member sign in | WCBN" },
    { name: "description", content: "Sign in to the WCBN member portal with your WCA email address or profile phone number." },
    { property: "og:title", content: "WCBN member sign in" },
    { property: "og:description", content: "Access your WCBN application, business listing, fees and impact reporting with your email or phone number." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signInByPhone = useServerFn(signInWithPhone);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      queryClient.removeQueries({ queryKey: identityQueryOptions.queryKey });
      const identity = await queryClient.fetchQuery(identityQueryOptions);
      if (active) navigate({ to: identity?.wcbnMember?.status === "active" ? "/portal" : "/portal/application", replace: true });
    });
    return () => { active = false; };
  }, [navigate, queryClient]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const { error: signInError } = await signInWithIdentifier(identifier, password, signInByPhone);
      if (signInError) throw new Error(signInError);
      queryClient.removeQueries({ queryKey: identityQueryOptions.queryKey });
      const identity = await queryClient.fetchQuery(identityQueryOptions);
      navigate({ to: identity?.wcbnMember?.status === "active" ? "/portal" : "/portal/application", replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign in could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={heroImage} alt="World Changers business leaders in conversation" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 gradient-brand opacity-85" />
        <div className="relative flex h-full flex-col justify-end p-12 text-primary-foreground">
          <h2 className="max-w-md text-4xl font-bold leading-tight">Faith, enterprise and measurable impact.</h2>
          <p className="mt-4 max-w-md text-primary-foreground/80">The WCBN member portal reuses your World Changers Association identity — no new registration, no repeated forms.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-xl gradient-brand text-sm font-bold text-primary-foreground">W</span>
            <span className="text-sm font-bold uppercase tracking-wide text-gradient-brand">WCBN</span>
          </Link>
          <h1 className="mt-8 text-3xl font-bold">Member sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use your WCA email address or profile phone number and your existing password. WCBN has no separate sign-up.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier">Email or phone number</Label>
              <Input id="identifier" type="text" autoComplete="username" required maxLength={255} value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Email or phone number" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <LogIn />}Sign in
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
