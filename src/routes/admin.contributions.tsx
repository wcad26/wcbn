import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Loader2,
  Paperclip,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AdminFilterBar, AdminPage } from "@/components/wcbn/admin-page";
import { TrackBadge, TrackFilter, type TrackFilterValue } from "@/components/wcbn/track";
import { InvoiceCard, type InvoiceRow } from "@/components/wcbn/invoice-card";
import { PeriodFilter, type PeriodFilterState, isDateInPeriod } from "@/components/wcbn/period-filter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { can, documentUrl, money, useIdentity } from "@/lib/wcbn";
import {
  CYCLES,
  feeCoverPeriod,
  fetchPaymentSettings,
  getCategoryTrack,
  isPendingPayment,
  resolveMemberTrack,
  type BillingCycle,
  type Category,
  type MembershipTrack,
} from "@/lib/fees";

type FinanceTab = "verify" | "invoices" | "payments";

function FinanceError({ error, reset }: ErrorComponentProps) {
  return (
    <AdminPage>
      <div className="mx-auto my-8 max-w-lg rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center">
        <AlertCircle className="mx-auto mb-3 size-8 text-destructive" />
        <h3 className="text-base font-semibold text-foreground">Unable to load Finance</h3>
        <p className="mb-4 mt-1 text-xs text-muted-foreground">{error instanceof Error ? error.message : "Something went wrong."}</p>
        <Button size="sm" onClick={() => reset()}>Try again</Button>
      </div>
    </AdminPage>
  );
}

export const Route = createFileRoute("/admin/contributions")({
  validateSearch: (search: Record<string, unknown>): { tab?: FinanceTab } => {
    const tab = search["tab"];
    return tab === "invoices" || tab === "payments" ? { tab } : {};
  },
  component: FinancePage,
  errorComponent: FinanceError,
});

type Profile = { first_name: string | null; last_name: string | null; email: string | null; phone: string | null };
type MemberRec = {
  id: string;
  category: string | null;
  category_id: string | null;
  member_type: string | null;
  profiles: Profile | null;
  members: { member_id: string } | null;
};
type AppRec = { id: string; wcbn_member_id: string | null; applicant_type: string; applicant_data: Record<string, unknown> };
type InvoiceRec = InvoiceRow & {
  id: string;
  wcbn_member_id: string | null;
  category_id: string | null;
  application_id: string | null;
  payment_method: string | null;
  created_at: string;
};
type PaymentRec = {
  id: string;
  invoice_id: string;
  amount: number | string;
  currency_code: string;
  method: string | null;
  provider: string | null;
  reference: string | null;
  proof_url: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  paid_at: string | null;
  verified_at: string | null;
};

const METHODS: Record<string, string> = {
  mobile_money: "Mobile money",
  card: "Card",
  bank_transfer: "Bank transfer",
  cash: "Cash",
  cash_direct: "Cash",
  direct_settlement: "Recorded by finance",
};
const methodLabel = (m: string | null) => (m ? (METHODS[m] ?? m.replace(/_/g, " ")) : "—");
const cycleLabel = (c: string | null | undefined) => CYCLES.find((x) => x.value === c)?.label ?? "Annual";
const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—");

function invoiceState(inv: InvoiceRec, today: string): "paid" | "partial" | "overdue" | "unpaid" {
  const paid = Number(inv.paid_amount);
  if (inv.status === "paid" || (Number(inv.amount) > 0 && paid >= Number(inv.amount))) return "paid";
  if (paid > 0) return "partial";
  return inv.due_date < today ? "overdue" : "unpaid";
}

