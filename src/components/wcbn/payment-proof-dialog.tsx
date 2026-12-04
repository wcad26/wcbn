import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FileUp, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { PROOF_ACCEPT, validateProofFile } from "@/lib/fees";
import { money, uploadDocument } from "@/lib/wcbn";

export type ProofInvoice = {
  id: string;
  invoice_number: string;
  amount: number | string;
  paid_amount: number | string;
  currency_code: string;
  installment_number?: number | null;
  installments_total?: number | null;
};

const CHANNELS = [
  { value: "bank_transfer", label: "Bank transfer / deposit" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "cash", label: "Cash" },
];

/** Lets a member attach a payment confirmation (screenshot or document) to one invoice or instalment for finance to check. */
export function PaymentProofDialog({
  invoice,
  userId,
  onClose,
  onDone,
}: {
  invoice: ProofInvoice | null;
  userId: string | undefined;
  onClose: () => void;
  onDone: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [channel, setChannel] = useState("bank_transfer");
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (invoice) {
      setFile(null);
      setReference("");
      setChannel("bank_transfer");
      setFileError(null);
    }
  }, [invoice?.id]);

  const submit = useMutation({
    mutationFn: async () => {
      if (!invoice || !userId) throw new Error("You need to be signed in.");
      if (!file) throw new Error("Choose your payment confirmation first.");
      const problem = validateProofFile(file);
      if (problem) throw new Error(problem);
      const path = await uploadDocument(userId, "payments", file);
      const { error } = await supabase.from("wcbn_payments").insert({
        invoice_id: invoice.id,
        amount: Math.max(0, Number(invoice.amount) - Number(invoice.paid_amount)),
        currency_code: invoice.currency_code,
        method: channel,
        reference: reference.trim() || null,
        proof_url: path,
        status: "pending",
        submitted_by: userId,
        paid_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Payment confirmation sent. Finance will check it and update this instalment.");
      onDone();
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const many = (invoice?.installments_total ?? 1) > 1;

  return (
    <Dialog open={!!invoice} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Upload payment confirmation</DialogTitle>
          {invoice && (
            <DialogDescription className="text-xs">
              {many ? `Instalment ${invoice.installment_number} of ${invoice.installments_total} · ` : ""}
              Invoice {invoice.invoice_number} · {money(Math.max(0, Number(invoice.amount) - Number(invoice.paid_amount)), invoice.currency_code)}
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="mt-2 space-y-4 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="proof-file" className="text-xs font-semibold">Screenshot or document</Label>
            <label
              htmlFor="proof-file"
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-4 py-4 font-medium text-muted-foreground hover:border-primary/50 hover:text-foreground"
            >
              <FileUp className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 truncate">{file ? file.name : "Choose an image or PDF (up to 10 MB)"}</span>
            </label>
            <input
              id="proof-file"
              type="file"
              accept={PROOF_ACCEPT}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setFileError(f ? validateProofFile(f) : null);
              }}
            />
            {fileError && <p role="alert" className="text-destructive">{fileError}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proof-channel" className="text-xs font-semibold">How did you pay?</Label>
            <select
              id="proof-channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proof-reference" className="text-xs font-semibold">Transaction reference (optional)</Label>
            <Input
              id="proof-reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Bank or mobile money reference"
              className="rounded-xl text-xs"
            />
          </div>

          <Button className="w-full rounded-xl" disabled={!file || !!fileError || submit.isPending} onClick={() => submit.mutate()}>
            {submit.isPending ? <Loader2 className="animate-spin" /> : <Send className="size-4" />}
            <span>Send to finance</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const STATE_STYLE = {
  paid: "bg-primary/15 text-primary",
  under_review: "bg-amber-500/15 text-amber-700",
  declined: "bg-destructive/10 text-destructive",
} as const;

export function ProofStateBadge({ state }: { state: "paid" | "under_review" | "declined" }) {
  const label = state === "paid" ? "Paid" : state === "under_review" ? "Under review" : "Declined";
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATE_STYLE[state]}`}>{label}</span>;
}
