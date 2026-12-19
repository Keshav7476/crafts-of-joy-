import { NextResponse } from "next/server";
import { expirePendingOtps, getCatalog } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await expirePendingOtps();
  const data = await getCatalog();
  return NextResponse.json(data);
}
