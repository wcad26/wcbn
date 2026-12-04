import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase, CheckCircle2, CreditCard, FileUp, Landmark, Loader2,
  Save, Send, Smartphone, Sparkles, UserRound, XCircle, ChevronRight, HelpCircle,
  Info, ShieldCheck, Lock, Pencil
} from "lucide-react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { MemberPage } from "@/components/wcbn/admin-page";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  COUNTRIES, SDGS, SECTORS, type Track,
  ensureWcbnMember, stagesFor, useIdentity, useInvalidateIdentity,
  money, uploadDocument,
} from "@/lib/wcbn";
import {
  CYCLES, METHOD_LABELS, billingFee, fetchCategories, fetchPaymentSettings,
  instalment, getCategoryArchetype, archetypeToDbType, isMentorCategory, getCategoryTrack, TRACK_LABELS,
  type BillingCycle, type PaymentMethod, type CategoryArchetype, type Category,
  canUploadProof, proofState,
} from "@/lib/fees";
import { startOnboardingPayment, verifyFlutterwavePayment, sanitizeMobileMoneyPhone } from "@/lib/payments.functions";
import { InvoiceCard, type InvoiceRow } from "@/components/wcbn/invoice-card";
import { PaymentProofDialog, ProofStateBadge, type ProofInvoice } from "@/components/wcbn/payment-proof-dialog";
import { PayDialog } from "@/components/wcbn/pay-dialog";

export const Route = createFileRoute("/portal/application")({ component: ApplicationPage });

export const BUSINESS_STAGES = [
  "Idea / Early Prototype",
  "Startup (Operating < 1 year)",
  "Early Growth (Operating 1–3 years)",
  "Established Business (Operating 3–5 years)",
  "Mature Enterprise (Operating 5+ years)",
] as const;

export const GROWTH_PRIORITIES = [
  "Market Access & Client Acquisition",
  "Capital & Investment Funding",
  "Executive Mentorship & Strategy",
  "B2B Partnerships & Supply Chains",
  "Export & Cross-Border Trade",
  "Talent & Leadership Development",
] as const;

/** Stored on the application so leadership sees the role; it follows the chosen membership category. */
const ROLE_BY_TRACK = { investor: "Angel Investor", mentor: "Executive Mentor / Leadership Coach" } as const;

export const PREFERRED_SECTORS = [
  "Accounting & Auditing",
  "Advertising & Marketing",
  "Aerospace & Aviation",
  "Agriculture & Agribusiness",
  "AgriTech",
  "Architecture & Design",
  "Artificial Intelligence & Data",
  "Arts & Culture",
  "Automotive",
  "Banking & Financial Services",
  "Beauty & Personal Care",
  "Biotechnology",
  "Clean Energy & Renewables",
  "Construction & Engineering",
  "Consulting & Professional Services",
  "Consumer Goods & FMCG",
  "Creative Industries & Media",
  "Cybersecurity",
  "E-commerce",
  "EdTech",
  "Education & Training",
  "Energy, Oil & Gas",
  "Entertainment & Events",
  "Environmental Services & Recycling",
  "Fashion & Textiles",
  "FinTech",
  "Fisheries & Aquaculture",
  "Food & Beverage",
  "Forestry & Wood Products",
  "Healthcare & Medical Services",
  "HealthTech",
  "Hospitality & Tourism",
  "Human Resources & Recruitment",
  "Import & Export Trade",
  "Information Technology & Software",
  "Insurance",
  "Legal Services",
  "Livestock & Poultry",
  "Logistics & Supply Chain",
  "Manufacturing",
  "Maritime & Shipping",
  "Microfinance",
  "Mining & Minerals",
  "Non-Profit & Social Enterprise",
  "Pharmaceuticals",
  "Printing & Publishing",
  "Real Estate & Property",
  "Retail & Wholesale",
  "Security Services",
  "Sports & Fitness",
  "Telecommunications",
  "Transportation & Mobility",
  "Waste Management",
  "Water & Sanitation",
  "Other",
] as const;

export const ADVISORY_DOMAINS = [
  "Corporate Strategy & Governance",
  "Fundraising & Investment Readiness",
  "Sales, Marketing & Go-To-Market",
  "Financial Management & M&A",
  "Technology, AI & Digital Transformation",
  "Operations, Logistics & Scaling",
  "Legal, Regulatory & Risk Management",
] as const;

export const TICKET_SIZES = [
  "Micro Angel (Under $500 / 600k XAF)",
  "Mini Angel ($500 - $1,700 / 600k - 1M XAF)",
  "Macro Angel ($1,700 - $5,000 / 1M - 3M XAF)",
  "Mega Angel ($5,000 - 10,000 / 3M - 6M XAF)",
  "Super Angel (Above $10,000 / 6M XAF)",
] as const;

export const MENTORSHIP_AVAILABILITY = [
  "1–2 hours per month (Advisory clinics)",
  "3–5 hours per month (Active 1-on-1 coaching)",
  "Quarterly strategic reviews & board sessions",
  "Event pitch judging & masterclass teaching",
] as const;

// 4 streamlined onboarding steps
const STEPS = [
  "Membership Category",
  "Registration Details",
  "Review & Covenant",
  "Payment & Submit",
] as const;

// Mentors pay no fee, so their application ends at the review step and waits for leadership validation.
const MENTOR_STEPS = ["Membership Category", "Registration Details", "Review & Submit"] as const;

type Answers = {
  // Shared
  country: string;
  city: string;
  sdgs: number[];

  // Entrepreneur fields
  business_name: string;
  sector: string;
  business_stage: string;
  business_summary: string;
  growth_priorities: string[];
  website_url: string;
  registration_number: string;
  impact_statement: string;

  // Investor / Mentor fields
  investor_role: string;
  organization: string;
  linkedin_url: string;
  advisory_areas: string[];
  preferred_sectors: string;
  ticket_size: string;
  mentorship_availability: string;
  experience_summary: string;
  kingdom_vision: string;
};

const EMPTY: Answers = {
  country: "",
  city: "",
  sdgs: [],

  business_name: "",
  sector: "",
  business_stage: "",
  business_summary: "",
  growth_priorities: [],
  website_url: "",
  registration_number: "",
  impact_statement: "",

  investor_role: "",
  organization: "",
  linkedin_url: "",
  advisory_areas: [],
  preferred_sectors: "",
  ticket_size: "",
  mentorship_availability: "",
  experience_summary: "",
  kingdom_vision: "",
};

type CardBrand = "visa" | "mastercard" | "verve" | "amex" | "generic";

function detectCardBrand(number: string): CardBrand {
  const digits = number.replace(/\D/g, "");
  if (digits.startsWith("4")) return "visa";
  if (/^(5[1-5]|222[1-9]|22[3-9][0-9]|2[3-6][0-9]{2}|27[01][0-9]|2720)/.test(digits)) {
    return "mastercard";
  }
  if (/^(506|507|6500|504)/.test(digits)) {
    return "verve";
  }
  if (/^3[47]/.test(digits)) {
    return "amex";
  }
  return "generic";
}

function VisaBadge({ active = false, className = "h-4 w-auto" }: { active?: boolean; className?: string }) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 transition-all ${
        active
          ? "bg-[#0E4595] text-white shadow-xs ring-2 ring-primary/40 scale-105"
          : "bg-muted/70 text-muted-foreground/70 opacity-60 hover:opacity-100"
      }`}
      title="Visa"
    >
      <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="32" rx="4" fill="#0E4595" />
        <path
          d="M18.8 21.5L20.8 9.5H23.9L21.9 21.5H18.8ZM33.6 9.8C33 9.6 32 9.4 30.8 9.4C27.8 9.4 25.7 10.9 25.7 13.1C25.7 14.7 27.2 15.6 28.3 16.1C29.4 16.6 29.8 17 29.8 17.6C29.8 18.5 28.7 18.9 27.6 18.9C26.5 18.9 25.8 18.7 25.1 18.4L24.7 18.2L24.3 20.8C25.1 21.2 26.5 21.5 28 21.5C31.2 21.5 33.3 19.9 33.3 17.5C33.3 15.6 32 14.7 30.3 13.9C29.3 13.4 28.7 13 28.7 12.4C28.7 11.8 29.4 11.3 30.7 11.3C31.7 11.3 32.5 11.5 33 11.7L33.3 11.8L33.6 9.8ZM39.6 17.2C39.8 16.2 40.5 12.6 40.5 12.6C40.5 12.6 40.7 11.8 40.8 11.4L41 12.5C41.2 13.4 41.8 17.2 41.8 17.2H39.6ZM43.4 9.5H41C40.2 9.5 39.6 9.7 39.3 10.5L34.5 21.5H37.8L38.5 19.5H42.4L42.8 21.5H45.7L43.4 9.5ZM17.1 9.5L14.1 17.6L13.8 16C13.2 14 11.4 11.8 9.2 10.6L12 21.5H15.3L20.3 9.5H17.1Z"
          fill="white"
        />
        <path
          d="M11.4 9.5H6.2L6 9.7C10.2 10.7 13.6 13.5 14.7 16.5L13.8 11.9C13.6 10.2 12.7 9.5 11.4 9.5Z"
          fill="#F9A51A"
        />
      </svg>
    </div>
  );
}

function MastercardBadge({ active = false, className = "h-4 w-auto" }: { active?: boolean; className?: string }) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 transition-all ${
        active
          ? "bg-[#18181B] text-white shadow-xs ring-2 ring-primary/40 scale-105"
          : "bg-muted/70 text-muted-foreground/70 opacity-60 hover:opacity-100"
      }`}
      title="Mastercard"
    >
      <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="32" rx="4" fill="#18181B" />
        <circle cx="18" cy="16" r="9" fill="#EB001B" />
        <circle cx="30" cy="16" r="9" fill="#F79E1B" fillOpacity="0.95" />
        <path
          d="M24 9.87C25.86 11.52 27 13.64 27 16C27 18.36 25.86 20.48 24 22.13C22.14 20.48 21 18.36 21 16C21 13.64 22.14 11.52 24 9.87Z"
          fill="#FF5F00"
        />
      </svg>
    </div>
  );
}

