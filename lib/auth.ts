import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "coj_admin_session";

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "coj-demo-session-secret-change-in-production"
  );
}

export function getAdminCredentials(): { username: string; password: string } {
  return {
    username: process.env.ADMIN_USERNAME || "admin",
    password: process.env.ADMIN_PASSWORD || "coj2026admin",
  };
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
    return { valid: true, username: payload.username || "admin" };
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
    username: result.username || "admin",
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
