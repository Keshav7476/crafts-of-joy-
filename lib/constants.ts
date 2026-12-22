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
  subject: "A little surprise for you — Crafts of Joy (JOGW)",
  body: `Greetings from Nirmaan Goa Chapter!

We have a little surprise for you!
Someone has gifted you a gift through Crafts of Joy, an event under JOGW (Joy of Giving Week).

You are requested to collect your gift today from [Stall name] between 11:00 AM and 1:00 PM.

Each gift has been made with love, care, and a lot of heart by the SHG women of Samruddhi from Lamani and Birla. Every piece carries their hard work, creativity, and the joy of giving.

And why stop at one gift? Do visit our Crafts of Joy stall and pick something special for your friends, loved ones, or someone who holds a special place in your heart. Let's spread a little more joy through the art of giving!

We hope this little gift brings a smile to your face!

Warm regards,
Team Crafts of Joy

Follow us and know more about our initiatives:
Nirmaan Goa Chapter: https://www.instagram.com/nirmaangoa/
Samruddhi – Nirmaan Goa: https://www.instagram.com/samruddhi.nirmaangoa/`,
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