function VerveBadge({ active = false, className = "h-4 w-auto" }: { active?: boolean; className?: string }) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 transition-all ${
        active
          ? "bg-[#0A3348] text-white shadow-xs ring-2 ring-primary/40 scale-105"
          : "bg-muted/70 text-muted-foreground/70 opacity-60 hover:opacity-100"
      }`}
      title="Verve"
    >
      <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="32" rx="4" fill="#0A3348" />
        <circle cx="17" cy="14" r="7" fill="#E31837" />
        <circle cx="27" cy="14" r="7" fill="#00A3E0" />
        <text x="24" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">
          VERVE
        </text>
      </svg>
    </div>
  );
}

function AmexBadge({ active = false, className = "h-4 w-auto" }: { active?: boolean; className?: string }) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 transition-all ${
        active
          ? "bg-[#006FCF] text-white shadow-xs ring-2 ring-primary/40 scale-105"
          : "bg-muted/70 text-muted-foreground/70 opacity-60 hover:opacity-100"
      }`}
      title="American Express"
    >
      <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="32" rx="4" fill="#006FCF" />
        <rect x="2" y="2" width="44" height="28" rx="2" stroke="#FFFFFF" strokeWidth="0.8" strokeDasharray="1 1" />
        <text x="24" y="19" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">
          AMEX
        </text>
      </svg>
    </div>
  );
}

const DRAFT_KEY_PREFIX = "wcbn_application_draft_";

