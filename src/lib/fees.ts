import { supabase } from "@/integrations/supabase/client";

export type BillingCycle = "annual" | "semi_annual" | "quarterly";
export type PaymentMethod = "mobile_money" | "card" | "bank_transfer";

export const CYCLES: { value: BillingCycle; label: string; parts: number; blurb: string }[] = [
  { value: "annual", label: "One-time (annual)", parts: 1, blurb: "Pay the full year now" },
  { value: "semi_annual", label: "Semi-annual", parts: 2, blurb: "2 instalments, every 6 months" },
  { value: "quarterly", label: "Quarterly", parts: 4, blurb: "4 instalments, every 3 months" },
];

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  mobile_money: "Mobile money",
  card: "Bank card",
  bank_transfer: "Bank transfer",
};

export type CategoryArchetype = "entrepreneur" | "investor_mentor";

export const ARCHETYPES: { value: CategoryArchetype; label: string; blurb: string; badge: string; dbType: "business" | "professional" }[] = [
  { value: "entrepreneur", label: "Entrepreneur / Business Owner", blurb: "For founders, startup owners, and enterprise leaders building commercial businesses", badge: "Entrepreneur Track", dbType: "business" },
  { value: "investor_mentor", label: "Investor / Mentor / Strategic Partner", blurb: "For angel investors, executives, strategic mentors, and board advisors", badge: "Investor & Mentor Track", dbType: "professional" },
];

export function getCategoryArchetype(category?: { applicant_type?: string | null; code?: string | null } | null): CategoryArchetype {
  if (!category) return "entrepreneur";
  if (category.applicant_type === "professional" || category.applicant_type === "investor_mentor" || category.applicant_type === "mentor" || category.code === "mentor") {
    return "investor_mentor";
  }
  return "entrepreneur";
}

/** The three membership tracks. Investors and mentors share the broad "investor_mentor" archetype but differ in form, fee and admission. */
export type MembershipTrack = "entrepreneur" | "investor" | "mentor";

/** Mentor categories carry no fee and are admitted by leadership validation instead of payment. */
export function isMentorCategory(category?: { applicant_type?: string | null } | null): boolean {
  return category?.applicant_type === "mentor";
}

export function getCategoryTrack(category?: { applicant_type?: string | null; code?: string | null } | null): MembershipTrack {
  if (isMentorCategory(category)) return "mentor";
  return getCategoryArchetype(category) === "investor_mentor" ? "investor" : "entrepreneur";
}

/** Track of a saved application: the chosen category decides, older records fall back to the stored answers. */
export function getApplicationTrack(
  application: { applicant_type?: string | null; applicant_data?: unknown } | null | undefined,
  category?: { applicant_type?: string | null; code?: string | null } | null,
): MembershipTrack {
  if (category) return getCategoryTrack(category);
  const data = (application?.applicant_data ?? {}) as Record<string, unknown>;
  if (data["track"] === "mentor") return "mentor";
  if (application?.applicant_type === "professional" || data["archetype"] === "investor_mentor") return "investor";
  return "entrepreneur";
}

export const TRACK_LABELS: Record<MembershipTrack, string> = {
  entrepreneur: "🚀 Entrepreneur Track",
  investor: "💎 Investor Track",
  mentor: "🎓 Mentor Track",
};

export function archetypeLabel(archetype?: string | null): string {
  return archetype === "investor_mentor" || archetype === "professional" ? "Investor / Mentor" : "Entrepreneur";
}

export function archetypeToDbType(archetype: CategoryArchetype): "business" | "professional" {
  return archetype === "investor_mentor" ? "professional" : "business";
}

export function dbTypeToArchetype(dbType?: string | null): CategoryArchetype {
  return dbType === "professional" || dbType === "investor_mentor" ? "investor_mentor" : "entrepreneur";
}

