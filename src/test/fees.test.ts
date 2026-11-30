import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { feeCoverPeriod, getApplicationTrack, getCategoryArchetype, getCategoryTrack, isMentorCategory } from "@/lib/fees";

describe("membership tracks", () => {
  it("treats a mentor category as its own fee-free track", () => {
    const mentor = { applicant_type: "mentor", code: "mentor" };
    expect(isMentorCategory(mentor)).toBe(true);
    expect(getCategoryTrack(mentor)).toBe("mentor");
    // Mentors still sit in the broad investor/mentor group used by the leadership reports.
    expect(getCategoryArchetype(mentor)).toBe("investor_mentor");
  });

  it("keeps the paid investor category out of the mentor track", () => {
    const investor = { applicant_type: "professional", code: "investor" };
    expect(isMentorCategory(investor)).toBe(false);
    expect(getCategoryTrack(investor)).toBe("investor");
  });

  it("keeps business categories on the entrepreneur track", () => {
    expect(getCategoryTrack({ applicant_type: "business", code: "business" })).toBe("entrepreneur");
  });

  it("reads the track of a saved application when its category is unknown", () => {
    expect(getApplicationTrack({ applicant_type: "professional", applicant_data: { track: "mentor" } })).toBe("mentor");
    expect(getApplicationTrack({ applicant_type: "professional", applicant_data: {} })).toBe("investor");
    expect(getApplicationTrack({ applicant_type: "business", applicant_data: {} })).toBe("entrepreneur");
  });
});

describe("fee cover period", () => {
  it("covers the financial year in which the fee is paid", () => {
    expect(feeCoverPeriod(new Date(2026, 5, 14))).toEqual({ start: "2026-01-01", end: "2026-12-31" });
    expect(feeCoverPeriod(new Date(2026, 9, 31))).toEqual({ start: "2026-01-01", end: "2026-12-31" });
  });

  it("covers to the end of the following year when paid from November", () => {
    expect(feeCoverPeriod(new Date(2026, 10, 30))).toEqual({ start: "2026-11-30", end: "2027-12-31" });
    expect(feeCoverPeriod(new Date(2026, 11, 20))).toEqual({ start: "2026-12-20", end: "2027-12-31" });
  });
});