function ApplicationPage() {
  const { data: identity, isLoading: identityLoading } = useIdentity();
  const refreshIdentity = useInvalidateIdentity();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const wcbnId = identity?.wcbnMember?.id;
  const [categoryId, setCategoryId] = useState("");
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [transferRef, setTransferRef] = useState("");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [editingPlan, setEditingPlan] = useState(false);
  const [momoPhone, setMomoPhone] = useState("");
  const [momoNetwork, setMomoNetwork] = useState<"MTN" | "ORANGE">("MTN");
  const currency = identity?.regionCurrency ?? "XAF";

  useEffect(() => {
    if (identity?.profile?.phone) {
      setMomoPhone((p) => {
        const val = p || identity.profile!.phone!;
        const { detectedNetwork } = sanitizeMobileMoneyPhone(val, currency);
        if (detectedNetwork) setMomoNetwork(detectedNetwork);
        return val;
      });
    }
  }, [identity?.profile?.phone, currency]);

  const handleMomoPhoneChange = (val: string) => {
    setMomoPhone(val);
    const { detectedNetwork: net } = sanitizeMobileMoneyPhone(val, currency);
    if (net) {
      setMomoNetwork(net);
    }
  };

  const detectedNetwork = useMemo(() => {
    const { detectedNetwork: net } = sanitizeMobileMoneyPhone(momoPhone, currency);
    return net || momoNetwork;
  }, [momoPhone, currency, momoNetwork]);

  // Temporary in-memory card inputs (never stored in database/localStorage for security)
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardholderName, setCardholderName] = useState("");

  useEffect(() => {
    if (identity?.fullName && !cardholderName) {
      setCardholderName(identity.fullName);
    }
  }, [identity?.fullName, cardholderName]);

  const detectedBrand = useMemo(() => detectCardBrand(cardNumber), [cardNumber]);

  const handleCardNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 19);
    const brand = detectCardBrand(digits);
    let formatted = digits;
    if (brand === "amex") {
      const p1 = digits.slice(0, 4);
      const p2 = digits.slice(4, 10);
      const p3 = digits.slice(10, 15);
      formatted = [p1, p2, p3].filter(Boolean).join(" ");
    } else {
      formatted = digits.replace(/(.{4})/g, "$1 ").trim();
    }
    setCardNumber(formatted);
  };

  const handleExpiryChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
  };

  const [payInvoice, setPayInvoice] = useState<{
    id: string;
    method: "mobile_money" | "card";
    cardData?: {
      cardNumber: string;
      cvv: string;
      expiryMonth: string;
      expiryYear: string;
      cardholderName: string;
    } | null;
  } | null>(null);
  const [agreeCovenant, setAgreeCovenant] = useState(false);

  const draftKey = identity?.userId ? `${DRAFT_KEY_PREFIX}${identity.userId}` : null;
  const isInitializedRef = useRef(false);

  const { data: categories = [] } = useQuery({ queryKey: ["wcbn", "categories"], queryFn: () => fetchCategories() });
  const { data: settings } = useQuery({ queryKey: ["wcbn", "payment-settings"], queryFn: fetchPaymentSettings });

  // Scroll to top whenever step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const { data, isLoading } = useQuery({
    queryKey: ["portal", "application", wcbnId],
    enabled: !!wcbnId,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data: application } = await supabase.from("wcbn_applications").select("*").eq("wcbn_member_id", wcbnId!).maybeSingle();
      const stages = application
        ? await supabase.from("wcbn_application_stages").select("*").eq("application_id", application.id).order("created_at")
        : { data: [] };
      const invoices = application
        ? await supabase.from("wcbn_invoices").select("*, wcbn_membership_categories(name), wcbn_payments(id, status, reference, created_at, notes)").eq("application_id", application.id).order("installment_number")
        : { data: [] };
      return { application, stages: stages.data ?? [], invoices: (invoices.data ?? []) as (InvoiceRow & { wcbn_payments: { id: string; status: string; reference: string | null; created_at: string; notes: string | null }[] | null })[] };
    },
  });

  const application = data?.application;

  // Restore draft from localStorage or initial application data from server
  useEffect(() => {
    if (!identity?.userId || isInitializedRef.current) return;

    let restoredFromStorage = false;
    if (draftKey) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            if (parsed.answers) setAnswers(parsed.answers);
            if (parsed.categoryId) setCategoryId(parsed.categoryId);
            if (parsed.cycle) setCycle(parsed.cycle);
            if (parsed.method) setMethod(parsed.method);
            if (parsed.momoPhone) setMomoPhone(parsed.momoPhone);
            if (parsed.momoNetwork) setMomoNetwork(parsed.momoNetwork);
            if (typeof parsed.step === "number" && parsed.step >= 0 && parsed.step <= 3) {
              setStep(parsed.step);
            }
            restoredFromStorage = true;
          }
        }
      } catch {
        // ignore parse error
      }
    }

    if (!restoredFromStorage && application?.applicant_data) {
      const d = application.applicant_data as Partial<Answers> & {
        category_id?: string;
        billing_cycle?: BillingCycle;
        payment_method?: PaymentMethod;
        momo_phone?: string;
        momo_network?: "MTN" | "ORANGE";
      };
      setAnswers({ ...EMPTY, ...d });
      if (d.category_id) setCategoryId(d.category_id);
      if (d.billing_cycle) setCycle(d.billing_cycle);
      if (d.payment_method) setMethod(d.payment_method);
      if (d.momo_phone) setMomoPhone(d.momo_phone);
      if (d.momo_network) setMomoNetwork(d.momo_network);
    }

    isInitializedRef.current = true;
  }, [identity?.userId, draftKey, application]);

  // Returning from Flutterwave checkout: verify the transaction, then activate.
  const verify = useMutation({
    mutationFn: (v: { transactionId: string; txRef: string }) => verifyFlutterwavePayment({ data: v }),
    onSuccess: () => {
      toast.success("Payment confirmed — welcome to WCBN!");
      refreshIdentity();
      queryClient.invalidateQueries({ queryKey: ["portal"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const status = q.get("status");
    const txRef = q.get("tx_ref");
    const transactionId = q.get("transaction_id");
    if (!status) return;
    window.history.replaceState({}, "", window.location.pathname);
    if ((status === "successful" || status === "completed") && txRef && transactionId) {
      verify.mutate({ txRef, transactionId });
    } else {
      toast.error("The payment was cancelled. You can try again.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const archetype: CategoryArchetype = getCategoryArchetype(selectedCategory);
  const isInvestorMentor = archetype === "investor_mentor";
  const isMentor = isMentorCategory(selectedCategory);
  const track = getCategoryTrack(selectedCategory);
  const trackLabel = TRACK_LABELS[track];
  const steps: readonly string[] = isMentor ? MENTOR_STEPS : STEPS;
  const billing = selectedCategory ? billingFee(selectedCategory, currency) : null;
  const fee = billing?.amount ?? null;
  // Billed currency: the regional one when the category has a fee in it, otherwise the configured one.
  const feeCurrency = billing?.currency ?? currency;
  const onlineOn = !!settings?.flutterwave_enabled;

  const methods: { value: PaymentMethod; icon: typeof Smartphone; on: boolean; hint: string }[] = [
    { value: "mobile_money", icon: Smartphone, on: onlineOn && !!settings?.mobile_money_enabled, hint: "Instant member activation" },
    { value: "card", icon: CreditCard, on: onlineOn && !!settings?.card_enabled, hint: "Instant member activation" },
    { value: "bank_transfer", icon: Landmark, on: !!settings?.bank_transfer_enabled, hint: "" },
  ];

  const eligible = !!identity?.member || !!identity?.userId;
  const firstInvoice = data?.invoices?.[0];
  const hasUnpaidInvoice = !!firstInvoice && Number(firstInvoice.paid_amount) < Number(firstInvoice.amount);
  const awaitingPayment = (application?.status === "awaiting_payment" || (hasUnpaidInvoice && application?.status !== "approved" && application?.status !== "inducted")) && !editingPlan;
  const submitted = !!application?.status && application.status !== "draft" && !awaitingPayment && !editingPlan;
  const dbTrack: Track = archetypeToDbType(archetype);
  // Mentors are admitted by a single leadership validation, so their tracker is short.
  const trackStages = isMentor
    ? [
        { code: "applied", label: "Application submitted" },
        { code: "leadership_review", label: "Leadership validation" },
        { code: "inducted", label: "Mentor portal activated" },
      ]
    : stagesFor(dbTrack);
  const stageIndex = trackStages.findIndex((s) => s.code === application?.current_stage);

  // Auto-save progress into localStorage on any change
  useEffect(() => {
    if (!draftKey || !isInitializedRef.current || submitted || awaitingPayment) return;
    try {
      const draft = {
        step,
        categoryId,
        cycle,
        method,
        momoPhone,
        momoNetwork,
        answers,
        updatedAt: Date.now(),
      };
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [draftKey, step, categoryId, cycle, method, momoPhone, momoNetwork, answers, submitted, awaitingPayment]);

  // Clear draft on successful payment or submission
  useEffect(() => {
    if ((submitted || awaitingPayment) && draftKey) {
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
    }
  }, [submitted, awaitingPayment, draftKey]);

  // Form completion validation
  const entrepreneurRequired: (keyof Answers)[] = ["business_name", "sector", "country", "city", "business_summary", "impact_statement"];
  // The membership category decides the form: mentors see the mentorship fields, investors do not.
  const showMentorFields = isMentor;
  // Experience & track record is only asked of (and required from) mentors.
  const investorRequired: (keyof Answers)[] = isMentor ? ["experience_summary", "kingdom_vision"] : ["kingdom_vision"];

  // The mentor application has no payment step.
  useEffect(() => {
    if (isMentor && step > MENTOR_STEPS.length - 1) setStep(MENTOR_STEPS.length - 1);
  }, [isMentor, step]);
  // Preferred sectors are stored as one "; "-separated string.
  const selectedSectors = answers.preferred_sectors.split(";").map((x) => x.trim()).filter(Boolean);
  const toggleSector = (sector: string) => {
    const next = selectedSectors.includes(sector)
      ? selectedSectors.filter((x) => x !== sector)
      : [...selectedSectors, sector];
    set("preferred_sectors", next.join("; "));
  };
  const currentRequired = isInvestorMentor ? investorRequired : entrepreneurRequired;

  const missingFormFields = currentRequired.filter((f) => {
    const val = answers[f];
    if (Array.isArray(val)) return val.length === 0;
    return !String(val ?? "").trim();
  });

  const completion = useMemo(() => {
    const fields = currentRequired;
    const done = fields.filter((f) => {
      const val = answers[f];
      if (Array.isArray(val)) return val.length > 0;
      return String(val ?? "").trim().length > 0;
    }).length;
    return Math.round((done / fields.length) * 100);
  }, [answers, currentRequired]);

  // Contextual category resolution (Diaspora vs. Local)
  const isDiasporaApplicant = useMemo(() => {
    const code = (identity?.regionCode ?? "").toUpperCase();
    const name = (identity?.regionName ?? "").toLowerCase();
    const curr = (identity?.regionCurrency ?? "XAF").toUpperCase();

    if (code.includes("EU") || code.includes("NA") || code.includes("US") || code.includes("UK")) return true;
    if (name.includes("europe") || name.includes("north america") || name.includes("diaspora") || name.includes("international")) return true;
    if (curr !== "XAF") return true;
    return false;
  }, [identity]);

  const visibleCategories = useMemo(() => {
    return categories.filter((c) => {
      const isInvestorOrMentor = getCategoryArchetype(c) === "investor_mentor" || c.code === "mentor";
      if (isInvestorOrMentor) return true; // Mentors & Investors always visible to both local and diaspora

      const isDiasporaCategory =
        c.code === "diaspora" ||
        (c.target_audience ?? "").toLowerCase().includes("diaspora") ||
        (c.target_audience ?? "").toLowerCase().includes("international");

      if (isDiasporaApplicant) {
        return isDiasporaCategory;
      } else {
        return !isDiasporaCategory;
      }
    });
  }, [categories, isDiasporaApplicant]);

  const save = useMutation({
    mutationFn: async (submit: boolean): Promise<"pay" | "invoice" | "saved" | "redirect" | "submitted"> => {
      if (!identity) throw new Error("Not signed in");
      if (!categoryId) throw new Error("Please select a membership category first.");

      const memberId = await ensureWcbnMember(identity, dbTrack);
      await supabase.from("wcbn_members").update({ member_type: dbTrack }).eq("id", memberId);

      const { data: version } = await supabase
        .from("wcbn_criteria_versions")
        .select("id")
        .eq("is_active", true)
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!version) throw new Error("No active criteria version has been configured yet.");

      const payload = {
        wcbn_member_id: memberId,
        criteria_version_id: version.id,
        applicant_type: dbTrack,
        applicant_data: {
          ...answers,
          ...(isInvestorMentor && !isMentor ? { advisory_areas: [], mentorship_availability: "", experience_summary: "", investor_role: ROLE_BY_TRACK.investor } : {}),
          ...(isMentor ? { ticket_size: "", investor_role: ROLE_BY_TRACK.mentor } : {}),
          track,
          category_id: categoryId,
          billing_cycle: cycle,
          payment_method: method,
          momo_phone: momoPhone,
          momo_network: momoNetwork,
          archetype,
        },
        wca_verified: !!identity.wcaActive,
        dcg_verified: !!identity.dcgActive,
      };

      let applicationId = application?.id;
      if (application) {
        const { error } = await supabase.from("wcbn_applications").update(payload).eq("id", application.id);
        if (error) throw error;
      } else {
        const { data: created, error } = await supabase.from("wcbn_applications").insert(payload).select("id").single();
        if (error) throw error;
        applicationId = created.id;
      }

      if (submit && isMentor) {
        // No fee and no invoice: the application goes straight to leadership for validation.
        const { error } = await supabase.rpc("wcbn_submit_mentor_application", { _application_id: applicationId! });
        if (error) throw error;
        return "submitted";
      }

      if (submit) {
        if (!method) throw new Error("Please choose a payment method.");
        if (method === "mobile_money" && momoPhone.replace(/\D/g, "").length < 8) {
          throw new Error("Enter a valid mobile money number.");
        }
        if (method === "card") {
          if (cardNumber.replace(/\D/g, "").length < 15) {
            throw new Error("Please enter a valid card number (15–19 digits).");
          }
          const [m, y] = cardExpiry.split("/");
          const monthNum = parseInt(m || "0", 10);
          if (!m || !y || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
            throw new Error("Please enter a valid card expiration month (01–12) and year (MM/YY).");
          }
          if (cardCvv.trim().length < 3) {
            throw new Error("Please enter the CVV / security code on your card.");
          }
        }
        const res = await startOnboardingPayment({
          data: {
            applicationId: applicationId!,
            categoryId,
            cycle,
            method,
            origin: window.location.origin,
            momoPhone: method === "mobile_money" ? momoPhone : undefined,
            momoNetwork: method === "mobile_money" ? momoNetwork : undefined,
          },
        });
        if (method !== "bank_transfer") {
          const cardDataPayload = method === "card" ? {
            cardNumber,
            cardholderName: cardholderName.trim() || identity?.fullName || "WCBN Member",
            expiryMonth: cardExpiry.split("/")[0]?.trim() ?? "",
            expiryYear: cardExpiry.split("/")[1]?.trim() ?? "",
            cvv: cardCvv.trim(),
          } : null;
          setPayInvoice({ id: res.invoiceId, method, cardData: cardDataPayload });
          return "pay";
        }
        return "invoice";
      }
      return "saved";
    },
    onSuccess: (result) => {
      if (draftKey) {
        try { localStorage.removeItem(draftKey); } catch {}
      }
      if (result === "pay") return;
      if (result === "redirect") {
        toast.message("Redirecting to secure Flutterwave checkout…");
        return;
      }
      toast.success(
        result === "submitted"
          ? "Application submitted. Leadership will review it before your portal is activated."
          : result === "invoice"
          ? "Invoice generated! Complete your transfer to activate."
          : "Progress saved successfully",
      );
      refreshIdentity();
      queryClient.invalidateQueries({ queryKey: ["portal"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [proofInvoice, setProofInvoice] = useState<ProofInvoice | null>(null);
  const declared = (firstInvoice?.wcbn_payments ?? []).some((p) => p.status === "pending" || p.status === "declared");

  const declareTransfer = useMutation({
    mutationFn: async () => {
      if (!identity || !firstInvoice) throw new Error("No invoice found");
      const proofPath = transferProof ? await uploadDocument(identity.userId, "payments", transferProof) : null;
      const { error } = await supabase.from("wcbn_payments").insert({
        invoice_id: firstInvoice.id,
        amount: Number(firstInvoice.amount),
        currency_code: firstInvoice.currency_code,
        method: "bank_transfer",
        provider: "bank",
        reference: transferRef || null,
        proof_url: proofPath,
        status: "pending",
        submitted_by: identity.userId,
        paid_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Transfer details submitted! Leadership will verify and activate your membership.");
      queryClient.invalidateQueries({ queryKey: ["portal"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const payExistingInvoice = useMutation({
    mutationFn: async (m: "mobile_money" | "card") => {
      if (!firstInvoice) throw new Error("No invoice found");
      if (m === "card") {
        const rawNum = cardNumber.replace(/\s+/g, "");
        if (!rawNum || rawNum.length < 12) {
          throw new Error("Please enter a valid card number.");
        }
        const parts = cardExpiry.split("/");
        const expMonth = parts[0]?.trim() || "";
        const expYear = parts[1]?.trim() || "";
        if (!expMonth || !expYear || expMonth.length !== 2 || expYear.length !== 2) {
          throw new Error("Please enter card expiration date in MM/YY format.");
        }
        if (!cardCvv.trim() || cardCvv.trim().length < 3) {
          throw new Error("Please enter your card CVV / CVC.");
        }
        const cardDataPayload = {
          cardNumber: rawNum,
          cardholderName: cardholderName.trim() || identity?.fullName || "WCBN Member",
          expiryMonth: expMonth,
          expiryYear: expYear,
          cvv: cardCvv.trim(),
        };
        setPayInvoice({ id: firstInvoice.id, method: "card", cardData: cardDataPayload });
      } else {
        const cleanPhone = momoPhone.trim();
        if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 8) {
          throw new Error("Please enter a valid mobile money number.");
        }
        setPayInvoice({ id: firstInvoice.id, method: "mobile_money", cardData: null });
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => setAnswers((a) => ({ ...a, [key]: value }));

  const toggleArrayItem = (key: "growth_priorities" | "advisory_areas", item: string) => {
    setAnswers((prev) => {
      const list = prev[key];
      const exists = list.includes(item);
      return {
        ...prev,
        [key]: exists ? list.filter((x) => x !== item) : [...list, item],
      };
    });
  };

  const busy = (identityLoading && !identity) || (isLoading && !data && !!wcbnId) || verify.isPending;

  if (busy) {
    return (
      <MemberPage title="My application" description="Loading your application details…">
        <div className="space-y-6">
          <div className="h-32 animate-pulse rounded-3xl border border-border bg-card shadow-card" />
          <div className="h-64 animate-pulse rounded-3xl border border-border bg-card shadow-card" />
        </div>
      </MemberPage>
    );
  }

  return (
    <>
    <PayDialog
      invoiceId={payInvoice?.id ?? null}
      method={payInvoice?.method ?? "mobile_money"}
      phone={momoPhone}
      network={momoNetwork}
      cardData={payInvoice?.cardData ?? null}
      publicKey={settings?.flutterwave_public_key ?? null}
      customer={{
        email: identity?.email ?? "member@wcbn.org",
        name: identity?.profile ? [identity.profile.first_name, identity.profile.last_name].filter(Boolean).join(" ") : "WCBN member",
        phone: momoPhone || identity?.profile?.phone || "",
      }}
      onClose={() => { setPayInvoice(null); queryClient.invalidateQueries({ queryKey: ["portal"] }); }}
      onSwitchToBankTransfer={() => {
        setPayInvoice(null);
        setMethod("bank_transfer");
        queryClient.invalidateQueries({ queryKey: ["portal"] });
      }}
      onPhoneChange={(p, n) => {
        setMomoPhone(p);
        if (n === "MTN" || n === "ORANGE") setMomoNetwork(n);
      }}
    />
    <PaymentProofDialog
      invoice={proofInvoice}
      userId={identity?.userId}
      onClose={() => setProofInvoice(null)}
      onDone={() => queryClient.invalidateQueries({ queryKey: ["portal"] })}
    />
    <MemberPage
      title="WCBN Registration"
      description={
        verify.isPending
          ? "Confirming your payment…"
          : awaitingPayment
          ? "Review your invoice and complete your payment to activate membership."
          : submitted
          ? "Your application is being processed by leadership."
          : "Complete the streamlined onboarding steps and join World Changers Business Network."
      }
    >
      <div className="space-y-6">
        {/* INVOICE & PAYMENT VIEW (When invoice has already been generated) */}
        {awaitingPayment && firstInvoice && (
          <div className="space-y-6">
            <InvoiceCard
              invoice={firstInvoice}
              memberName={identity?.fullName}
              bankAccounts={settings?.bank_accounts}
              note={settings?.invoice_note}
              actions={
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingPlan(true);
                    setStep(0);
                  }}
                >
                  Change Category or Plan
                </Button>
              }
            />

            <section className="rounded-3xl border border-border bg-card p-4 shadow-card sm:p-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {(data?.invoices?.length ?? 0) > 1 ? "Instalment Schedule" : "Payment Confirmation"}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                After paying, upload your payment confirmation against the instalment so finance can validate it.
              </p>
              <ul className="mt-4 space-y-3 sm:hidden">
                {data?.invoices?.map((inv) => {
                  const state = proofState(inv, inv.wcbn_payments);
                  const declinedNote = state === "declined" ? [...(inv.wcbn_payments ?? [])].sort((x, y) => y.created_at.localeCompare(x.created_at))[0]?.notes : null;
                  return (
                    <li key={inv.id} className="rounded-2xl border border-border bg-background p-4">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            Instalment {inv.installment_number} of {inv.installments_total}
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-foreground">{money(Number(inv.amount), inv.currency_code)}</p>
                          <p className="text-xs text-muted-foreground">Due {inv.due_date}</p>
                        </div>
                        <div className="shrink-0">
                          {state === "open" ? (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold capitalize text-muted-foreground">{inv.status}</span>
                          ) : (
                            <ProofStateBadge state={state} />
                          )}
                        </div>
                      </div>
                      {declinedNote && <p className="mt-2 text-xs text-muted-foreground">{declinedNote}</p>}
                      {canUploadProof(state) ? (
                        <Button size="sm" variant="outline" className="mt-3 w-full rounded-xl" onClick={() => setProofInvoice(inv)}>
                          <FileUp className="size-3.5" />
                          {state === "declined" ? "Upload confirmation again" : "Upload payment confirmation"}
                        </Button>
                      ) : (
                        <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                          {state === "paid" ? "Payment validated" : "Confirmation sent to finance"}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="pb-2">Instalment</th>
                      <th className="pb-2">Due Date</th>
                      <th className="pb-2">Amount</th>
                      <th className="pb-2">Status</th>
                      <th className="pb-2 text-right">Payment confirmation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data?.invoices?.map((inv) => {
                      const state = proofState(inv, inv.wcbn_payments);
                      const declinedNote = state === "declined" ? [...(inv.wcbn_payments ?? [])].sort((x, y) => y.created_at.localeCompare(x.created_at))[0]?.notes : null;
                      return (
                        <tr key={inv.id}>
                          <td className="py-2.5 font-medium">
                            {inv.installment_number} of {inv.installments_total}
                          </td>
                          <td className="py-2.5 text-muted-foreground">{inv.due_date}</td>
                          <td className="py-2.5 font-semibold">{money(Number(inv.amount), inv.currency_code)}</td>
                          <td className="py-2.5">
                            {state === "open" ? (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold capitalize text-muted-foreground">{inv.status}</span>
                            ) : (
                              <ProofStateBadge state={state} />
                            )}
                            {declinedNote && <p className="mt-1 max-w-48 text-[11px] text-muted-foreground">{declinedNote}</p>}
                          </td>
                          <td className="py-2.5 text-right">
                            {canUploadProof(state) ? (
                              <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setProofInvoice(inv)}>
                                <FileUp className="size-3.5" />
                                {state === "declined" ? "Upload again" : "Upload"}
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">{state === "paid" ? "Validated" : "Sent to finance"}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {firstInvoice.payment_method !== "bank_transfer" && (
            <section className="rounded-3xl border border-border bg-card p-6 shadow-card space-y-6">
              <div>
                <h3 className="text-base font-bold text-foreground">Complete Payment</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Select your preferred payment method below to complete payment and activate your membership for Invoice #{firstInvoice.invoice_number}.
                </p>
              </div>

              {/* Payment Method Selector Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                {settings?.mobile_money_enabled && (
                  <button
                    type="button"
                    onClick={() => setMethod("mobile_money")}
                    className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      (method || firstInvoice.payment_method) === "mobile_money"
                        ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary"
                        : "border-border hover:border-primary/40 bg-card"
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl ${
                        (method || firstInvoice.payment_method) === "mobile_money"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Smartphone className="size-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">Mobile Money</p>
                      <p className="text-[11px] text-muted-foreground">MTN MoMo, Orange Money</p>
                    </div>
                  </button>
                )}

                {settings?.card_enabled && (
                  <button
                    type="button"
                    onClick={() => setMethod("card")}
                    className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      (method || firstInvoice.payment_method) === "card"
                        ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary"
                        : "border-border hover:border-primary/40 bg-card"
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl ${
                        (method || firstInvoice.payment_method) === "card"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <CreditCard className="size-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">Credit / Debit Card</p>
                      <p className="text-[11px] text-muted-foreground">Visa, Mastercard, Verve</p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMethod("bank_transfer")}
                  className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    (method || firstInvoice.payment_method) === "bank_transfer"
                      ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary"
                      : "border-border hover:border-primary/40 bg-card"
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-xl ${
                      (method || firstInvoice.payment_method) === "bank_transfer"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Landmark className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-foreground">Bank Wire / Transfer</p>
                    <p className="text-[11px] text-muted-foreground">Direct bank deposit</p>
                  </div>
                </button>
              </div>

              {/* Form 1: Mobile Money Direct Payment */}
              {(method || firstInvoice.payment_method) === "mobile_money" && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                    <div>
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Smartphone className="size-4 text-primary" /> Mobile Money Payment
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Confirm or update the phone number to be debited for this invoice.
                      </p>
                    </div>
                    {detectedNetwork && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          detectedNetwork === "MTN"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                            : "bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30"
                        }`}
                      >
                        ⚡ {detectedNetwork === "MTN" ? "MTN Mobile Money" : "Orange Money"}
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <Field label="Mobile Money Phone Number">
                      <div className="relative">
                        <Input
                          placeholder="e.g. 675681310 or +237675681310"
                          value={momoPhone}
                          onChange={(e) => handleMomoPhoneChange(e.target.value)}
                          className="h-10 text-sm font-mono pr-28"
                        />
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          {detectedNetwork ? (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-background border border-border">
                              {detectedNetwork}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">MTN / Orange</span>
                          )}
                        </div>
                      </div>
                    </Field>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground bg-background/60 rounded-xl p-3 border border-border/50">
                      <Info className="size-4 text-primary shrink-0" />
                      <span>
                        When you click <strong>Pay with Mobile Money</strong>, an in-app prompt will appear and you will receive a push authorization prompt on your handset. Enter your PIN to approve the debit.
                      </span>
                    </div>

                    <div className="pt-2">
                      <Button
                        disabled={payExistingInvoice.isPending || !momoPhone.trim()}
                        onClick={() => payExistingInvoice.mutate("mobile_money")}
                        className="gap-2 w-full sm:w-auto h-11 px-6 text-sm font-semibold"
                      >
                        {payExistingInvoice.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Smartphone className="size-4" />
                        )}
                        Pay {money(Number(firstInvoice.amount), firstInvoice.currency_code)} with Mobile Money
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Form 2: Direct Credit / Debit Card Form */}
              {(method || firstInvoice.payment_method) === "card" && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6 space-y-5">
                  {/* Header: Title + Flutterwave Supported Brands Strip */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
                    <div>
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <CreditCard className="size-4 text-primary" /> Card Payment Details
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Enter your card details below for direct in-app payment. Card data is tokenized securely via Flutterwave.
                      </p>
                    </div>

                    {/* Supported cards strip */}
                    <div className="flex items-center gap-1.5 self-start sm:self-auto bg-background/80 px-2.5 py-1.5 rounded-xl border border-border/60 shadow-2xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                        Accepted:
                      </span>
                      <VisaBadge active={detectedBrand === "visa"} />
                      <MastercardBadge active={detectedBrand === "mastercard"} />
                      <VerveBadge active={detectedBrand === "verve"} />
                      <AmexBadge active={detectedBrand === "amex"} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Cardholder Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Cardholder Full Name *</span>
                        <span className="text-[11px] text-muted-foreground font-normal">
                          Matches name on card or official ID
                        </span>
                      </label>
                      <div className="relative">
                        <Input
                          placeholder="e.g. John Doe"
                          value={cardholderName}
                          onChange={(e) => setCardholderName(e.target.value)}
                          className="h-10 text-sm bg-card border-border pr-10"
                        />
                        <UserRound className="size-4 text-muted-foreground/60 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    {/* Stripe-style Segmented Card Box */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Card Information *</span>
                        {detectedBrand !== "generic" && (
                          <span className="text-[11px] font-semibold text-primary capitalize flex items-center gap-1">
                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            {detectedBrand} card detected
                          </span>
                        )}
                      </label>

                      <div className="rounded-xl border border-border bg-card shadow-xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden divide-y divide-border">
                        {/* Top row: Card Number with dynamic brand badge */}
                        <div className="relative flex items-center px-3.5 py-2.5 bg-card">
                          <div className="mr-3 shrink-0 flex items-center justify-center">
                            {detectedBrand === "visa" ? (
                              <VisaBadge active className="h-4.5 w-auto" />
                            ) : detectedBrand === "mastercard" ? (
                              <MastercardBadge active className="h-4.5 w-auto" />
                            ) : detectedBrand === "verve" ? (
                              <VerveBadge active className="h-4.5 w-auto" />
                            ) : detectedBrand === "amex" ? (
                              <AmexBadge active className="h-4.5 w-auto" />
                            ) : (
                              <CreditCard className="size-4.5 text-muted-foreground/60" />
                            )}
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="cc-number"
                            placeholder="1234  5678  9012  3456"
                            value={cardNumber}
                            maxLength={detectedBrand === "amex" ? 17 : 23}
                            onChange={(e) => handleCardNumberChange(e.target.value)}
                            className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono tracking-wider focus:outline-hidden"
                          />
                          {cardNumber && (
                            <button
                              type="button"
                              onClick={() => setCardNumber("")}
                              className="text-muted-foreground/60 hover:text-foreground text-xs p-1"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {/* Bottom row: Expiry + CVC */}
                        <div className="grid grid-cols-2 divide-x divide-border bg-card">
                          <div className="flex items-center px-3.5 py-2.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="cc-exp"
                              placeholder="MM / YY"
                              value={cardExpiry}
                              maxLength={5}
                              onChange={(e) => handleExpiryChange(e.target.value)}
                              className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono focus:outline-hidden"
                            />
                          </div>

                          <div className="flex items-center px-3.5 py-2.5">
                            <input
                              type="password"
                              inputMode="numeric"
                              autoComplete="cc-csc"
                              placeholder="CVC"
                              value={cardCvv}
                              maxLength={4}
                              onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                              className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono tracking-widest focus:outline-hidden"
                            />
                            <Lock className="size-3.5 text-muted-foreground/50 shrink-0 ml-2" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Security Notice */}
                    <div className="flex items-start gap-3 rounded-xl bg-background/60 border border-border/60 p-3.5 text-xs text-muted-foreground">
                      <ShieldCheck className="size-4.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-foreground">Bank-Grade 256-Bit SSL Encryption</strong>
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            PCI-DSS Level 1 Compliant
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          Card data is securely tokenized with Flutterwave. WCBN never saves, logs, or stores your card number or security code on its servers or local storage.
                        </p>
                      </div>
                    </div>

                    {/* Submit Card Payment Button */}
                    <div className="pt-2">
                      <Button
                        disabled={payExistingInvoice.isPending || !cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim()}
                        onClick={() => payExistingInvoice.mutate("card")}
                        className="gap-2 w-full sm:w-auto h-11 px-6 text-sm font-semibold"
                      >
                        {payExistingInvoice.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <CreditCard className="size-4" />
                        )}
                        Pay {money(Number(firstInvoice.amount), firstInvoice.currency_code)} by Card
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Form 3: Official Bank Transfer */}
              {(method || firstInvoice.payment_method) === "bank_transfer" && (
                <div className="rounded-2xl border border-border bg-muted/20 p-5 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Landmark className="size-4 text-primary" /> Official Bank Transfer
                    </h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Transfer to any of the official bank accounts listed on your invoice above, then submit your slip reference here.
                    </p>
                  </div>

                  {declared ? (
                    <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary font-medium">
                      <CheckCircle2 className="size-4" /> Transfer details received. Leadership will verify and activate your membership shortly.
                    </p>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                      <Field label="Bank transfer reference">
                        <Input
                          value={transferRef}
                          onChange={(e) => setTransferRef(e.target.value)}
                          placeholder="Reference on your bank slip"
                        />
                      </Field>
                      <Field label="Receipt / Slip (optional)">
                        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm hover:border-primary/50">
                          <FileUp className="size-4" />
                          <span className="truncate">{transferProof ? transferProof.name : "Attach receipt"}</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => setTransferProof(e.target.files?.[0] ?? null)}
                          />
                        </label>
                      </Field>
                      <Button
                        disabled={declareTransfer.isPending || !transferRef}
                        onClick={() => declareTransfer.mutate()}
                      >
                        {declareTransfer.isPending ? <Loader2 className="animate-spin" /> : <Send className="size-4" />}
                        Submit transfer details
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </section>
            )}
          </div>
        )}

        {/* 4-STEP STREAMLINED WIZARD VIEW */}
        {!busy && !submitted && !awaitingPayment && (
          <div className="rounded-3xl border border-border bg-card p-6 shadow-card">
            {/* Step Progress Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-sm">
                <span className="w-full font-medium text-foreground sm:w-auto">
                  Step {step + 1} of {steps.length}: {steps[step]}
                </span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {selectedCategory && (
                    <span className="hidden sm:inline font-semibold text-primary mr-2">
                      {trackLabel}
                    </span>
                  )}
                  {step === 1 && `Form ${completion}% completed`}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full gradient-brand transition-all duration-300"
                  style={{ width: `${((step + 1) / steps.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Mobile View: Active Step Pill Only */}
            <div className="sm:hidden mb-6 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full gradient-brand text-white px-3.5 py-1.5 text-xs font-semibold shadow-xs">
                Step {step + 1} of {steps.length}: {steps[step]}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                {step === 1 && `${completion}% done`}
              </span>
            </div>

            {/* Desktop View: Full Step Numbered Breadcrumb Pills */}
            <ol className="hidden sm:flex mb-8 flex-wrap gap-2">
              {steps.map((label, i) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => {
                      if (i > step) {
                        if (!categoryId && i > 0) {
                          toast.error("Please select a membership category first.");
                          return;
                        }
                        if (missingFormFields.length > 0 && i > 1) {
                          toast.error("Please complete the required registration fields first.");
                          return;
                        }
                        if (i === 3 && !agreeCovenant) { // payment step
                          toast.error("Please review your application and agree to the WCBN Covenant first.");
                          return;
                        }
                      }
                      setStep(i);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      step === i
                        ? "gradient-brand text-white shadow-sm"
                        : i < step
                        ? "bg-primary/10 text-primary hover:bg-primary/20"
                        : "bg-muted text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {i + 1}. {label}
                  </button>
                </li>
              ))}
            </ol>

            <fieldset disabled={submitted} className="contents">
              {/* STEP 0: CATEGORY SELECTION (Contextual Local vs. Diaspora, No Filter Buttons) */}
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-foreground">Choose Your Membership Category</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {isDiasporaApplicant
                        ? "Displaying international & diaspora categories configured for your region."
                        : "Displaying local categories configured for your region."}{" "}
                      Fees are shown in the currency you will be billed in.
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {visibleCategories.map((c) => {
                      const on = c.id === categoryId;
                      const cardFee = billingFee(c, currency);
                      const f = cardFee?.amount ?? null;
                      const isInv = getCategoryArchetype(c) === "investor_mentor";
                      const cardIsMentor = isMentorCategory(c);

                      return (
                        <div
                          key={c.id}
                          onClick={() => {
                            setCategoryId(c.id);
                            if (!c.allow_installments) setCycle("annual");
                          }}
                          className={`cursor-pointer rounded-2xl border p-5 text-left transition flex flex-col justify-between ${
                            on
                              ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-md"
                              : "border-border hover:border-primary/40 bg-card hover:bg-muted/30"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                                  isInv
                                    ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-200/50"
                                    : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-200/50"
                                }`}
                              >
                                {TRACK_LABELS[getCategoryTrack(c)]}
                              </span>
                              <span className="text-base font-extrabold text-foreground">
                                {cardIsMentor ? "No fee" : f != null ? `${money(f, cardFee?.currency ?? currency)}/yr` : "Dynamic Fee"}
                              </span>
                            </div>

                            <h4 className="mt-2 text-base font-bold text-foreground">{c.name}</h4>
                            {c.description && <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>}
                            {c.target_audience && (
                              <p className="mt-1 text-[11px] text-muted-foreground font-medium">
                                Target audience: <span className="text-foreground">{c.target_audience}</span>
                              </p>
                            )}

                            {c.benefits && c.benefits.length > 0 && (
                              <div className="mt-3 border-t border-border/60 pt-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                  Included Benefits
                                </p>
                                <ul className="space-y-1 text-xs text-muted-foreground">
                                  {c.benefits.slice(0, 3).map((b, idx) => (
                                    <li key={idx} className="flex items-center gap-1.5">
                                      <CheckCircle2 className="size-3 text-primary shrink-0" />
                                      <span className="truncate">{b}</span>
                                    </li>
                                  ))}
                                  {c.benefits.length > 3 && (
                                    <li className="text-[11px] text-primary font-medium pl-4">
                                      + {c.benefits.length - 3} more strategic benefits
                                    </li>
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                            <span>
                              {cardIsMentor
                                ? "No fee · admitted after leadership validation"
                                : c.allow_installments
                                ? "Flexible instalments (Annual, Semi-annual, Quarterly)"
                                : "Annual one-time fee"}
                            </span>
                            <span className={`font-semibold ${on ? "text-primary" : "text-muted-foreground"}`}>
                              {on ? "Selected ✓" : "Click to select"}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {visibleCategories.length === 0 && (
                      <p className="text-sm text-muted-foreground col-span-2 py-8 text-center">
                        No membership categories found for your regional profile.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 1: REGISTRATION DETAILS (Dynamic Form based on Archetype) */}
              {step === 1 && (
                <div className="space-y-6">
                  {/* FORM PATH A: ENTREPRENEUR */}
                  {!isInvestorMentor && (
                    <div className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Business or Trading Name *">
                          <Input
                            value={answers.business_name}
                            onChange={(e) => set("business_name", e.target.value)}
                            placeholder="e.g. Hope Agro Ventures"
                          />
                        </Field>

                        <Field label="Industry / Sector *">
                          <Select value={answers.sector} onValueChange={(v) => set("sector", v)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select primary sector" />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {SECTORS.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {s}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field label="Country of Operation *">
                          <Select value={answers.country} onValueChange={(v) => set("country", v)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {COUNTRIES.map((c) => (
                                <SelectItem key={c} value={c}>
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field label="City or Cities of Operation *">
                          <Input
                            value={answers.city}
                            onChange={(e) => set("city", e.target.value)}
                            placeholder="e.g. Douala, Yaoundé"
                          />
                        </Field>

                        <Field label="Business Stage">
                          <Select value={answers.business_stage} onValueChange={(v) => set("business_stage", v)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select your current stage" />
                            </SelectTrigger>
                            <SelectContent>
                              {BUSINESS_STAGES.map((st) => (
                                <SelectItem key={st} value={st}>
                                  {st}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field label="Website / LinkedIn / Social Profile (Optional)">
                          <Input
                            value={answers.website_url}
                            onChange={(e) => set("website_url", e.target.value)}
                            placeholder="https://..."
                          />
                        </Field>

                        <Field label="Registration / Tax ID (Optional)" className="md:col-span-2">
                          <Input
                            value={answers.registration_number}
                            onChange={(e) => set("registration_number", e.target.value)}
                            placeholder="RCCM, NIU, or business licence number"
                          />
                        </Field>

                        <Field label="What does your business do? (Executive Summary) *" className="md:col-span-2">
                          <Textarea
                            rows={4}
                            value={answers.business_summary}
                            onChange={(e) => set("business_summary", e.target.value)}
                            placeholder="Briefly describe your products, services, target market, and value proposition..."
                          />
                        </Field>
                      </div>

                      {/* Growth Priorities */}
                      <div>
                        <Label className="mb-2 block font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                          Primary Growth Priorities in WCBN
                        </Label>
                        <p className="text-xs text-muted-foreground mb-3">Select the core areas where you seek network support:</p>
                        <div className="flex flex-wrap gap-2">
                          {GROWTH_PRIORITIES.map((p) => {
                            const on = answers.growth_priorities.includes(p);
                            return (
                              <button
                                type="button"
                                key={p}
                                onClick={() => toggleArrayItem("growth_priorities", p)}
                                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                                  on ? "gradient-brand text-white" : "bg-muted text-muted-foreground hover:bg-secondary"
                                }`}
                              >
                                {p}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* SDGs */}
                      <div>
                        <Label className="mb-2 block font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                          Sustainable Development Goals (SDGs) You Advance
                        </Label>
                        <div className="flex flex-wrap gap-1.5">
                          {SDGS.map((label, i) => {
                            const n = i + 1;
                            const on = answers.sdgs.includes(n);
                            return (
                              <button
                                type="button"
                                key={n}
                                onClick={() =>
                                  set("sdgs", on ? answers.sdgs.filter((s) => s !== n) : [...answers.sdgs, n])
                                }
                                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                                  on ? "gradient-brand text-white shadow-xs" : "bg-muted text-muted-foreground hover:bg-secondary"
                                }`}
                              >
                                {n}. {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <Field label="3–5 Year Kingdom Impact Commitment *">
                        <Textarea
                          rows={4}
                          value={answers.impact_statement}
                          onChange={(e) => set("impact_statement", e.target.value)}
                          placeholder="How does your enterprise create Kingdom impact, generate dignified employment, and serve your community?"
                        />
                      </Field>
                    </div>
                  )}

                  {/* FORM PATH B: INVESTOR or MENTOR (decided by the membership category) */}
                  {isInvestorMentor && (
                    <div className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        <Field label="LinkedIn / Professional Profile URL (Optional)">
                          <Input
                            value={answers.linkedin_url}
                            onChange={(e) => set("linkedin_url", e.target.value)}
                            placeholder="https://linkedin.com/in/..."
                          />
                        </Field>

                        {!isMentor && (
                          <Field label="Annual Investment Capacity">
                            <Select value={answers.ticket_size} onValueChange={(v) => set("ticket_size", v)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select annual investment capacity" />
                              </SelectTrigger>
                              <SelectContent>
                                {TICKET_SIZES.map((ts) => (
                                  <SelectItem key={ts} value={ts}>
                                    {ts}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Field>
                        )}

                        {showMentorFields && (
                          <Field label="Mentorship & Advisory Availability">
                            <Select value={answers.mentorship_availability} onValueChange={(v) => set("mentorship_availability", v)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select advisory availability" />
                              </SelectTrigger>
                              <SelectContent>
                                {MENTORSHIP_AVAILABILITY.map((ma) => (
                                  <SelectItem key={ma} value={ma}>
                                    {ma}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Field>
                        )}

                        <Field label={isMentor ? "Preferred Sectors for Mentoring" : "Preferred Sectors for Investing"}>
                          <MultiSelectDropdown
                            placeholder="Select preferred sectors"
                            options={PREFERRED_SECTORS.map((ps) => ({ value: ps, label: ps }))}
                            selected={selectedSectors}
                            onToggle={toggleSector}
                          />
                        </Field>

                        {showMentorFields && (
                          <Field label="Domains of Mentorship & Strategic Expertise">
                            <MultiSelectDropdown
                              placeholder="Select the areas where you can guide entrepreneurs"
                              options={ADVISORY_DOMAINS.map((ad) => ({ value: ad, label: ad }))}
                              selected={answers.advisory_areas}
                              onToggle={(ad) => toggleArrayItem("advisory_areas", ad)}
                            />
                          </Field>
                        )}

                        <Field
                          label={isMentor ? "SDGs Aligned with Your Mentorship" : "SDGs Aligned with Your Strategic Investments"}
                          className={showMentorFields ? "md:col-span-2" : ""}
                        >
                          <MultiSelectDropdown
                            placeholder="Select the SDGs you align with"
                            options={SDGS.map((label, i) => ({ value: String(i + 1), label: `${i + 1}. ${label}` }))}
                            selected={answers.sdgs.map(String)}
                            onToggle={(v) => {
                              const n = Number(v);
                              set("sdgs", answers.sdgs.includes(n) ? answers.sdgs.filter((s) => s !== n) : [...answers.sdgs, n]);
                            }}
                          />
                        </Field>
                      </div>

                      {showMentorFields && (
                        <Field label="Executive Experience & Track Record *">
                          <Textarea
                            rows={4}
                            value={answers.experience_summary}
                            onChange={(e) => set("experience_summary", e.target.value)}
                            placeholder="Briefly describe your executive leadership, entrepreneurship background, or investment experience..."
                          />
                        </Field>
                      )}

                      <Field label="Kingdom Vision & Contribution to African Businesses *">
                        <Textarea
                          rows={4}
                          value={answers.kingdom_vision}
                          onChange={(e) => set("kingdom_vision", e.target.value)}
                          placeholder="How do you desire to steward your capital, strategic networks, and wisdom to empower Kingdom businesses in Africa?"
                        />
                      </Field>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: REVIEW & COVENANT */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-foreground">Review & Confirm Your Membership</h3>
                      <p className="text-xs text-muted-foreground">
                        {isMentor
                          ? "Please verify your details below and agree to the WCBN Covenant, then submit for leadership validation."
                          : "Please verify your registration details below and agree to the WCBN Covenant before proceeding to payment."}
                      </p>
                    </div>
                  </div>

                  {missingFormFields.length > 0 && (
                    <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <strong className="font-semibold">Required fields missing:</strong>{" "}
                        {missingFormFields.map((f) => f.replace(/_/g, " ")).join(", ")}
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setStep(1)} className="shrink-0 text-xs h-7 self-start sm:self-auto">
                        Complete in Step 2
                      </Button>
                    </div>
                  )}

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-3 text-sm">
                    <Row label="Applicant Name" value={identity?.fullName ?? "—"} />
                    <Row label="WCA Member ID" value={identity?.member?.member_id ?? "—"} />
                    <Row label="WCA Region" value={`${identity?.regionName ?? "—"} (${currency})`} />
                    <Row
                      label="Membership Category"
                      value={`${selectedCategory?.name ?? "—"} (${trackLabel})`}
                    />
                    {isMentor && <Row label="Membership Fee" value="Exempt / Complimentary" />}

                    {!isInvestorMentor ? (
                      <>
                        <Row label="Business Name" value={answers.business_name || "—"} />
                        <Row label="Industry / Sector" value={answers.sector || "—"} />
                        <Row label="Operating Location" value={[answers.city, answers.country].filter(Boolean).join(", ") || "—"} />
                        <Row label="Business Stage" value={answers.business_stage || "—"} />
                        {answers.business_summary && (
                          <Row label="Business Summary" value={answers.business_summary} />
                        )}
                        {answers.impact_statement && (
                          <Row label="Kingdom Impact Commitment" value={answers.impact_statement} />
                        )}
                        {answers.website_url && <Row label="Website" value={answers.website_url} />}
                        {answers.registration_number && (
                          <Row label="Registration / Tax ID" value={answers.registration_number} />
                        )}
                        {answers.growth_priorities.length > 0 && (
                          <Row label="Growth Priorities" value={answers.growth_priorities.join(", ")} />
                        )}
                      </>
                    ) : (
                      <>
                        {answers.linkedin_url && <Row label="LinkedIn Profile" value={answers.linkedin_url} />}
                        {!isMentor && answers.ticket_size && <Row label="Annual Investment Capacity" value={answers.ticket_size} />}
                        {showMentorFields && answers.mentorship_availability && (
                          <Row label="Mentorship Availability" value={answers.mentorship_availability} />
                        )}
                        {answers.preferred_sectors && (
                          <Row label="Preferred Sectors" value={answers.preferred_sectors} />
                        )}
                        {showMentorFields && answers.experience_summary && (
                          <Row label="Executive Experience" value={answers.experience_summary} />
                        )}
                        {answers.kingdom_vision && (
                          <Row label="Kingdom Vision" value={answers.kingdom_vision} />
                        )}
                        {showMentorFields && answers.advisory_areas.length > 0 && (
                          <Row label="Mentorship Domains" value={answers.advisory_areas.join(", ")} />
                        )}
                      </>
                    )}

                    {answers.sdgs.length > 0 && (
                      <Row label="Aligned SDGs" value={answers.sdgs.map((n) => `SDG ${n}`).join(", ")} />
                    )}
                  </div>

                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="covenant"
                      checked={agreeCovenant}
                      onChange={(e) => setAgreeCovenant(e.target.checked)}
                      className="mt-1 size-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                    />
                    <label htmlFor="covenant" className="text-xs text-muted-foreground cursor-pointer select-none">
                      <strong className="text-foreground">WCBN Covenant Agreement:</strong> By proceeding, I confirm that all submitted details are truthful, align with Biblical ethics in marketplace leadership, and agree to uphold the World Changers Business Network covenant.
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 3: PAYMENT & SUBMIT */}
              {step === 3 && !isMentor && (
                <div className="space-y-8">
                  {/* Part 1: Payment Plan */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-foreground">1. Select Your Payment Plan</h3>
                      <p className="text-xs text-muted-foreground">
                        Membership tier: <strong className="text-foreground">{selectedCategory?.name}</strong> · Base fee:{" "}
                        <strong className="text-primary">{fee != null ? `${money(fee, feeCurrency)}/year` : "Calculated"}</strong>
                      </p>
                    </div>

                    {selectedCategory?.allow_installments ? (
                      <DetailDropdown
                        placeholder="Choose a payment plan"
                        value={cycle}
                        onChange={(v) => setCycle(v as typeof cycle)}
                        options={CYCLES.map((c) => {
                          const partAmt = fee != null ? instalment(fee, c.value, feeCurrency) : null;
                          const amt = partAmt != null ? money(partAmt, feeCurrency) : "—";
                          return {
                            value: c.value,
                            title: c.label,
                            description: c.blurb,
                            ...(c.parts > 1 ? { note: `${c.parts} payments of ${amt}` } : {}),
                            metaLabel: "Due today",
                            meta: amt,
                          };
                        })}
                      />
                    ) : (
                      <div className="rounded-2xl border border-border bg-muted/20 p-4">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="size-5 text-primary mt-0.5" />
                          <div>
                            <h4 className="text-sm font-bold text-foreground">Annual One-Time Fee</h4>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              This strategic membership tier is billed on an annual one-time basis ({fee != null ? money(fee, feeCurrency) : ""}).
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Installment breakdown preview */}
                    {selectedCategory?.allow_installments && cycle !== "annual" && fee != null && (
                      <div className="rounded-2xl border border-border bg-muted/10 p-3.5 text-xs">
                        <p className="font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 text-[11px]">
                          Projected Instalment Schedule
                        </p>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-border text-muted-foreground text-left">
                                <th className="pb-1">Instalment</th>
                                <th className="pb-1">Schedule</th>
                                <th className="pb-1">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {Array.from({ length: CYCLES.find((c) => c.value === cycle)?.parts ?? 1 }, (_, i) => (
                                <tr key={i}>
                                  <td className="py-1.5 font-medium">Instalment {i + 1}</td>
                                  <td className="py-1.5 text-muted-foreground">
                                    {i === 0
                                      ? "Due today at registration"
                                      : cycle === "semi_annual"
                                      ? "In 6 months"
                                      : `In ${i * 3} months`}
                                  </td>
                                  <td className="py-1.5 font-bold text-foreground">
                                    {money(instalment(fee, cycle, feeCurrency), feeCurrency)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Part 2: Payment Method */}
                  <div className="space-y-4 border-t border-border pt-6">
                    <div>
                      <h3 className="text-base font-bold text-foreground">2. Select Your Payment Method</h3>
                      <p className="text-xs text-muted-foreground">
                        Select how you would like to initiate your registration payment today.
                      </p>
                    </div>

                    {methods.some((m) => m.on) ? (
                      <DetailDropdown
                        placeholder="Choose a payment method"
                        value={method}
                        onChange={(v) => setMethod(v as typeof method)}
                        options={methods
                          .filter((m) => m.on)
                          .map((m) => ({
                            value: m.value,
                            title: METHOD_LABELS[m.value],
                            description: m.hint,
                            note:
                              m.value === "bank_transfer"
                                ? ""
                                : "Instant in-app payment initiation.",
                            icon: m.icon,
                          }))}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground py-6 text-center">
                        Payment methods are currently being configured by administration. Please check back shortly.
                      </p>
                    )}
                  </div>

                  {/* Part 3: Contextual Sub-Forms (Strictly BELOW the payment option cards) */}
                  {method === "mobile_money" && (
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                          <Smartphone className="size-4 text-primary" />
                          Mobile Money Account Confirmation
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Confirm or update the phone number to be debited for this payment. A direct push prompt will be sent to your handset.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Field label="Mobile Money Number *">
                          <div className="relative">
                            <Input
                              inputMode="tel"
                              placeholder="e.g. 678135701 or 2376XXXXXXXX"
                              value={momoPhone}
                              onChange={(e) => handleMomoPhoneChange(e.target.value)}
                              className="pr-36 font-mono text-sm"
                            />
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                              {detectedNetwork ? (
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold shadow-2xs ${
                                    detectedNetwork === "MTN"
                                      ? "bg-amber-400 text-amber-950 dark:bg-amber-500 dark:text-amber-950"
                                      : "bg-orange-500 text-white"
                                  }`}
                                >
                                  ⚡ {detectedNetwork === "MTN" ? "MTN MoMo" : "Orange Money"}
                                </span>
                              ) : (
                                <span className="text-[11px] text-muted-foreground font-medium px-1">
                                  MTN / Orange
                                </span>
                              )}
                            </div>
                          </div>
                        </Field>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {detectedNetwork ? (
                            <span className="flex items-center gap-1.5 text-foreground font-medium">
                              <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                              Operator detected:{" "}
                              <strong className={detectedNetwork === "MTN" ? "text-amber-600 dark:text-amber-400" : "text-orange-600"}>
                                {detectedNetwork === "MTN" ? "MTN Mobile Money" : "Orange Money"}
                              </strong>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              Enter your mobile money number. The network operator is automatically detected.
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground bg-background/50 rounded-xl p-3 border border-border/50">
                        <Info className="size-4 text-primary shrink-0" />
                        <span>
                          When you click <strong>Submit</strong>, you will receive an in-app payment prompt and a direct push notification on your handset. Enter your PIN to approve the transfer.
                        </span>
                      </div>
                    </div>
                  )}

                  {method === "card" && (
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6 space-y-5">
                      {/* Header: Title + Flutterwave Supported Brands Strip */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
                        <div>
                          <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <CreditCard className="size-4 text-primary" />
                            Card Payment Details
                          </h4>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Enter your Visa, Mastercard, Verve, or Amex card details below. Card data is tokenized securely via Flutterwave.
                          </p>
                        </div>

                        {/* Supported cards strip */}
                        <div className="flex items-center gap-1.5 self-start sm:self-auto bg-background/80 px-2.5 py-1.5 rounded-xl border border-border/60 shadow-2xs">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                            Accepted:
                          </span>
                          <VisaBadge active={detectedBrand === "visa"} />
                          <MastercardBadge active={detectedBrand === "mastercard"} />
                          <VerveBadge active={detectedBrand === "verve"} />
                          <AmexBadge active={detectedBrand === "amex"} />
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* 1. Cardholder Name */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                            <span>Cardholder Full Name *</span>
                            <span className="text-[11px] text-muted-foreground font-normal">
                              Matches name on card or official ID
                            </span>
                          </label>
                          <div className="relative">
                            <Input
                              placeholder="e.g. John Doe"
                              value={cardholderName}
                              onChange={(e) => setCardholderName(e.target.value)}
                              className="h-10 text-sm bg-card border-border pr-10"
                            />
                            <UserRound className="size-4 text-muted-foreground/60 absolute right-3 top-3 pointer-events-none" />
                          </div>
                        </div>

                        {/* 2. Stripe-style Segmented Card Box */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                            <span>Card Information *</span>
                            {detectedBrand !== "generic" && (
                              <span className="text-[11px] font-semibold text-primary capitalize flex items-center gap-1">
                                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {detectedBrand} card detected
                              </span>
                            )}
                          </label>

                          <div className="rounded-xl border border-border bg-card shadow-xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden divide-y divide-border">
                            {/* Top row: Card Number with dynamic brand badge */}
                            <div className="relative flex items-center px-3.5 py-2.5 bg-card">
                              <div className="mr-3 shrink-0 flex items-center justify-center">
                                {detectedBrand === "visa" ? (
                                  <VisaBadge active className="h-4.5 w-auto" />
                                ) : detectedBrand === "mastercard" ? (
                                  <MastercardBadge active className="h-4.5 w-auto" />
                                ) : detectedBrand === "verve" ? (
                                  <VerveBadge active className="h-4.5 w-auto" />
                                ) : detectedBrand === "amex" ? (
                                  <AmexBadge active className="h-4.5 w-auto" />
                                ) : (
                                  <CreditCard className="size-4.5 text-muted-foreground/60" />
                                )}
                              </div>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="cc-number"
                                placeholder="1234  5678  9012  3456"
                                value={cardNumber}
                                maxLength={detectedBrand === "amex" ? 17 : 23}
                                onChange={(e) => handleCardNumberChange(e.target.value)}
                                className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono tracking-wider focus:outline-hidden"
                              />
                              {cardNumber && (
                                <button
                                  type="button"
                                  onClick={() => setCardNumber("")}
                                  className="text-muted-foreground/60 hover:text-foreground text-xs p-1"
                                >
                                  ✕
                                </button>
                              )}
                            </div>

                            {/* Bottom row: Expiry + CVC */}
                            <div className="grid grid-cols-2 divide-x divide-border bg-card">
                              {/* Expiry */}
                              <div className="flex items-center px-3.5 py-2.5">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="cc-exp"
                                  placeholder="MM / YY"
                                  value={cardExpiry}
                                  maxLength={5}
                                  onChange={(e) => handleExpiryChange(e.target.value)}
                                  className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono focus:outline-hidden"
                                />
                              </div>

                              {/* CVC */}
                              <div className="flex items-center px-3.5 py-2.5">
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  autoComplete="cc-csc"
                                  placeholder="CVC"
                                  value={cardCvv}
                                  maxLength={detectedBrand === "amex" ? 4 : 4}
                                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                  className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/40 text-sm font-mono tracking-widest focus:outline-hidden"
                                />
                                <Lock className="size-3.5 text-muted-foreground/50 shrink-0 ml-2" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Security Reassurance Footer */}
                      <div className="flex items-start gap-3 rounded-xl bg-background/60 border border-border/60 p-3.5 text-xs text-muted-foreground">
                        <ShieldCheck className="size-4.5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-foreground">Bank-Grade 256-Bit SSL Encryption</strong>
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              PCI-DSS Level 1 Compliant
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed">
                            Card data is securely tokenized with Flutterwave. WCBN never saves, logs, or stores your card number or security code on its servers or local storage.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {method === "bank_transfer" && (
                    <div className="rounded-2xl border border-border bg-muted/20 p-4 text-xs text-muted-foreground">
                      <div className="flex items-start gap-3">
                        <Landmark className="size-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-foreground text-sm">Official Bank Transfer Invoice</p>
                          <p className="mt-1 leading-relaxed">
                            Upon clicking <strong>Submit</strong>, an official WCBN invoice with payment details will be provided so you can make your payment.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Part 4: Amount Due Today Summary */}
                  <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-foreground">Amount Due Today</span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Tier: <strong className="text-foreground">{selectedCategory?.name}</strong> · Plan: <strong className="text-foreground">{CYCLES.find((c) => c.value === cycle)?.label ?? "Annual"}</strong>
                      </p>
                    </div>
                    <span className="border-t border-border pt-3 text-2xl font-black text-primary sm:shrink-0 sm:border-0 sm:pt-0">
                      {fee != null ? money(instalment(fee, cycle, feeCurrency), feeCurrency) : "—"}
                    </span>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Navigation & Action Buttons (Single Row on Mobile) */}
            <div className="mt-8 flex items-center justify-between gap-2 border-t border-border pt-5">
              <div>
                {step > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)} className="px-3">
                    Back
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {step === 2 ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => setStep(1)} className="px-3">
                    <Pencil className="size-4 mr-1" />
                    Edit Details
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={save.isPending || submitted}
                    onClick={() => save.mutate(false)}
                    className="px-3"
                  >
                    <Save className="size-4 sm:mr-1" />
                    <span className="hidden sm:inline">Save Progress</span>
                    <span className="sm:hidden">Save</span>
                  </Button>
                )}

                {step < steps.length - 1 ? (
                  <Button
                    size="sm"
                    disabled={save.isPending}
                    onClick={async () => {
                      if (step === 0) {
                        if (!categoryId) {
                          toast.error("Please select a membership category to proceed.");
                          return;
                        }
                      } else if (step === 1) {
                        if (missingFormFields.length > 0) {
                          toast.error(`Please fill in the required fields: ${missingFormFields.map((f) => f.replace(/_/g, " ")).join(", ")}`);
                          return;
                        }
                      } else if (step === 2) {
                        if (missingFormFields.length > 0) {
                          toast.error(`Please complete all required fields: ${missingFormFields.map((f) => f.replace(/_/g, " ")).join(", ")}`);
                          setStep(1);
                          return;
                        }
                        if (!agreeCovenant) {
                          toast.error("Please tick the WCBN Covenant Agreement box to proceed to payment.");
                          return;
                        }
                      }
                      // Every Next saves what has been entered so far, so nothing is lost between steps.
                      if (!submitted) {
                        try {
                          await save.mutateAsync(false);
                        } catch {
                          return;
                        }
                      }
                      setStep(step + 1);
                    }}
                    className="px-4"
                  >
                    <span>Next</span>
                    <ChevronRight className="size-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={save.isPending || submitted}
                    onClick={() => {
                      if (missingFormFields.length > 0) {
                        toast.error(`Please complete all required fields: ${missingFormFields.map((f) => f.replace(/_/g, " ")).join(", ")}`);
                        setStep(1);
                        return;
                      }
                      if (!categoryId) {
                        toast.error("Please select a membership category in Step 1.");
                        setStep(0);
                        return;
                      }
                      if (!agreeCovenant) {
                        toast.error("Please tick the WCBN Covenant Agreement box in Step 3.");
                        setStep(2);
                        return;
                      }
                      if (isMentor) {
                        save.mutate(true);
                        return;
                      }
                      if (!cycle) {
                        toast.error("Please select a payment plan.");
                        return;
                      }
                      if (!method) {
                        toast.error("Please select a payment method.");
                        return;
                      }
                      if (method === "mobile_money") {
                        const digits = momoPhone.replace(/\D/g, "");
                        if (digits.length < 8) {
                          toast.error("Please enter a valid mobile money number.");
                          return;
                        }
                      }
                      if (method === "card") {
                        const cleanNum = cardNumber.replace(/\D/g, "");
                        if (cleanNum.length < 15) {
                          toast.error("Please enter a valid card number (15–19 digits).");
                          return;
                        }
                        const [m, y] = cardExpiry.split("/");
                        const monthNum = parseInt(m || "0", 10);
                        if (!m || !y || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
                          toast.error("Please enter a valid card expiry month (01–12) and year (MM/YY).");
                          return;
                        }
                        if (cardCvv.trim().length < 3) {
                          toast.error("Please enter the card security code (CVC).");
                          return;
                        }
                      }
                      save.mutate(true);
                    }}
                    className={`px-5 font-semibold ${
                      !agreeCovenant || missingFormFields.length > 0 || !categoryId || (!isMentor && !method) ? "opacity-80" : ""
                    }`}
                  >
                    {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                    Submit
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUBMITTED / UNDER REVIEW VIEW */}
        {submitted && application && (
          <>
            <Accordion type="single" collapsible defaultValue="tracker" className="rounded-3xl border border-border bg-card px-6 shadow-card">
              <AccordionItem value="tracker" className="border-0">
                <AccordionTrigger className="py-6 hover:no-underline">
                  <span>
                    <span className="block text-left text-sm font-semibold uppercase tracking-wide text-muted-foreground">Review tracker</span>
                    <span className="mt-1 block text-left text-xs font-normal text-muted-foreground">Current stage: {trackStages[Math.max(stageIndex, 0)]?.label ?? "Applied"}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-6">
                  <ol className="space-y-2 text-sm">
                    {trackStages.map((s, i) => {
                      const record = data?.stages.find((r) => r.stage_code === s.code);
                      const done = stageIndex > i || record?.status === "completed";
                      const current = stageIndex === i;
                      return (
                        <li key={s.code} className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                              current ? "gradient-brand text-white" : done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {i + 1}
                          </span>
                          <span>
                            <span className={current ? "font-semibold" : done ? "" : "text-muted-foreground"}>{s.label}</span>
                            {record?.notes && <span className="block text-xs text-muted-foreground">{record.notes}</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                  {application.decision_reason && <p className="mt-4 rounded-xl bg-muted p-3 text-xs">Decision note: {application.decision_reason}</p>}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <Accordion type="single" collapsible className="rounded-3xl border border-border bg-card px-6 shadow-card">
              <AccordionItem value="summary" className="border-0">
                <AccordionTrigger className="py-6 hover:no-underline">
                  <span>
                    <span className="block text-left text-sm font-semibold uppercase tracking-wide text-muted-foreground">Application summary</span>
                    <span className="mt-1 block text-left text-xs font-normal text-muted-foreground">View the submitted onboarding details</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-6">
                  <div className="text-sm">
                    <Row label="Applicant" value={identity?.fullName ?? "—"} />
                    <Row label="Track" value={trackLabel} />
                    <Row label="Membership Category" value={selectedCategory?.name ?? "—"} />
                    {isMentor && <Row label="Membership Fee" value="Exempt / Complimentary" />}
                    <Row label="WCA member ID" value={identity?.member?.member_id ?? "—"} />
                    <Row label="Region" value={identity?.regionName ?? "—"} />
                    <Row label="DCG" value={identity?.dcgName ?? "—"} />

                    {!isInvestorMentor ? (
                      <>
                        <Row label="Business Name" value={answers.business_name || "—"} />
                        <Row label="Sector" value={answers.sector || "—"} />
                        <Row label="Country" value={answers.country || "—"} />
                        <Row label="City" value={answers.city || "—"} />
                        <Row label="Business Stage" value={answers.business_stage || "—"} />
                        <Row label="Business Summary" value={answers.business_summary || "—"} />
                        <Row label="Impact Commitment" value={answers.impact_statement || "—"} />
                      </>
                    ) : (
                      <>
                        {answers.linkedin_url && <Row label="LinkedIn" value={answers.linkedin_url} />}
                        {!isMentor && <Row label="Annual Investment Capacity" value={answers.ticket_size || "—"} />}
                        {isMentor && answers.mentorship_availability && <Row label="Mentorship Availability" value={answers.mentorship_availability} />}
                        {isMentor && answers.advisory_areas.length > 0 && <Row label="Mentorship Domains" value={answers.advisory_areas.join(", ")} />}
                        {answers.preferred_sectors && <Row label="Preferred Sectors" value={answers.preferred_sectors} />}
                        {isMentor && answers.experience_summary && <Row label="Executive Experience" value={answers.experience_summary} />}
                        <Row label="Kingdom Vision" value={answers.kingdom_vision || "—"} />
                      </>
                    )}
                    <Row label="SDGs" value={answers.sdgs.length ? answers.sdgs.join(", ") : "—"} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </>
        )}
      </div>
    </MemberPage>
    </>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={`space-y-1.5 ${className}`}><Label className="text-xs font-semibold">{label}</Label>{children}</div>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-2">
      <span className="shrink-0 max-w-[40%] text-muted-foreground text-xs">{label}</span>
      <span className="min-w-0 font-medium text-xs text-right whitespace-pre-wrap break-words">{value}</span>
    </div>
  );
}

/** Dropdown with checkboxes for fields where several options can be chosen. */
function MultiSelectDropdown({
  options,
  selected,
  onToggle,
  placeholder,
}: {
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  placeholder: string;
}) {
  const chosen = options.filter((o) => selected.includes(o.value));
  return (
    <div className="space-y-1">
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-left text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className={chosen.length ? "text-foreground" : "text-muted-foreground"}>
              {chosen.length ? chosen.map((o) => o.label).join(", ") : placeholder}
            </span>
            <ChevronDown className="size-4 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-72 w-[var(--radix-popover-trigger-width)] overflow-y-auto p-1">
          {options.map((o) => (
            <label
              key={o.value}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
            >
              <Checkbox checked={selected.includes(o.value)} onCheckedChange={() => onToggle(o.value)} />
              {o.label}
            </label>
          ))}
        </PopoverContent>
      </Popover>
      <p className="text-xs text-muted-foreground">
        You can select more than one option{chosen.length ? ` · ${chosen.length} selected` : ""}
      </p>
    </div>
  );
}

type DetailOption = {
  value: string;
  title: string;
  description: string;
  note?: string;
  metaLabel?: string;
  meta?: string;
  icon?: React.ComponentType<{ className?: string }>;
};

function DetailOptionBody({ o, active }: { o: DetailOption; active: boolean }) {
  const Icon = o.icon;
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="flex min-w-0 flex-1 items-center gap-3">
      {Icon && (
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${
            active ? "gradient-brand text-white" : "bg-muted text-muted-foreground"
          }`}
        >
          <Icon className="size-4" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">{o.title}</span>
        {o.description && <span className="block text-xs text-muted-foreground">{o.description}</span>}
        {o.note && <span className="mt-0.5 block text-[11px] text-muted-foreground">{o.note}</span>}
      </span>
      </span>
      {o.meta && (
        <span className="flex items-baseline justify-between gap-3 border-t border-border pt-2 sm:block sm:shrink-0 sm:border-0 sm:pt-0 sm:text-right">
          {o.metaLabel && <span className="text-[11px] text-muted-foreground sm:block">{o.metaLabel}</span>}
          <span className="text-base font-extrabold text-foreground sm:block sm:text-sm">{o.meta}</span>
        </span>
      )}
    </span>
  );
}

/** Single-choice dropdown whose trigger and options show the full detail of each choice. */
function DetailDropdown({
  options,
  value,
  onChange,
  placeholder,
}: {
  options: DetailOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`flex w-full items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs sm:items-center outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
            current ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/40"
          }`}
        >
          {current ? (
            <DetailOptionBody o={current} active />
          ) : (
            <span className="flex-1 text-sm text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] space-y-1 rounded-2xl p-1.5"
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              type="button"
              key={o.value}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition sm:items-center ${
                active ? "bg-primary/10" : "hover:bg-muted/60"
              }`}
            >
              <DetailOptionBody o={o} active={active} />
              <CheckCircle2 className={`size-4 shrink-0 ${active ? "text-primary" : "invisible"}`} />
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
