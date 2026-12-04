import { describe, expect, it } from "vitest";
import { normalizePhone, parseLoginIdentifier } from "@/lib/login-identifier";

describe("email or phone login identifier", () => {
  it("accepts and trims an email address", () => {
    expect(parseLoginIdentifier("  member@example.com ")).toEqual({
      kind: "email",
      value: "member@example.com",
    });
  });

  it("normalizes an international phone number with spaces and punctuation", () => {
    expect(parseLoginIdentifier("+237 690-123-456")).toEqual({
      kind: "phone",
      value: "237690123456",
    });
  });

  it("accepts a local phone number", () => {
    expect(parseLoginIdentifier("0690123456")).toEqual({
      kind: "phone",
      value: "0690123456",
    });
  });

  it("treats a 00 prefix like an international + prefix", () => {
    expect(normalizePhone("00237 690 123 456")).toBe("237690123456");
  });

  it("rejects phone identifiers containing letters", () => {
    expect(parseLoginIdentifier("+237-ABC-123")).toBeNull();
  });

  it("rejects a phone identifier shorter than seven digits", () => {
    expect(parseLoginIdentifier("123456")).toBeNull();
  });

  it("rejects a malformed email address", () => {
    expect(parseLoginIdentifier("member@")).toBeNull();
  });
});
