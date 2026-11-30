import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { MemberPage } from "@/components/wcbn/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { totalsByCurrency, type Investment } from "@/lib/portfolio";
import { money, useIdentity } from "@/lib/wcbn";

export const Route = createFileRoute("/portal/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio | WCBN" },
      { name: "description", content: "The funds you have invested in through the World Changers Business Network." },
      { property: "og:title", content: "Portfolio | WCBN" },
      { property: "og:description", content: "The funds you have invested in through the World Changers Business Network." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PortfolioPage,
});

type FormState = {
  fund_name: string;
  fund_manager: string;
  amount: string;
  currency_code: string;
  invested_on: string;
  status: "active" | "exited";
  notes: string;
};

function PortfolioPage() {
  const { data: identity } = useIdentity();
  const queryClient = useQueryClient();
  const wcbnId = identity?.wcbnMember?.id;
  const queryKey = ["portal", "investments", wcbnId];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Investment | null>(null);
  const [form, setForm] = useState<FormState | null>(null);

  const { data: investments = [], isLoading } = useQuery({
    queryKey,
    enabled: !!wcbnId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wcbn_investments")
        .select("id, wcbn_member_id, fund_name, fund_manager, amount, currency_code, invested_on, status, notes")
        .eq("wcbn_member_id", wcbnId!)
        .order("invested_on", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Investment[];
    },
  });

  const openNew = () => {
    setEditingId(null);
    setForm({
      fund_name: "",
      fund_manager: "",
      amount: "",
      currency_code: identity?.regionCurrency || "XAF",
      invested_on: new Date().toISOString().slice(0, 10),
      status: "active",
      notes: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (row: Investment) => {
    setEditingId(row.id);
    setForm({
      fund_name: row.fund_name,
      fund_manager: row.fund_manager ?? "",
      amount: String(row.amount),
      currency_code: row.currency_code,
      invested_on: row.invested_on,
      status: row.status === "exited" ? "exited" : "active",
      notes: row.notes ?? "",
    });
    setDialogOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!wcbnId || !form) throw new Error("Your membership could not be found.");
      const amount = Number(form.amount);
      const currency = form.currency_code.trim().toUpperCase();
      if (!form.fund_name.trim()) throw new Error("Enter the fund name.");
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter the amount invested.");
      if (currency.length !== 3) throw new Error("Enter a three-letter currency, such as XAF or USD.");
      if (!form.invested_on) throw new Error("Choose the date you invested.");
      const payload = {
        fund_name: form.fund_name.trim(),
        fund_manager: form.fund_manager.trim() || null,
        amount,
        currency_code: currency,
        invested_on: form.invested_on,
        status: form.status,
        notes: form.notes.trim() || null,
      };
      const { error } = editingId
        ? await supabase.from("wcbn_investments").update(payload).eq("id", editingId)
        : await supabase.from("wcbn_investments").insert({ ...payload, wcbn_member_id: wcbnId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editingId ? "Investment updated" : "Investment added to your portfolio");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["portal", "investments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wcbn_investments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Investment removed");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["portal", "investments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totals = totalsByCurrency(investments);
  const activeCount = investments.filter((i) => i.status === "active").length;

  return (
    <MemberPage
      title="Portfolio"
      description="The funds you have invested in."
      action={
        <Button onClick={openNew} size="sm" className="gap-2 shadow-sm">
          <Plus className="size-4" />
          <span>Add Fund</span>
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="col-span-2 rounded-2xl border border-border bg-card p-5 shadow-card sm:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total invested</p>
            <div className="mt-2 space-y-0.5">
              {totals.length ? (
                totals.map((t) => (
                  <p key={t.currency} className="text-2xl font-bold text-foreground">
                    {money(t.total, t.currency)}
                  </p>
                ))
              ) : (
                <p className="text-2xl font-bold text-foreground">—</p>
              )}
            </div>
          </div>
          <div className="col-span-2 rounded-2xl border border-border bg-card p-5 shadow-card sm:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Funds</p>
            <p className="mt-2 text-2xl font-bold text-foreground">{investments.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">{activeCount} active</p>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-card">
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : !investments.length ? (
            <div className="space-y-3 py-14 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Wallet className="size-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">No funds in your portfolio yet</h3>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                Add the funds you have invested in to keep track of them here.
              </p>
              <Button onClick={openNew} size="sm" className="mt-2">
                <Plus className="mr-2 size-4" /> Add Your First Fund
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {investments.map((row) => (
                <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-base font-bold text-foreground">{row.fund_name}</h3>
                      <Badge variant={row.status === "active" ? "default" : "secondary"} className="shrink-0 text-xs capitalize">
                        {row.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-primary">{money(Number(row.amount), row.currency_code)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[row.fund_manager, `Invested ${new Date(`${row.invested_on}T00:00:00`).toLocaleDateString()}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {row.notes && <p className="text-xs text-muted-foreground">{row.notes}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="outline" size="icon" className="size-9 rounded-xl" onClick={() => openEdit(row)} aria-label={`Edit ${row.fund_name}`}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleting(row)}
                      aria-label={`Remove ${row.fund_name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Fund" : "Add Fund"}</DialogTitle>
            <DialogDescription>Record a fund you have invested in.</DialogDescription>
          </DialogHeader>
          {form && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="fund_name">Fund name *</Label>
                <Input id="fund_name" maxLength={200} value={form.fund_name} onChange={(e) => setForm({ ...form, fund_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fund_manager">Fund manager</Label>
                <Input id="fund_manager" maxLength={200} value={form.fund_manager} onChange={(e) => setForm({ ...form, fund_manager: e.target.value })} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount invested *</Label>
                  <Input id="amount" type="number" inputMode="decimal" min="0" step="any" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency_code">Currency *</Label>
                  <Input id="currency_code" maxLength={3} className="uppercase" value={form.currency_code} onChange={(e) => setForm({ ...form, currency_code: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="invested_on">Date invested *</Label>
                  <Input id="invested_on" type="date" value={form.invested_on} onChange={(e) => setForm({ ...form, invested_on: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v === "exited" ? "exited" : "active" })}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="exited">Exited</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" rows={3} maxLength={2000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  {editingId ? "Save Changes" : "Add Fund"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this fund?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.fund_name}" will be removed from your portfolio. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MemberPage>
  );
}
