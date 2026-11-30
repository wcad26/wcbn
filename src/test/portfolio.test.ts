import { describe, expect, it } from "vitest";
import { totalsByCurrency } from "@/lib/portfolio";
import { memberTrack } from "@/lib/wcbn";

describe("portfolio totals", () => {
  it("adds amounts per currency and never mixes currencies", () => {
    expect(
      totalsByCurrency([
        { amount: 1000, currency_code: "XAF" },
        { amount: 500, currency_code: "usd" },
        { amount: 250, currency_code: "XAF" },
      ]),
    ).toEqual([
      { currency: "USD", total: 500 },
      { currency: "XAF", total: 1250 },
    ]);
  });
});

describe("member track", () => {
  it("follows the membership category", () => {
    expect(memberTrack({ applicant_type: "professional" }, "business")).toBe("investor");
    expect(memberTrack({ applicant_type: "business" }, "professional")).toBe("entrepreneur");
    expect(memberTrack({ applicant_type: "mentor" }, "professional")).toBe("mentor");
  });
  it("falls back to the stored member type without a category", () => {
    expect(memberTrack(null, "professional")).toBe("investor");
    expect(memberTrack(null, "business")).toBe("entrepreneur");
  });
});
