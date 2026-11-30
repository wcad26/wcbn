export type Investment = {
  id: string;
  wcbn_member_id: string;
  fund_name: string;
  fund_manager: string | null;
  amount: number;
  currency_code: string;
  invested_on: string;
  status: string;
  notes: string | null;
};

/** Total invested per currency. Amounts in different currencies are never added together. */
export function totalsByCurrency(rows: Pick<Investment, "amount" | "currency_code">[]): { currency: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const currency = (row.currency_code || "XAF").toUpperCase();
    totals.set(currency, (totals.get(currency) ?? 0) + Number(row.amount || 0));
  }
  return Array.from(totals, ([currency, total]) => ({ currency, total })).sort((a, b) => a.currency.localeCompare(b.currency));
}