export function resolveMemberArchetype(
  member: {
    id?: string;
    category?: string | null;
    category_id?: string | null;
    member_type?: string | null;
    wcbn_membership_categories?: { applicant_type?: string | null; code?: string | null; name?: string | null } | null;
  },
  categories?: { id: string; name?: string; code?: string; applicant_type?: string | null }[],
  application?: { applicant_type?: string | null; applicant_data?: any } | null
): CategoryArchetype {
  // 1. Direct joined category relation
  if (member.wcbn_membership_categories) {
    return getCategoryArchetype(member.wcbn_membership_categories);
  }

  // 2. Lookup in categories list by ID
  if (member.category_id && categories && categories.length > 0) {
    const cat = categories.find((c) => c.id === member.category_id);
    if (cat) return getCategoryArchetype(cat);
  }

  // 3. Lookup in categories list by category name or code
  if (member.category && categories && categories.length > 0) {
    const cat = categories.find(
      (c) =>
        c.name?.toLowerCase() === member.category?.toLowerCase() ||
        c.code?.toLowerCase() === member.category?.toLowerCase()
    );
    if (cat) return getCategoryArchetype(cat);
  }

  // 4. Look up associated application data
  if (application) {
    const data = (application.applicant_data ?? {}) as Record<string, any>;
    if (data["archetype"] === "investor_mentor" || data["archetype"] === "professional") {
      return "investor_mentor";
    }
    if (data["archetype"] === "entrepreneur" || data["archetype"] === "business") {
      return "entrepreneur";
    }
    if (data["business_name"] || data["business_stage"]) {
      return "entrepreneur";
    }
    if (application.applicant_type === "professional" || application.applicant_type === "investor_mentor") {
      return "investor_mentor";
    }
    if (application.applicant_type === "business" || application.applicant_type === "entrepreneur") {
      return "entrepreneur";
    }
  }

  // 5. Explicit member_type only if it is explicitly investor or mentor
  if (
    member.member_type === "investor" ||
    member.member_type === "mentor" ||
    member.member_type === "investor_mentor"
  ) {
    return "investor_mentor";
  }
  if (member.member_type === "business" || member.member_type === "entrepreneur") {
    return "entrepreneur";
  }

  // Default fallback to entrepreneur track
  return "entrepreneur";
}


export type Category = {
  id: string; code: string; name: string; description: string | null; target_audience: string | null;
  applicant_type: "business" | "professional" | "any" | "entrepreneur" | "investor_mentor" | "mentor"; fees: Record<string, number>; benefits: string[];
  allow_installments: boolean; display_order: number; is_active: boolean;
};

export type BankAccount = { bank_name: string; account_name: string; account_number: string; swift?: string; branch?: string; currency?: string; instructions?: string };

export type PaymentSettings = {
  flutterwave_enabled: boolean; flutterwave_mode: "test" | "live"; flutterwave_public_key: string | null;
  mobile_money_enabled: boolean; card_enabled: boolean; bank_transfer_enabled: boolean;
  bank_accounts: BankAccount[]; invoice_note: string | null;
};

export type ExchangeRate = {
  id: string;
  base_code: string;
  quote_code: string;
  ask: number;
  bid: number;
  mid: number | null;
  is_active: boolean;
};

/** Currencies tried, in order, when a category has no fee in the member's regional currency. Mirrors `wcbn_create_onboarding_invoices`; change both together. */
export const FALLBACK_FEE_CURRENCIES = ["XAF", "USD", "EUR"] as const;

/**
 * The fee a member is billed and the currency it is billed in: the category's fee in the member's
 * regional currency when one is set, otherwise the category's configured fee as it stands (never converted),
 * so every member pays the same amount into the same account.
 */
