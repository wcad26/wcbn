export type LoginIdentifier =
  | { kind: "email"; value: string }
  | { kind: "phone"; value: string };

/** Mirrors the phone normalization in wcbn_login_email_for_phone. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("00") ? digits.slice(2) : digits;
}

export function parseLoginIdentifier(value: string): LoginIdentifier | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 255) return null;

  if (trimmed.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      ? { kind: "email", value: trimmed }
      : null;
  }

  if (!/^[+()\d\s.-]+$/.test(trimmed)) return null;
  const phone = normalizePhone(trimmed);
  return phone.length >= 7 && phone.length <= 15
    ? { kind: "phone", value: phone }
    : null;
}
