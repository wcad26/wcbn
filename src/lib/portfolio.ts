export type Fund = {
  id: string;
  name: string;
  summary: string | null;
  description: string | null;
  currency_code: string;
  target_amount: number | null;
  min_investment: number;
  status: string;
  closes_on: string | null;
};

export type FundSubscription = {
  id: string;
  fund_id: string;
  wcbn_member_id: string;
  amount: number;
  status: string;
  member_note: string | null;
  admin_note: string | null;
  confirmed_at: string | null;
  created_at: string;
};

export const FUND_FIELDS = "id, name, summary, description, currency_code, target_amount, min_investment, status, closes_on";
export const SUBSCRIPTION_FIELDS = "id, fund_id, wcbn_member_id, amount, status, member_note, admin_note, confirmed_at, created_at";

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
};

/** Only subscriptions leadership has confirmed count as money invested. */
export function confirmedAmount(rows: Pick<FundSubscription, "amount" | "status">[]): number {
  return rows.reduce((sum, r) => (r.status === "confirmed" ? sum + Number(r.amount || 0) : sum), 0);
}

/** Total per currency. Amounts in different currencies are never added together. */
export function totalsByCurrency(rows: { amount: number; currency_code: string }[]): { currency: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const currency = (row.currency_code || "XAF").toUpperCase();
    totals.set(currency, (totals.get(currency) ?? 0) + Number(row.amount || 0));
  }
  return Array.from(totals, ([currency, total]) => ({ currency, total })).sort((a, b) => a.currency.localeCompare(b.currency));
}

/** A fund takes new subscriptions only while open and before its closing date has passed. */
export function fundAcceptsSubscriptions(fund: Pick<Fund, "status" | "closes_on">, today = new Date().toISOString().slice(0, 10)): boolean {
  return fund.status === "open" && (!fund.closes_on || fund.closes_on >= today);
}