export function billingFee(category: Pick<Category, "fees"> | null | undefined, regionCurrency: string): { amount: number; currency: string } | null {
  const fees = category?.fees;
  if (!fees) return null;
  const amountFor = (code: string) => {
    const n = Number(fees[code]);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const direct = amountFor(regionCurrency);
  if (direct != null) return { amount: direct, currency: regionCurrency };
  const others = Object.keys(fees).filter((k) => !(FALLBACK_FEE_CURRENCIES as readonly string[]).includes(k)).sort();
  for (const code of [...FALLBACK_FEE_CURRENCIES, ...others]) {
    const amount = amountFor(code);
    if (amount != null) return { amount, currency: code };
  }
  return null;
}

/** Accounts to show on an invoice: those set up for its currency (or for no currency), or every account when none match. */
export function accountsForCurrency(accounts: BankAccount[] | null | undefined, currency: string): BankAccount[] {
  const all = accounts ?? [];
  const matching = all.filter((a) => !a.currency || a.currency.trim().toUpperCase() === currency.toUpperCase());
  return matching.length > 0 ? matching : all;
}

export function instalment(annual: number, cycle: BillingCycle, currency: string) {
  const parts = CYCLES.find((c) => c.value === cycle)!.parts;
  const raw = annual / parts;
  return currency === "XAF" ? Math.round(raw) : Math.round(raw * 100) / 100;
}

export async function fetchCategories(includeInactive = false) {
  let q = supabase.from("wcbn_membership_categories").select("*").order("display_order");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Category[];
}

export async function fetchExchangeRates() {
  const { data, error } = await supabase
    .from("exchange_rates")
    .select("id, base_code, quote_code, ask, bid, mid, is_active")
    .eq("is_active", true);
  if (error) return [];
  return (data ?? []) as ExchangeRate[];
}

export async function fetchPaymentSettings() {
  const { data, error } = await supabase
    .from("wcbn_payment_settings")
    .select("id, flutterwave_enabled, flutterwave_mode, flutterwave_public_key, mobile_money_enabled, card_enabled, bank_transfer_enabled, bank_accounts, invoice_note")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  const raw = data ?? {
    flutterwave_enabled: false,
    flutterwave_mode: "test",
    flutterwave_public_key: null,
    mobile_money_enabled: true,
    card_enabled: true,
    bank_transfer_enabled: true,
    bank_accounts: [],
    invoice_note: null,
  };
  const filteredAccounts = Array.isArray(raw.bank_accounts)
    ? (raw.bank_accounts as any[]).filter((b) => b && b._type !== "vault_secret")
    : [];
  return {
    ...raw,
    bank_accounts: filteredAccounts,
  } as unknown as PaymentSettings;
}

/** First month (1-12) from which a fee also covers the whole of the following year. Mirrors `wcbn_fee_cover_period` in the database. */
export const NEXT_YEAR_COVER_FROM_MONTH = 11;

/** Financial-year cover of a fee paid on `on`: the calendar year, or from `on` to the end of next year once the cutoff month is reached. */
export function feeCoverPeriod(on: Date = new Date()): { start: string; end: string } {
  const year = on.getFullYear();
  const late = on.getMonth() + 1 >= NEXT_YEAR_COVER_FROM_MONTH;
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = late ? `${year}-${pad(on.getMonth() + 1)}-${pad(on.getDate())}` : `${year}-01-01`;
  return { start, end: `${late ? year + 1 : year}-12-31` };
}

/** Track of a member for the leadership pages: the assigned category decides, then the application, then the stored member type. */
export function resolveMemberTrack(
  member: Parameters<typeof resolveMemberArchetype>[0],
  categories?: Parameters<typeof resolveMemberArchetype>[1],
  application?: Parameters<typeof resolveMemberArchetype>[2],
): MembershipTrack {
  const category =
    member.wcbn_membership_categories ??
    categories?.find((c) => c.id === member.category_id) ??
    (member.category
      ? categories?.find(
          (c) => c.name?.toLowerCase() === member.category?.toLowerCase() || c.code?.toLowerCase() === member.category?.toLowerCase(),
        )
      : undefined);
  if (category) return getCategoryTrack(category);
  const data = (application?.applicant_data ?? {}) as Record<string, unknown>;
  if (data["track"] === "mentor" || application?.applicant_type === "mentor" || member.member_type === "mentor") return "mentor";
  return resolveMemberArchetype(member, categories, application) === "investor_mentor" ? "investor" : "entrepreneur";
}

export const TRACK_NAMES: Record<MembershipTrack, { one: string; many: string; icon: string }> = {
  entrepreneur: { one: "Entrepreneur", many: "Entrepreneurs", icon: "🚀" },
  investor: { one: "Investor", many: "Investors", icon: "💎" },
  mentor: { one: "Mentor", many: "Mentors", icon: "🎓" },
};

/** Where a payment confirmation for an invoice stands, from the member's side. */
export type ProofState = "paid" | "under_review" | "declined" | "open";

export const PROOF_MAX_BYTES = 10 * 1024 * 1024;
const PROOF_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "heic", "gif", "pdf"];
export const PROOF_ACCEPT = "image/*,application/pdf";

export function isPendingPayment(status: string | null | undefined) {
  return status === "pending" || status === "declared";
}

export function proofState(
  invoice: { status: string; amount: number | string; paid_amount: number | string },
  payments: { status: string; created_at?: string | null }[] | null | undefined,
): ProofState {
  if (invoice.status === "paid" || (Number(invoice.amount) > 0 && Number(invoice.paid_amount) >= Number(invoice.amount))) return "paid";
  const list = payments ?? [];
  if (list.some((p) => isPendingPayment(p.status))) return "under_review";
  const latest = [...list].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0];
  if (latest && (latest.status === "failed" || latest.status === "rejected")) return "declined";
  return "open";
}

/** A member may send a confirmation only while the instalment is unpaid and nothing is waiting for finance. */
export function canUploadProof(state: ProofState) {
  return state === "open" || state === "declined";
}

/** Returns the reason a payment confirmation file is refused, or null when it is accepted (image or PDF, up to 10 MB). */
export function validateProofFile(file: { name: string; type: string; size: number }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const okType = file.type.startsWith("image/") || file.type === "application/pdf" || (!file.type && PROOF_EXTENSIONS.includes(ext));
  if (!okType) return "Upload a screenshot, photo or PDF of your payment confirmation.";
  if (file.size <= 0) return "This file is empty.";
  if (file.size > PROOF_MAX_BYTES) return "The file is larger than 10 MB.";
  return null;
}
