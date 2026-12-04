import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { canUploadProof, proofState, resolveMemberTrack, validateProofFile } from "@/lib/fees";

const unpaid = { status: "scheduled", amount: 6250, paid_amount: 0 };

describe("payment confirmation per instalment", () => {
  it("lets a member upload against any unpaid instalment, issued or scheduled", () => {
    expect(canUploadProof(proofState(unpaid, []))).toBe(true);
    expect(canUploadProof(proofState({ ...unpaid, status: "issued" }, null))).toBe(true);
  });

  it("holds the instalment under review once a confirmation is sent", () => {
    const state = proofState(unpaid, [{ status: "pending", created_at: "2026-12-04T10:00:00Z" }]);
    expect(state).toBe("under_review");
    expect(canUploadProof(state)).toBe(false);
  });

  it("lets the member upload again after finance declines", () => {
    const state = proofState(unpaid, [{ status: "failed", created_at: "2026-12-04T10:00:00Z" }]);
    expect(state).toBe("declined");
    expect(canUploadProof(state)).toBe(true);
  });

  it("closes a paid instalment", () => {
    const state = proofState({ status: "paid", amount: 6250, paid_amount: 6250 }, [{ status: "confirmed" }]);
    expect(state).toBe("paid");
    expect(canUploadProof(state)).toBe(false);
  });

  it("accepts images and PDFs up to 10 MB only", () => {
    expect(validateProofFile({ name: "slip.png", type: "image/png", size: 2000 })).toBeNull();
    expect(validateProofFile({ name: "slip.pdf", type: "application/pdf", size: 2000 })).toBeNull();
    expect(validateProofFile({ name: "slip.exe", type: "application/x-msdownload", size: 2000 })).not.toBeNull();
    expect(validateProofFile({ name: "slip.png", type: "image/png", size: 11 * 1024 * 1024 })).not.toBeNull();
  });
});

describe("member track for leadership pages", () => {
  const categories = [
    { id: "b", name: "Business", code: "business", applicant_type: "business" },
    { id: "i", name: "Investor", code: "investor", applicant_type: "professional" },
    { id: "m", name: "Executive Mentor", code: "mentor", applicant_type: "mentor" },
  ];

  it("separates investors, mentors and entrepreneurs by category", () => {
    expect(resolveMemberTrack({ category_id: "b" }, categories)).toBe("entrepreneur");
    expect(resolveMemberTrack({ category_id: "i" }, categories)).toBe("investor");
    expect(resolveMemberTrack({ category_id: "m" }, categories)).toBe("mentor");
  });

  it("falls back to the application when no category is assigned", () => {
    expect(resolveMemberTrack({}, categories, { applicant_type: "professional", applicant_data: { track: "mentor" } })).toBe("mentor");
    expect(resolveMemberTrack({}, categories, { applicant_type: "professional", applicant_data: {} })).toBe("investor");
  });
});
