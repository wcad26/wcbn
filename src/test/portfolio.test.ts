import { describe, expect, it } from "vitest";
import { confirmedAmount, fundAcceptsSubscriptions, totalsByCurrency } from "@/lib/portfolio";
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

describe("fund subscriptions", () => {
  it("counts only confirmed subscriptions as invested", () => {
    expect(
      confirmedAmount([
        { amount: 1000, status: "confirmed" },
        { amount: 700, status: "pending" },
        { amount: 300, status: "declined" },
        { amount: 200, status: "cancelled" },
      ]),
    ).toBe(1000);
  });
  it("accepts subscriptions only while the fund is open and not past its closing date", () => {
    expect(fundAcceptsSubscriptions({ status: "open", closes_on: null }, "2026-12-01")).toBe(true);
    expect(fundAcceptsSubscriptions({ status: "open", closes_on: "2026-12-01" }, "2026-12-01")).toBe(true);
    expect(fundAcceptsSubscriptions({ status: "open", closes_on: "2026-11-30" }, "2026-12-01")).toBe(false);
    expect(fundAcceptsSubscriptions({ status: "closed", closes_on: null }, "2026-12-01")).toBe(false);
    expect(fundAcceptsSubscriptions({ status: "draft", closes_on: null }, "2026-12-01")).toBe(false);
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
