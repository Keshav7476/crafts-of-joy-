import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAuthorizedAdminName,
  isAdminAuthenticated,
} from "@/lib/auth";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  return NextResponse.json(session);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let email = "";

    if (isSupabaseConfigured) {
      const accessToken = String(body.accessToken || "").trim();
      if (!accessToken) {
        return NextResponse.json(
          { error: "Please sign in with Google." },
          { status: 401 }
        );
      }

      const sb = getSupabaseAdminClient()!;
      const { data, error } = await sb.auth.getUser(accessToken);
      if (error || !data.user?.email) {
        return NextResponse.json(
          { error: "Could not verify Google session. Please try again." },
          { status: 401 }
        );
      }
      email = data.user.email.trim().toLowerCase();
    } else {
      // Demo mode fallback when Supabase is not configured
      email = String(body.demoEmail || "").trim().toLowerCase();
      if (!email) {
        return NextResponse.json(
          { error: "Please enter an authorized admin email." },
          { status: 400 }
        );
      }
    }

    const adminName = getAuthorizedAdminName(email);
    if (!adminName) {
      return NextResponse.json(
        {
          error: `Access denied: ${email} is not in the authorized admin list.`,
        },
        { status: 403 }
      );
    }

    const displayIdentity = `${adminName} (${email})`;
    const token = createAdminToken(displayIdentity);
    const res = NextResponse.json({ ok: true, username: displayIdentity });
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
