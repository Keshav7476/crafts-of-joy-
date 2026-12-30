import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "coj_admin_session";

/**
 * Strict email allowlist for Admin Google Login.
 * Any email not listed here is rejected on login.
 */
export const ADMIN_ALLOWLIST: Record<string, string> = {
  "f20251103@goa.bits-pilani.ac.in": "KESHAV",
  "f20251071@goa.bits-pilani.ac.in": "TUSHAR",
  "f20250666@goa.bits-pilani.ac.in": "AVISHI",
  "f20250764@goa.bits-pilani.ac.in": "SHUBHAM B",
  "f20240887@goa.bits-pilani.ac.in": "ARCHIT",
  "joyofgivingweek@gmail.com": "JOGW",
  "nirmaanjoyofgivingweek@gmail.com": "JOGW",
  "f20241059@goa.bits-pilani.ac.in": "KRITI",
  "f20241469@goa.bits-pilani.ac.in": "SOYANK",
  "f20240982@goa.bits-pilani.ac.in": "NAVYA",
  "f20241001@goa.bits-pilani.ac.in": "CHARVI",
  "f20241146@goa.bits-pilani.ac.in": "SWARALI / SUBHAM K",
  "f20240552@goa.bits-pilani.ac.in": "TEJAS",
  "f20240849@goa.bits-pilani.ac.in": "HARSHIT",
  "f20241137@goa.bits-pilani.ac.in": "LAKSHMINATH",
  "f20251555@goa.bits-pilani.ac.in": "ISHANK",
  "f20240767@goa.bits-pilani.ac.in": "ARNAV",
  "keshav.himself@gmail.com": "S KESHAV",
  "bitsgoa.president@nirmaan.org": "NIRMAAN PRESIDENT",
  "bitsgoa.vicepresident@nirmaan.org": "NIRMAAN VICE PRESIDENT",
};

export function getAuthorizedAdminName(email: string): string | null {
  const clean = email.trim().toLowerCase();
  return ADMIN_ALLOWLIST[clean] || null;
}

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "coj-demo-session-secret-change-in-production"
  );
}

export function createAdminToken(username: string): string {
  const payload = JSON.stringify({
    username,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): {
  valid: boolean;
  username?: string;
} {
  if (!token) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false };
    }
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { username?: string; exp?: number };
    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }
    const name = (payload.username || "").trim();
    // Invalidate legacy generic "admin" cookies so everyone signs in with their real name
    if (!name || name.toLowerCase() === "admin") {
      return { valid: false };
    }
    return { valid: true, username: name };
  } catch {
    return { valid: false };
  }
}

export async function isAdminAuthenticated(): Promise<{
  authenticated: boolean;
  username: string;
}> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const result = verifyAdminToken(token);
  return {
    authenticated: result.valid,
    username: result.username || "Admin",
  };
}

export function createExcelFeedToken(): string {
  const feedSecret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CRON_SECRET ||
    "coj-demo-session-secret-change-in-production";
  return crypto
    .createHmac("sha256", feedSecret)
    .update("coj-excel-live-feed-v1")
    .digest("hex")
    .slice(0, 32);
}
