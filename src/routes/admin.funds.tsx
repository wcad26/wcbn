import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2, MoreHorizontal, Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { AdminPage } from "@/components/wcbn/admin-page";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { FUND_FIELDS, SUBSCRIPTION_FIELDS, SUBSCRIPTION_STATUS_LABELS, confirmedAmount, type Fund, type FundSubscription } from "@/lib/portfolio";
import { can, money, useIdentity } from "@/lib/wcbn";

export const Route = createFileRoute("/admin/funds")({
  head: () => ({
    meta: [
      { title: "Funds | WCBN Leadership" },
      { name: "description", content: "Manage WCBN investment funds and investor subscriptions." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminFunds,
});

type SubscriptionRow = FundSubscription & {
  wcbn_members: { profiles: { first_name: string | null; last_name: string | null; email: string | null } | null } | null;
};

type FundForm = {
  name: string;
  summary: string;
  description: string;
  currency_code: string;
  target_amount: string;
  min_investment: string;
  status: string;
  closes_on: string;
};

const EMPTY_FORM: FundForm = { name: "", summary: "", description: "", currency_code: "XAF", target_amount: "", min_investment: "", status: "draft", closes_on: "" };

const FUND_STATUS_LABELS: Record<string, string> = { draft: "Draft", open: "Open", closed: "Closed" };
const FUND_STATUS_TONE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  open: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  closed: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
};
const SUB_STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  confirmed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  declined: "bg-destructive/10 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

function AdminFunds() {
  const queryClient = useQueryClient();
  const { data: identity } = useIdentity();
  const canManage = can(identity, "finance.manage");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Fund | null>(null);
  const [form, setForm] = useState<FundForm>(EMPTY_FORM);
  const [deleting, setDeleting] = useState<Fund | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "funds"],
    queryFn: async () => {
      const [fundsRes, subsRes] = await Promise.all([
        supabase.from("wcbn_funds").select(FUND_FIELDS).order("created_at", { ascending: false }),
        supabase
          .from("wcbn_fund_subscriptions")
          .select(`${SUBSCRIPTION_FIELDS}, wcbn_members(profiles(first_name, last_name, email))`)
          .order("created_at", { ascending: false }),
      ]);
      if (fundsRes.error) throw fundsRes.error;
      if (subsRes.error) throw subsRes.error;
      return { funds: (fundsRes.data ?? []) as Fund[], subscriptions: (subsRes.data ?? []) as unknown as SubscriptionRow[] };
    },
  });

  const funds = data?.funds ?? [];
  const subscriptions = data?.subscriptions ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "funds"] });
  const subsOf = (fundId: string) => subscriptions.filter((s) => s.fund_id === fundId);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };
  const openEdit = (f: Fund) => {
    setEditing(f);
    setForm({
      name: f.name,
      summary: f.summary ?? "",
      description: f.description ?? "",
      currency_code: f.currency_code,
      target_amount: f.target_amount ? String(f.target_amount) : "",
      min_investment: Number(f.min_investment) > 0 ? String(f.min_investment) : "",
      status: f.status,
      closes_on: f.closes_on ?? "",
    });
    setFormOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const currency = form.currency_code.trim().toUpperCase();
      const target = form.target_amount ? Number(form.target_amount) : null;
      const minimum = form.min_investment ? Number(form.min_investment) : 0;
      if (!form.name.trim()) throw new Error("Enter the fund name.");
      if (currency.length !== 3) throw new Error("Enter a three-letter currency, such as XAF or USD.");
      if (target !== null && (!Number.isFinite(target) || target <= 0)) throw new Error("The fund target must be more than zero.");
      if (!Number.isFinite(minimum) || minimum < 0) throw new Error("The minimum investment cannot be negative.");
      const payload = {
        name: form.name.trim(),
        summary: form.summary.trim() || null,
        description: form.description.trim() || null,
        currency_code: currency,
        target_amount: target,
        min_investment: minimum,
        status: form.status,
        closes_on: form.closes_on || null,
      };
      const { error } = editing
        ? await supabase.from("wcbn_funds").update(payload).eq("id", editing.id)
        : await supabase.from("wcbn_funds").insert({ ...payload, ...(identity?.userId ? { created_by: identity.userId } : {}) });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editing ? "Fund updated" : "Fund created");
      setFormOpen(false);
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (f: Fund) => {
      const { error } = await supabase.from("wcbn_funds").delete().eq("id", f.id);
      if (error) {
        throw new Error(error.code === "23503" ? "This fund has investor subscriptions and cannot be deleted. Close it instead." : error.message);
      }
    },
    onSuccess: () => {
      toast.success("Fund deleted");
      setDeleting(null);
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const decide = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "confirmed" | "declined" }) => {
      const { error } = await supabase
        .from("wcbn_fund_subscriptions")
        .update({
          status,
          confirmed_at: status === "confirmed" ? new Date().toISOString() : null,
          confirmed_by: status === "confirmed" ? (identity?.userId ?? null) : null,
        })
        .eq("id", id);
      if (error) throw error;
      return status;
    },
    onSuccess: (status) => {
      toast.success(status === "confirmed" ? "Investment confirmed" : "Subscription declined");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pendingCount = subscriptions.filter((s) => s.status === "pending").length;

  return (
    <AdminPage
      action={
        canManage ? (
          <Button onClick={openNew} className="gap-2">
            <Plus className="size-4" /> New Fund
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Funds", value: funds.length },
            { label: "Open", value: funds.filter((f) => f.status === "open").length },
            { label: "Awaiting confirmation", value: pendingCount },
          ].map((t) => (
            <div key={t.label} className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-card">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t.label}</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{t.value}</p>
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
        ) : !funds.length ? (
          <div className="space-y-3 rounded-3xl border border-dashed border-border bg-card p-12 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <Wallet className="size-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No funds yet</h3>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">Create a fund and open it so investors can subscribe from their portal.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {funds.map((f) => {
              const subs = subsOf(f.id);
              const raised = confirmedAmount(subs);
              const pending = subs.filter((s) => s.status === "pending").length;
              const pct = f.target_amount ? Math.min(100, Math.round((raised / Number(f.target_amount)) * 100)) : null;
              const open = expanded === f.id;
              return (
                <article key={f.id} className="rounded-3xl border border-border bg-card p-5 shadow-card">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-bold text-foreground">{f.name}</h3>
                        <Badge className={`text-[11px] ${FUND_STATUS_TONE[f.status] ?? FUND_STATUS_TONE["draft"]}`}>{FUND_STATUS_LABELS[f.status] ?? f.status}</Badge>
                      </div>
                      {f.summary && <p className="text-sm text-muted-foreground">{f.summary}</p>}
                    </div>
                    {canManage && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="shrink-0 gap-1.5">
                            <MoreHorizontal className="size-4" /> Actions
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(f)}>
                            <Pencil className="mr-2 size-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleting(f)}>
                            <Trash2 className="mr-2 size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-muted-foreground">Confirmed</dt>
                      <dd className="text-sm font-bold text-primary">{money(raised, f.currency_code)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Target</dt>
                      <dd className="text-sm font-semibold text-foreground">{f.target_amount ? money(Number(f.target_amount), f.currency_code) : "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Minimum</dt>
                      <dd className="text-sm font-semibold text-foreground">{Number(f.min_investment) > 0 ? money(Number(f.min_investment), f.currency_code) : "None"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Closes</dt>
                      <dd className="text-sm font-semibold text-foreground">{f.closes_on ? new Date(`${f.closes_on}T00:00:00`).toLocaleDateString() : "—"}</dd>
                    </div>
                  </dl>
                  {pct !== null && (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-label={`${pct}% of target confirmed`}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : f.id)}
                    aria-expanded={open}
                    className="mt-4 flex w-full items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    <span>
                      Subscriptions ({subs.length}){pending ? ` · ${pending} awaiting confirmation` : ""}
                    </span>
                    <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>

                  {open &&
                    (!subs.length ? (
                      <p className="px-1 py-4 text-sm text-muted-foreground">No investor has subscribed to this fund yet.</p>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {subs.map((s) => {
                          const p = s.wcbn_members?.profiles;
                          const name = [p?.first_name, p?.last_name].filter(Boolean).join(" ") || p?.email || "Member";
                          return (
                            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                              <div className="min-w-0 space-y-1">
                                <p className="truncate text-sm font-semibold text-foreground">{name}</p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  <span className="font-semibold text-primary">{money(Number(s.amount), f.currency_code)}</span>
                                  <Badge className={`text-[11px] ${SUB_STATUS_TONE[s.status] ?? SUB_STATUS_TONE["cancelled"]}`}>
                                    {SUBSCRIPTION_STATUS_LABELS[s.status] ?? s.status}
                                  </Badge>
                                  <span>{new Date(s.created_at).toLocaleDateString()}</span>
                                </div>
                                {s.member_note && <p className="text-xs text-muted-foreground">"{s.member_note}"</p>}
                              </div>
                              {canManage && s.status === "pending" && (
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <Button size="sm" className="gap-1" disabled={decide.isPending} onClick={() => decide.mutate({ id: s.id, status: "confirmed" })}>
                                    <Check className="size-3.5" /> Confirm
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1"
                                    disabled={decide.isPending}
                                    onClick={() => decide.mutate({ id: s.id, status: "declined" })}
                                  >
                                    <X className="size-3.5" /> Decline
                                  </Button>
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ))}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Fund" : "New Fund"}</DialogTitle>
            <DialogDescription>Investors see a fund in their portal once its status is Open.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="fund_name">Fund name *</Label>
              <Input id="fund_name" maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fund_summary">Short summary</Label>
              <Input id="fund_summary" maxLength={300} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fund_description">Description</Label>
              <Textarea id="fund_description" rows={4} maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
              <div className="space-y-2">
                <Label htmlFor="fund_currency">Currency *</Label>
                <Input id="fund_currency" maxLength={3} className="uppercase" value={form.currency_code} onChange={(e) => setForm({ ...form, currency_code: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fund_target">Fund target</Label>
                <Input id="fund_target" type="number" inputMode="decimal" min="0" step="any" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fund_min">Minimum investment</Label>
                <Input id="fund_min" type="number" inputMode="decimal" min="0" step="any" value={form.min_investment} onChange={(e) => setForm({ ...form, min_investment: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fund_closes">Closing date</Label>
                <Input id="fund_closes" type="date" value={form.closes_on} onChange={(e) => setForm({ ...form, closes_on: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fund_status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger id="fund_status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft — hidden from investors</SelectItem>
                  <SelectItem value="open">Open — investors can subscribe</SelectItem>
                  <SelectItem value="closed">Closed — no new subscriptions</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Fund"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this fund?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.name}" will be removed. A fund that already has investor subscriptions cannot be deleted; close it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}
