import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSalesOpen, setSalesOpen } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const salesOpen = await getSalesOpen();
  return NextResponse.json({ salesOpen });
}

export async function PATCH(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { salesOpen } = await req.json();
  const updated = await setSalesOpen(Boolean(salesOpen));
  return NextResponse.json({ salesOpen: updated });
}
