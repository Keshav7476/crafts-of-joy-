import { MessName } from "./types";

export const ALLOWED_DOMAIN = "@goa.bits-pilani.ac.in";

export const MESSES: MessName[] = ["A Mess", "C Mess", "D Mess"];

export const HOSTELS: string[] = [
  // AH1 - AH10
  ...Array.from({ length: 10 }, (_, i) => `AH${i + 1}`),
  // CH1 - CH7
  ...Array.from({ length: 7 }, (_, i) => `CH${i + 1}`),
  // DH1 - DH6
  ...Array.from({ length: 6 }, (_, i) => `DH${i + 1}`),
];

/**
 * Automatically maps a recipient's hostel to the nearest mess delivery stall:
 * - AH* -> A Mess
 * - CH* -> C Mess
 * - DH* -> D Mess
 */
export function getMessFromHostel(
  hostel: string,
  fallback: MessName = "D Mess"
): MessName {
  const normalized = (hostel || "").trim().toUpperCase();
  if (normalized.startsWith("AH")) return "A Mess";
  if (normalized.startsWith("CH")) return "C Mess";
  if (normalized.startsWith("DH")) return "D Mess";
  return fallback;
}

export const OTP_EXPIRY_MINUTES = 10;

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export const DEFAULT_EMAIL_TEMPLATE = {
  subject: "You have received a Craft of Joy!",
  body: "You have received a Craft of Joy from someone! Collect it tomorrow from [Stall name].\n\nOrder Reference: [Order code]\nItems: [Items]\n\nThis gift was sent anonymously with warmth through Crafts of Joy.",
};

export const EVENT_SCHEDULE = [
  { days: "Days 1, 3, 5, 7", label: "Sales Days", detail: "Place orders physically at A Mess, C Mess, or D Mess stalls. Self-gifts collected immediately." },
  { days: "Days 2, 4, 6, 8", label: "Distribution Days", detail: "Anonymous gifts are ready for recipients to collect from the stall mentioned in their email." },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
