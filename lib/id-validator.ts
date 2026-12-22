import { ALLOWED_DOMAIN } from "./constants";

export const ALLOWED_EXTRA_BUYER_EMAILS = new Set([
  "bitsgoa.president@nirmaan.org",
  "bitsgoa.vicepresident@nirmaan.org",
]);

export interface IdValidationResult {
  valid: boolean;
  normalizedId: string;
  email: string;
  prefix: "f" | "p" | "h" | null;
  year: string | null;
  lastFour: string | null;
  error?: string;
}

/**
 * Validates BITS Pilani Goa student IDs and derives the institutional email.
 *
 * Rules from the Crafts of Joy specification:
 * - Format: [prefix] + [year] + [last 4 digits before final G] + @goa.bits-pilani.ac.in
 * - Prefix:
 *     - H (e.g. 2025H1030131G)    -> 'h'
 *     - P / PHXP (e.g. 2025PHXP0440G) -> 'p'
 *     - Everything else (e.g. 2025B7PS1103G) -> 'f'
 * - Year: first 4 digits
 * - Last 4 digits before the final 'G'
 * - Domain is ALWAYS @goa.bits-pilani.ac.in
 */
export function deriveEmailFromId(rawId: string): IdValidationResult {
  const normalizedId = rawId.trim().toUpperCase();

  // Pattern: 4-digit year, 2-6 uppercase letters/digits program code, 4 digits, trailing G
  const match = normalizedId.match(/^(\d{4})([A-Z0-9]{2,6})(\d{4})G$/);
  if (!match) {
    return {
      valid: false,
      normalizedId,
      email: "",
      prefix: null,
      year: null,
      lastFour: null,
      error: "Invalid ID.",
    };
  }

  const [, year, middle, lastFour] = match;

  let prefix: "f" | "p" | "h" = "f";
  if (middle.startsWith("PHXP") || middle.startsWith("P")) {
    prefix = "p";
  } else if (middle.startsWith("H")) {
    prefix = "h";
  }

  const email = `${prefix}${year}${lastFour}${ALLOWED_DOMAIN}`;

  return {
    valid: true,
    normalizedId,
    email,
    prefix,
    year,
    lastFour,
  };
}

/**
 * Validates that a buyer's Student ID matches both the ID pattern
 * and the buyer's logged-in @goa.bits-pilani.ac.in email address.
 */
export function validateBuyerIdMatchesEmail(
  rawId: string,
  loggedInEmail: string
): IdValidationResult {
  const result = deriveEmailFromId(rawId);
  if (!result.valid) {
    return result;
  }

  const cleanEmail = loggedInEmail.trim().toLowerCase();
  if (ALLOWED_EXTRA_BUYER_EMAILS.has(cleanEmail)) {
    return result;
  }

  if (!cleanEmail.endsWith(ALLOWED_DOMAIN)) {
    return {
      ...result,
      valid: false,
      error: "Invalid ID.",
    };
  }

  if (result.email.toLowerCase() !== cleanEmail) {
    return {
      ...result,
      valid: false,
      error: "Invalid ID.",
    };
  }

  return result;
}

export function isValidBitsEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return clean.endsWith(ALLOWED_DOMAIN) || ALLOWED_EXTRA_BUYER_EMAILS.has(clean);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}
