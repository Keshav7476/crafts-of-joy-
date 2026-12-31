import { NextRequest, NextResponse } from "next/server";
import { ALLOWED_DOMAIN } from "@/lib/constants";
import { getApprovedSojForRecipient } from "@/lib/store";
import {
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let verifiedEmail = "";

  if (isSupabaseConfigured) {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Please sign in with Google to view your Scan of Joy." },
        { status: 401 }
      );
    }

    const sb = getSupabaseAdminClient();
    if (!sb) {
      return NextResponse.json(
        { error: "Authentication service unavailable." },
        { status: 500 }
      );
    }

    const { data, error } = await sb.auth.getUser(token);
    if (error || !data.user?.email) {
      return NextResponse.json(
        { error: "Invalid or expired Google session. Please sign in again." },
        { status: 401 }
      );
    }

    verifiedEmail = data.user.email.trim().toLowerCase();
    if (!isValidBitsEmail(verifiedEmail)) {
      return NextResponse.json(
        { error: `Only ${ALLOWED_DOMAIN} accounts can access Scan of Joy.` },
        { status: 403 }
      );
    }
  } else {
    // Demo Mode fallback when Supabase is not configured
    const demoEmail = (req.headers.get("x-demo-email") || "")
      .trim()
      .toLowerCase();
    if (!demoEmail || !isValidBitsEmail(demoEmail)) {
      return NextResponse.json(
        { error: `Only ${ALLOWED_DOMAIN} accounts can access Scan of Joy.` },
        { status: 401 }
      );
    }
    verifiedEmail = demoEmail;
  }

  const items = await getApprovedSojForRecipient(verifiedEmail);
  return NextResponse.json({
    email: verifiedEmail,
    sojItems: items,
  });
}
