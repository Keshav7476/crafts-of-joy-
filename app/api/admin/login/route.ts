import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAdminCredentials,
  isAdminAuthenticated,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  return NextResponse.json(session);
}

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    const creds = getAdminCredentials();

    if (username !== creds.username || password !== creds.password) {
      return NextResponse.json(
        { error: "Invalid admin username or password." },
        { status: 401 }
      );
    }

    const token = createAdminToken(creds.username);
    const res = NextResponse.json({ ok: true, username: creds.username });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