const STATE_CLASS: Record<string, string> = {
  paid: "bg-primary/15 text-primary",
  confirmed: "bg-primary/15 text-primary",
  partial: "bg-amber-500/15 text-amber-700",
  pending: "bg-amber-500/15 text-amber-700",
  overdue: "bg-destructive/10 text-destructive",
  declined: "bg-destructive/10 text-destructive",
  unpaid: "bg-muted text-muted-foreground",
};
function StatePill({ state }: { state: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${STATE_CLASS[state] ?? STATE_CLASS["unpaid"]}`}>{state}</span>;
}
const paymentState = (status: string) => (isPendingPayment(status) ? "pending" : status === "confirmed" ? "confirmed" : "declined");

function FinancePage() {
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const tab: FinanceTab = Route.useSearch().tab ?? "verify";
  const { data: identity } = useIdentity();
  const canManage = can(identity, "finance.manage");

  const [search, setSearch] = useState("");
  const [track, setTrack] = useState<TrackFilterValue>("all");
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState<PeriodFilterState>({ preset: "all" });
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "finance"],
    queryFn: async () => {
      const [inv, pay, cat, mem, app] = await Promise.all([
        supabase.from("wcbn_invoices").select("*, wcbn_membership_categories(name)").order("created_at", { ascending: false }),
        supabase.from("wcbn_payments").select("*").order("created_at", { ascending: false }),
        supabase.from("wcbn_membership_categories").select("*").order("display_order"),
        supabase.from("wcbn_members").select("id, category, category_id, member_type, profiles (first_name, last_name, email, phone), members (member_id)"),
        supabase.from("wcbn_applications").select("id, wcbn_member_id, applicant_type, applicant_data").order("created_at", { ascending: false }),
      ]);
      const failed = [inv, pay, cat, mem, app].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return {
        invoices: (inv.data ?? []) as unknown as InvoiceRec[],
        payments: (pay.data ?? []) as unknown as PaymentRec[],
        categories: (cat.data ?? []) as unknown as Category[],
        members: (mem.data ?? []) as unknown as MemberRec[],
        applications: (app.data ?? []) as unknown as AppRec[],
      };
    },
  });
  const { data: settings } = useQuery({ queryKey: ["wcbn", "payment-settings"], queryFn: fetchPaymentSettings });

  const invoices = data?.invoices ?? [];
  const payments = data?.payments ?? [];
  const categories = data?.categories ?? [];
  const members = data?.members ?? [];
  const today = new Date().toISOString().slice(0, 10);

  const lookup = useMemo(() => {
    const memberById = new Map(members.map((m) => [m.id, m]));
    const appByMember = new Map<string, AppRec>();
    for (const a of data?.applications ?? []) if (a.wcbn_member_id && !appByMember.has(a.wcbn_member_id)) appByMember.set(a.wcbn_member_id, a);
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const invoiceById = new Map(invoices.map((i) => [i.id, i]));
    const paymentsByInvoice = new Map<string, PaymentRec[]>();
    for (const p of payments) paymentsByInvoice.set(p.invoice_id, [...(paymentsByInvoice.get(p.invoice_id) ?? []), p]);
    return { memberById, appByMember, categoryById, invoiceById, paymentsByInvoice };
  }, [data]);

  /** Who an invoice belongs to, their track and category. */
  const owner = (inv: InvoiceRec | undefined) => {
    const member = inv?.wcbn_member_id ? lookup.memberById.get(inv.wcbn_member_id) : undefined;
    const category = inv?.category_id ? lookup.categoryById.get(inv.category_id) : undefined;
    const app = member ? lookup.appByMember.get(member.id) : undefined;
    const p = member?.profiles;
    const name = [p?.first_name, p?.last_name].filter(Boolean).join(" ") || (app?.applicant_data["full_name"] as string | undefined) || p?.email || "Member";
    const memberTrack: MembershipTrack = category ? getCategoryTrack(category) : member ? resolveMemberTrack(member, categories, app) : "entrepreneur";
    return { name, email: p?.email ?? "", phone: p?.phone ?? "", wcaId: member?.members?.member_id ?? "", track: memberTrack, category: category?.name ?? member?.category ?? "—" };
  };

  const matches = (inv: InvoiceRec | undefined, extra = "") => {
    const o = owner(inv);
    if (track !== "all" && o.track !== track) return false;
    const q = search.trim().toLowerCase();
    return !q || [inv?.invoice_number, o.name, o.email, o.wcaId, extra].some((v) => v?.toLowerCase().includes(q));
  };

  const shownInvoices = invoices.filter((i) => {
    if (!isDateInPeriod(i.created_at, period) || !matches(i)) return false;
    const st = invoiceState(i, today);
    return status === "all" || status === st || (status === "outstanding" && st !== "paid");
  });
  const shownPayments = payments.filter((p) => {
    if (!isDateInPeriod(p.created_at, period) || !matches(lookup.invoiceById.get(p.invoice_id), p.reference ?? "")) return false;
    return status === "all" || paymentState(p.status) === status;
  });
  const toVerify = payments.filter((p) => isPendingPayment(p.status) && matches(lookup.invoiceById.get(p.invoice_id), p.reference ?? ""));

  // Totals per currency, so different currencies are never added together.
  const totals = useMemo(() => {
    const map = new Map<string, { invoiced: number; collected: number }>();
    for (const i of shownInvoices) {
      const t = map.get(i.currency_code) ?? { invoiced: 0, collected: 0 };
      t.invoiced += Number(i.amount);
      t.collected += Math.min(Number(i.paid_amount), Number(i.amount));
      map.set(i.currency_code, t);
    }
    return [...map.entries()];
  }, [shownInvoices]);
  const sum = (pick: (t: { invoiced: number; collected: number }) => number) =>
    totals.length ? totals.map(([cur, t]) => money(pick(t), cur)).join(" · ") : "—";

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };

  const exportCsv = () => {
    const rows =
      tab === "payments"
        ? [
            ["Date", "Member", "Invoice", "Method", "Reference", "Amount", "Currency", "Status"],
            ...shownPayments.map((p) => {
              const inv = lookup.invoiceById.get(p.invoice_id);
              return [day(p.created_at), owner(inv).name, inv?.invoice_number ?? "", methodLabel(p.method), p.reference ?? "", String(p.amount), p.currency_code, paymentState(p.status)];
            }),
          ]
        : [
            ["Invoice", "Issued", "Member", "Track", "Category", "Plan", "Instalment", "Amount", "Paid", "Currency", "Due", "Status"],
            ...shownInvoices.map((i) => {
              const o = owner(i);
              return [i.invoice_number, day(i.created_at), o.name, o.track, o.category, cycleLabel(i.billing_cycle), `${i.installment_number ?? 1}/${i.installments_total ?? 1}`, String(i.amount), String(i.paid_amount), i.currency_code, i.due_date, invoiceState(i, today)];
            }),
          ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `wcbn-${tab === "payments" ? "payments" : "invoices"}-${today}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const tabs: { id: FinanceTab; label: string; count: number }[] = [
    { id: "verify", label: "To verify", count: toVerify.length },
    { id: "invoices", label: "Invoices", count: shownInvoices.length },
    { id: "payments", label: "Payments", count: shownPayments.length },
  ];
  const statusOptions =
    tab === "payments"
      ? [["all", "All statuses"], ["pending", "Pending"], ["confirmed", "Confirmed"], ["declined", "Declined"]]
      : [["all", "All statuses"], ["outstanding", "Outstanding"], ["paid", "Paid"], ["partial", "Partly paid"], ["overdue", "Overdue"], ["unpaid", "Not yet due"]];

  const activePayment = payments.find((p) => p.id === paymentId) ?? null;
  const activeInvoice = invoices.find((i) => i.id === invoiceId) ?? null;

  return (
    <AdminPage>
      <div className="space-y-6">
        <AdminFilterBar>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search finance records" placeholder="Invoice number, member, reference…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-xs" />
          </div>
          <TrackFilter value={track} onChange={setTrack} tracks={["entrepreneur", "investor"]} />
          {tab !== "verify" && (
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium">
              {statusOptions.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          )}
          {tab !== "verify" && <PeriodFilter value={period} onChange={setPeriod} />}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9 text-xs" onClick={exportCsv} disabled={tab === "verify"}>
              <Download className="size-3.5" /> Export
            </Button>
            {canManage && (
              <Button size="sm" className="h-9 text-xs" onClick={() => setIssueOpen(true)}>
                <FilePlus2 className="size-3.5" /> New invoice
              </Button>
            )}
          </div>
        </AdminFilterBar>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Invoiced", value: sum((t) => t.invoiced), hint: `${shownInvoices.length} invoices` },
            { label: "Collected", value: sum((t) => t.collected), hint: "Validated payments" },
            { label: "Outstanding", value: sum((t) => t.invoiced - t.collected), hint: `${shownInvoices.filter((i) => invoiceState(i, today) === "overdue").length} overdue` },
            { label: "Payments to verify", value: String(toVerify.length), hint: "Waiting for finance" },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{k.label}</p>
              <p className="mt-2 text-xl font-bold text-foreground">{k.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{k.hint}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-border bg-card shadow-card">
          <div role="tablist" aria-label="Finance sections" className="flex gap-1 overflow-x-auto border-b border-border p-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setStatus("all");
                  navigate({ to: ".", search: t.id === "verify" ? {} : { tab: t.id } });
                }}
                className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
              >
                {t.label} <span className="ml-1 text-xs opacity-80">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
            ) : tab === "invoices" ? (
              <table className="w-full min-w-[60rem] text-left text-xs">
                <thead className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="p-4">Invoice</th><th className="p-4">Member</th><th className="p-4">Track / Category</th><th className="p-4">Plan</th>
                    <th className="p-4">Amount</th><th className="p-4">Due</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {shownInvoices.length === 0 && <EmptyRow cols={8} text="No invoices match these filters." />}
                  {shownInvoices.map((i) => {
                    const o = owner(i);
                    const waiting = (lookup.paymentsByInvoice.get(i.id) ?? []).some((p) => isPendingPayment(p.status));
                    return (
                      <tr key={i.id} className="hover:bg-muted/20">
                        <td className="p-4">
                          <div className="font-mono font-bold text-foreground">{i.invoice_number}</div>
                          <div className="text-muted-foreground">{day(i.created_at)}</div>
                        </td>
                        <td className="p-4"><div className="font-semibold text-foreground">{o.name}</div><div className="text-muted-foreground">{o.email}</div></td>
                        <td className="p-4"><TrackBadge track={o.track} /><div className="mt-1 text-muted-foreground">{o.category}</div></td>
                        <td className="p-4">
                          <div className="font-medium text-foreground">{cycleLabel(i.billing_cycle)}</div>
                          {(i.installments_total ?? 1) > 1 && <div className="text-muted-foreground">Instalment {i.installment_number} of {i.installments_total}</div>}
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-foreground">{money(Number(i.amount), i.currency_code)}</div>
                          {Number(i.paid_amount) > 0 && Number(i.paid_amount) < Number(i.amount) && <div className="text-muted-foreground">Paid {money(Number(i.paid_amount), i.currency_code)}</div>}
                        </td>
                        <td className="p-4 text-muted-foreground">{day(i.due_date)}</td>
                        <td className="p-4">
                          <StatePill state={invoiceState(i, today)} />
                          {waiting && <div className="mt-1 text-[11px] font-semibold text-amber-700">Payment to verify</div>}
                        </td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setInvoiceId(i.id)}><Eye className="size-3.5" /> Open</Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[56rem] text-left text-xs">
                <thead className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="p-4">Date</th><th className="p-4">Member</th><th className="p-4">Invoice</th><th className="p-4">Method</th>
                    <th className="p-4">Amount</th><th className="p-4">Confirmation</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(tab === "verify" ? toVerify : shownPayments).length === 0 && (
                    <EmptyRow cols={8} text={tab === "verify" ? "Nothing to verify. New payment confirmations from members appear here." : "No payments match these filters."} />
                  )}
                  {(tab === "verify" ? toVerify : shownPayments).map((p) => {
                    const inv = lookup.invoiceById.get(p.invoice_id);
                    const o = owner(inv);
                    return (
                      <tr key={p.id} className="hover:bg-muted/20">
                        <td className="p-4 text-muted-foreground">{day(p.created_at)}</td>
                        <td className="p-4"><div className="font-semibold text-foreground">{o.name}</div><div className="mt-1"><TrackBadge track={o.track} /></div></td>
                        <td className="p-4">
                          <div className="font-mono font-bold text-foreground">{inv?.invoice_number ?? "—"}</div>
                          {(inv?.installments_total ?? 1) > 1 && <div className="text-muted-foreground">Instalment {inv?.installment_number} of {inv?.installments_total}</div>}
                        </td>
                        <td className="p-4"><div className="font-medium text-foreground">{methodLabel(p.method)}</div><div className="text-muted-foreground">{p.reference ?? "No reference"}</div></td>
                        <td className="p-4 font-bold text-foreground">{money(Number(p.amount), p.currency_code)}</td>
                        <td className="p-4">
                          {p.proof_url ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-primary"><Paperclip className="size-3.5" /> Attached</span>
                          ) : (
                            <span className="text-muted-foreground">None</span>
                          )}
                        </td>
                        <td className="p-4"><StatePill state={paymentState(p.status)} /></td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant={isPendingPayment(p.status) ? "default" : "outline"} className="h-8 text-xs" onClick={() => setPaymentId(p.id)}>
                            <Eye className="size-3.5" /> {isPendingPayment(p.status) ? "Review" : "Details"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <PaymentDetails
        payment={activePayment}
        invoice={activePayment ? lookup.invoiceById.get(activePayment.invoice_id) : undefined}
        owner={owner(activePayment ? lookup.invoiceById.get(activePayment.invoice_id) : undefined)}
        canManage={canManage}
        userId={identity?.userId}
        onClose={() => setPaymentId(null)}
        onChanged={refresh}
      />

      <InvoiceDetails
        invoice={activeInvoice}
        ownerName={owner(activeInvoice ?? undefined).name}
        payments={activeInvoice ? (lookup.paymentsByInvoice.get(activeInvoice.id) ?? []) : []}
        bankAccounts={settings?.bank_accounts}
        note={settings?.invoice_note}
        canManage={canManage}
        isPaid={activeInvoice ? invoiceState(activeInvoice, today) === "paid" : true}
        onClose={() => setInvoiceId(null)}
        onOpenPayment={(id) => {
          setInvoiceId(null);
          setPaymentId(id);
        }}
        onChanged={refresh}
      />

      <IssueInvoice open={issueOpen} onClose={() => setIssueOpen(false)} members={members} categories={categories} onChanged={refresh} />
    </AdminPage>
  );
}

function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className="p-12 text-center text-sm text-muted-foreground">{text}</td>
    </tr>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold text-foreground">{children}</dd>
    </div>
  );
}

/** Transaction details: the payment, the member's uploaded confirmation, and the validate / decline decision. */
function PaymentDetails({
  payment,
  invoice,
  owner,
  canManage,
  userId,
  onClose,
  onChanged,
}: {
  payment: PaymentRec | null;
  invoice: InvoiceRec | undefined;
  owner: { name: string; email: string; phone: string; track: MembershipTrack; category: string };
  canManage: boolean;
  userId: string | undefined;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const path = payment?.proof_url ?? null;

  const proof = useQuery({
    queryKey: ["admin", "payment-proof", path],
    enabled: !!path,
    staleTime: 4 * 60 * 1000,
    queryFn: async () => (path!.startsWith("http") ? path! : await documentUrl(path!)),
  });
  const isPdf = !!path && /\.pdf($|\?)/i.test(path);

  const close = () => {
    setDeclining(false);
    setReason("");
    onClose();
  };

  const validate = useMutation({
    mutationFn: async () => {
      if (!payment) return;
      // The confirmation routine settles the newest pending payment of the invoice, so make this one the pending one.
      if (payment.status !== "pending") {
        const { error } = await supabase.from("wcbn_payments").update({ status: "pending" }).eq("id", payment.id);
        if (error) throw error;
      }
      const { error } = await supabase.rpc("wcbn_confirm_payment", {
        _invoice_id: payment.invoice_id,
        _method: payment.method || "bank_transfer",
        _provider: payment.provider || "manual",
        _reference: payment.reference || `validated-${payment.id.slice(0, 8)}`,
        _amount: Number(payment.amount),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Payment validated and the invoice marked as paid.");
      onChanged();
      close();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const decline = useMutation({
    mutationFn: async () => {
      if (!payment) return;
      const { error } = await supabase
        .from("wcbn_payments")
        .update({ status: "failed", notes: reason.trim(), verified_at: new Date().toISOString(), verified_by: userId ?? null })
        .eq("id", payment.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Payment declined. The member can upload a new confirmation.");
      onChanged();
      close();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pending = !!payment && isPendingPayment(payment.status);

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Transaction details</DialogTitle>
          <DialogDescription>Check the member's payment confirmation against your account before validating.</DialogDescription>
        </DialogHeader>
        {payment && (
          <div className="grid gap-5 md:grid-cols-2">
            <dl className="grid grid-cols-2 content-start gap-4">
              <div className="col-span-2 flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-foreground">{owner.name}</span>
                <TrackBadge track={owner.track} />
                <StatePill state={paymentState(payment.status)} />
              </div>
              <Fact label="Amount">{money(Number(payment.amount), payment.currency_code)}</Fact>
              <Fact label="Invoice">
                {invoice?.invoice_number ?? "—"}
                {(invoice?.installments_total ?? 1) > 1 ? ` · ${invoice?.installment_number} of ${invoice?.installments_total}` : ""}
              </Fact>
              <Fact label="Method">{methodLabel(payment.method)}</Fact>
              <Fact label="Reference">{payment.reference ?? "—"}</Fact>
              <Fact label="Submitted">{day(payment.created_at)}</Fact>
              <Fact label={payment.status === "confirmed" ? "Validated" : "Decided"}>{day(payment.verified_at)}</Fact>
              <Fact label="Category">{owner.category}</Fact>
              <Fact label="Contact">{owner.phone || owner.email || "—"}</Fact>
              {payment.notes && <div className="col-span-2"><Fact label="Note">{payment.notes}</Fact></div>}
            </dl>

            <div className="rounded-2xl border border-border bg-muted/30 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">Payment confirmation</p>
                {proof.data && (
                  <a href={proof.data} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    <ExternalLink className="size-3.5" /> Open full size
                  </a>
                )}
              </div>
              {!path ? (
                <p className="py-10 text-center text-xs text-muted-foreground">The member did not attach a confirmation to this payment.</p>
              ) : proof.isLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
              ) : proof.isError || !proof.data ? (
                <p className="py-10 text-center text-xs text-destructive">This file could not be opened.</p>
              ) : isPdf ? (
                <iframe title="Payment confirmation document" src={proof.data} className="h-96 w-full rounded-lg bg-background" />
              ) : (
                <img src={proof.data} alt={`Payment confirmation from ${owner.name}`} className="max-h-96 w-full rounded-lg object-contain" />
              )}
            </div>
          </div>
        )}

        {pending && canManage && declining && (
          <div className="space-y-1.5">
            <Label htmlFor="decline-reason" className="text-xs">Reason shown to the member</Label>
            <Textarea id="decline-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Amount received does not match the invoice" />
          </div>
        )}

        {pending && canManage && (
          <DialogFooter className="gap-2">
            {declining ? (
              <>
                <Button variant="outline" onClick={() => setDeclining(false)}>Back</Button>
                <Button variant="destructive" disabled={!reason.trim() || decline.isPending} onClick={() => decline.mutate()}>
                  {decline.isPending ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />} Decline payment
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setDeclining(true)}><XCircle className="size-4" /> Decline</Button>
                <Button disabled={validate.isPending} onClick={() => validate.mutate()}>
                  {validate.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Validate payment
                </Button>
              </>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** One invoice with its payments, and a way for finance to record a payment received outside the portal. */
function InvoiceDetails({
  invoice,
  ownerName,
  payments,
  bankAccounts,
  note,
  canManage,
  isPaid,
  onClose,
  onOpenPayment,
  onChanged,
}: {
  invoice: InvoiceRec | null;
  ownerName: string;
  payments: PaymentRec[];
  bankAccounts: Parameters<typeof InvoiceCard>[0]["bankAccounts"];
  note: string | null | undefined;
  canManage: boolean;
  isPaid: boolean;
  onClose: () => void;
  onOpenPayment: (id: string) => void;
  onChanged: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");

  const close = () => {
    setRecording(false);
    setReference("");
    onClose();
  };

  const record = useMutation({
    mutationFn: async () => {
      if (!invoice) return;
      const { error } = await supabase.rpc("wcbn_confirm_payment", {
        _invoice_id: invoice.id,
        _method: method,
        _provider: "manual",
        _reference: reference.trim(),
        _amount: Math.max(0, Number(invoice.amount) - Number(invoice.paid_amount)),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Payment recorded and the invoice marked as paid.");
      onChanged();
      close();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={!!invoice} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Invoice {invoice?.invoice_number}</DialogTitle>
          <DialogDescription>{ownerName}</DialogDescription>
        </DialogHeader>
        {invoice && (
          <div className="space-y-5">
            <InvoiceCard invoice={invoice} memberName={ownerName} bankAccounts={bankAccounts} note={note} />

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Payments on this invoice</h3>
              {payments.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No payment has been received or declared yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
                  {payments.map((p) => (
                    <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {money(Number(p.amount), p.currency_code)} · {methodLabel(p.method)} {p.proof_url && <Paperclip className="ml-1 inline size-3 text-primary" aria-label="Confirmation attached" />}
                        </p>
                        <p className="truncate text-muted-foreground">{day(p.created_at)} · {p.reference ?? "No reference"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatePill state={paymentState(p.status)} />
                        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => onOpenPayment(p.id)}>
                          <FileText className="size-3.5" /> Details
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {canManage && !isPaid && (
              <section className="rounded-2xl border border-border p-4">
                {recording ? (
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor="record-method" className="text-xs">Received by</Label>
                      <select id="record-method" value={method} onChange={(e) => setMethod(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs">
                        <option value="bank_transfer">Bank transfer</option>
                        <option value="mobile_money">Mobile money</option>
                        <option value="cash">Cash</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="record-reference" className="text-xs">Reference</Label>
                      <Input id="record-reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Receipt or bank reference" className="h-10 text-xs" />
                    </div>
                    <Button disabled={!reference.trim() || record.isPending} onClick={() => record.mutate()}>
                      {record.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Mark as paid
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <p className="text-xs text-muted-foreground">Received this payment outside the portal? Record it to mark the invoice as paid.</p>
                    <Button size="sm" variant="outline" onClick={() => setRecording(true)}>Record payment</Button>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function IssueInvoice({
  open,
  onClose,
  members,
  categories,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  members: MemberRec[];
  categories: Category[];
  onChanged: () => void;
}) {
  const [memberId, setMemberId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [currency, setCurrency] = useState("XAF");
  const [amount, setAmount] = useState("");
  const [dueDays, setDueDays] = useState(30);

  // Only paid categories can be invoiced: mentors carry no fee.
  const paidCategories = categories.filter((c) => getCategoryTrack(c) !== "mentor");
  const category = paidCategories.find((c) => c.id === categoryId);
  const fees = (category?.fees ?? {}) as Record<string, number>;
  const currencies = Object.keys(fees).length ? Object.keys(fees) : ["XAF"];

  const suggest = (catId: string, cur: string, cyc: BillingCycle) => {
    const f = (paidCategories.find((c) => c.id === catId)?.fees ?? {}) as Record<string, number>;
    const annual = Number(f[cur] ?? 0);
    const parts = CYCLES.find((c) => c.value === cyc)?.parts ?? 1;
    setAmount(annual > 0 ? String(Math.round(annual / parts)) : "");
  };
  const pickCategory = (catId: string) => {
    const f = (paidCategories.find((c) => c.id === catId)?.fees ?? {}) as Record<string, number>;
    const cur = f[currency] !== undefined ? currency : (Object.keys(f)[0] ?? "XAF");
    setCategoryId(catId);
    setCurrency(cur);
    suggest(catId, cur, cycle);
  };

  const issue = useMutation({
    mutationFn: async () => {
      const now = new Date();
      const cover = feeCoverPeriod(now);
      const due = new Date(now);
      due.setDate(due.getDate() + dueDays);
      const { error } = await supabase.from("wcbn_invoices").insert({
        wcbn_member_id: memberId,
        category_id: categoryId || null,
        billing_cycle: cycle,
        amount: Number(amount),
        paid_amount: 0,
        currency_code: currency,
        period_start: cover.start,
        period_end: cover.end,
        due_date: due.toISOString().slice(0, 10),
        status: "issued",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Invoice issued.");
      setMemberId("");
      setCategoryId("");
      setAmount("");
      onChanged();
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-xs";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New fee invoice</DialogTitle>
          <DialogDescription>Issue a membership fee invoice to an entrepreneur or investor. Mentors pay no fee.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="issue-member" className="text-xs">Member</Label>
            <select
              id="issue-member"
              value={memberId}
              onChange={(e) => {
                setMemberId(e.target.value);
                const cat = members.find((m) => m.id === e.target.value)?.category_id;
                if (cat && paidCategories.some((c) => c.id === cat)) pickCategory(cat);
              }}
              className={selectClass}
            >
              <option value="">Choose a member</option>
              {members
                .filter((m) => resolveMemberTrack(m, categories) !== "mentor")
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {[m.profiles?.first_name, m.profiles?.last_name].filter(Boolean).join(" ") || m.profiles?.email || m.id}
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="issue-category" className="text-xs">Membership category</Label>
            <select id="issue-category" value={categoryId} onChange={(e) => pickCategory(e.target.value)} className={selectClass}>
              <option value="">Choose a category</option>
              {paidCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="issue-cycle" className="text-xs">Plan</Label>
              <select
                id="issue-cycle"
                value={cycle}
                onChange={(e) => {
                  const c = e.target.value as BillingCycle;
                  setCycle(c);
                  suggest(categoryId, currency, c);
                }}
                className={selectClass}
              >
                {CYCLES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="issue-currency" className="text-xs">Currency</Label>
              <select
                id="issue-currency"
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  suggest(categoryId, e.target.value, cycle);
                }}
                className={selectClass}
              >
                {currencies.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="issue-amount" className="text-xs">Amount</Label>
              <Input id="issue-amount" type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="issue-due" className="text-xs">Due within</Label>
              <select id="issue-due" value={dueDays} onChange={(e) => setDueDays(Number(e.target.value))} className={selectClass}>
                {[7, 14, 30, 60].map((d) => (
                  <option key={d} value={d}>{d} days</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!memberId || !(Number(amount) > 0) || issue.isPending} onClick={() => issue.mutate()}>
            {issue.isPending ? <Loader2 className="size-4 animate-spin" /> : <FilePlus2 className="size-4" />} Issue invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
