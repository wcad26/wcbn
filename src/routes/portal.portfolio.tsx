import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { MemberPage } from "@/components/wcbn/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  FUND_FIELDS,
  SUBSCRIPTION_FIELDS,
  SUBSCRIPTION_STATUS_LABELS,
  fundAcceptsSubscriptions,
  totalsByCurrency,
  type Fund,
  type FundSubscription,
} from "@/lib/portfolio";
import { money, useIdentity } from "@/lib/wcbn";

export const Route = createFileRoute("/portal/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio | WCBN" },
      { name: "description", content: "The World Changers Business Network funds you have invested in, and funds open for investment." },
      { property: "og:title", content: "Portfolio | WCBN" },
      { property: "og:description", content: "The World Changers Business Network funds you have invested in, and funds open for investment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PortfolioPage,
});

const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  confirmed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  declined: "bg-destructive/10 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

function PortfolioPage() {
  const { data: identity } = useIdentity();
  const queryClient = useQueryClient();
  const wcbnId = identity?.wcbnMember?.id;
  const isInvestor = identity?.wcbnMember?.track === "investor";

  const [fund, setFund] = useState<Fund | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["portal", "portfolio", wcbnId],
    enabled: !!wcbnId,
    queryFn: async () => {
      const [fundsRes, subsRes] = await Promise.all([
        supabase.from("wcbn_funds").select(FUND_FIELDS).in("status", ["open", "closed"]).order("created_at", { ascending: false }),
        supabase.from("wcbn_fund_subscriptions").select(SUBSCRIPTION_FIELDS).eq("wcbn_member_id", wcbnId!).order("created_at", { ascending: false }),
      ]);
      if (fundsRes.error) throw fundsRes.error;
      if (subsRes.error) throw subsRes.error;
      return { funds: (fundsRes.data ?? []) as Fund[], subscriptions: (subsRes.data ?? []) as FundSubscription[] };
    },
  });

  const funds = data?.funds ?? [];
  const subscriptions = data?.subscriptions ?? [];
  const fundById = new Map(funds.map((f) => [f.id, f]));
  const openFunds = funds.filter((f) => fundAcceptsSubscriptions(f));
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["portal", "portfolio"] });

  const openSubscribe = (f: Fund) => {
    setFund(f);
    setAmount(f.min_investment > 0 ? String(f.min_investment) : "");
    setNote("");
  };

  const subscribe = useMutation({
    mutationFn: async () => {
      if (!fund) throw new Error("Choose a fund.");
      const value = Number(amount);
      if (!Number.isFinite(value) || value <= 0) throw new Error("Enter the amount you wish to invest.");
      if (value < Number(fund.min_investment)) {
        throw new Error(`The minimum investment for this fund is ${money(Number(fund.min_investment), fund.currency_code)}.`);
      }
      const { error } = await supabase.rpc("wcbn_subscribe_to_fund", { _fund_id: fund.id, _amount: value, _note: note });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Subscription sent. Leadership will confirm it once your investment is received.");
      setFund(null);
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("wcbn_cancel_fund_subscription", { _subscription_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Subscription cancelled");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const withCurrency = (status: string) =>
    subscriptions
      .filter((s) => s.status === status)
      .map((s) => ({ amount: Number(s.amount), currency_code: fundById.get(s.fund_id)?.currency_code ?? "XAF" }));
  const invested = totalsByCurrency(withCurrency("confirmed"));
  const pending = totalsByCurrency(withCurrency("pending"));

  const totalsBlock = (rows: { currency: string; total: number }[]) =>
    rows.length ? (
      rows.map((t) => (
        <p key={t.currency} className="truncate text-xl sm:text-2xl font-bold text-foreground">
          {money(t.total, t.currency)}
        </p>
      ))
    ) : (
      <p className="text-xl sm:text-2xl font-bold text-foreground">—</p>
    );

  return (
    <MemberPage title="Portfolio" description="The funds you have invested in, and funds open for investment.">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Invested</p>
            <div className="mt-2">{totalsBlock(invested)}</div>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Awaiting confirmation</p>
            <div className="mt-2">{totalsBlock(pending)}</div>
          </div>
        </div>

        <section className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-card">
          <h2 className="text-base sm:text-lg font-bold text-foreground">My Investments</h2>
          {isLoading ? (
            <div className="mt-4 space-y-3">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          ) : !subscriptions.length ? (
            <div className="space-y-2 py-10 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Wallet className="size-6" />
              </div>
              <p className="text-sm font-semibold text-foreground">You have not invested in a fund yet</p>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">Subscribe to an open fund below to start your portfolio.</p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-border/60">
              {subscriptions.map((s) => {
                const f = fundById.get(s.fund_id);
                return (
                  <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
                    <div className="min-w-0 space-y-1">
                      <h3 className="truncate text-sm sm:text-base font-bold text-foreground">{f?.name ?? "Fund"}</h3>
                      <p className="text-sm font-semibold text-primary">{money(Number(s.amount), f?.currency_code ?? "XAF")}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge className={`text-[11px] ${STATUS_TONE[s.status] ?? STATUS_TONE["cancelled"]}`}>
                          {SUBSCRIPTION_STATUS_LABELS[s.status] ?? s.status}
                        </Badge>
                        <span>Subscribed {new Date(s.created_at).toLocaleDateString()}</span>
                      </div>
                      {s.admin_note && <p className="text-xs text-muted-foreground">Note from leadership: {s.admin_note}</p>}
                    </div>
                    {s.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={cancel.isPending}
                        onClick={() => cancel.mutate(s.id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-foreground">Funds Open for Investment</h2>
          {isLoading ? (
            <Skeleton className="h-32 rounded-3xl" />
          ) : !openFunds.length ? (
            <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No funds are open for investment right now. New funds will appear here when leadership opens them.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {openFunds.map((f) => (
                <article key={f.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-card">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-bold text-foreground">{f.name}</h3>
                    {f.summary && <p className="text-sm text-muted-foreground">{f.summary}</p>}
                  </div>
                  {f.description && <p className="whitespace-pre-line text-xs text-muted-foreground">{f.description}</p>}
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Minimum investment</dt>
                      <dd className="font-semibold text-foreground">
                        {Number(f.min_investment) > 0 ? money(Number(f.min_investment), f.currency_code) : "No minimum"}
                      </dd>
                    </div>
                    {f.target_amount ? (
                      <div>
                        <dt className="text-muted-foreground">Fund target</dt>
                        <dd className="font-semibold text-foreground">{money(Number(f.target_amount), f.currency_code)}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {f.closes_on && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5 text-primary" />
                      Closes {new Date(`${f.closes_on}T00:00:00`).toLocaleDateString()}
                    </p>
                  )}
                  {isInvestor && (
                    <Button className="mt-auto w-full sm:w-auto sm:self-start" size="sm" onClick={() => openSubscribe(f)}>
                      Subscribe to Invest
                    </Button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog open={!!fund} onOpenChange={(open) => !open && setFund(null)}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle>Invest in {fund?.name}</DialogTitle>
            <DialogDescription>
              Enter the amount you wish to invest. Leadership will confirm your subscription once your investment is received.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              subscribe.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="sub_amount">Amount ({fund?.currency_code}) *</Label>
              <Input id="sub_amount" type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
              {fund && Number(fund.min_investment) > 0 && (
                <p className="text-xs text-muted-foreground">Minimum: {money(Number(fund.min_investment), fund.currency_code)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sub_note">Note to leadership (optional)</Label>
              <Textarea id="sub_note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFund(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={subscribe.isPending}>
                {subscribe.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                Subscribe
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MemberPage>
  );
}
