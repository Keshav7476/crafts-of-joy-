import { NextRequest, NextResponse } from "next/server";
import { expirePendingOtps } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const expiredCount = await expirePendingOtps();
  return NextResponse.json({ ok: true, expiredCount });
}
