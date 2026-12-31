import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  createSojSignedUrl,
  getAllSojOrders,
  reviewOrderSoj,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawOrders = await getAllSojOrders();
  const sojOrders = await Promise.all(
    rawOrders.map(async (order) => {
      const [soj_photo_url, soj_audio_url] = await Promise.all([
        createSojSignedUrl(order.soj_photo_path),
        createSojSignedUrl(order.soj_audio_path),
      ]);
      return {
        ...order,
        soj_photo_url,
        soj_audio_url,
      };
    })
  );
  return NextResponse.json({ sojOrders });
}

export async function PATCH(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const orderId = String(body?.orderId || "").trim();
    const decision = body?.decision;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId." }, { status: 400 });
    }
    if (decision !== "approved" && decision !== "disapproved") {
      return NextResponse.json(
        { error: "Invalid decision. Expected approved or disapproved." },
        { status: 400 }
      );
    }

    const res = await reviewOrderSoj({
      orderId,
      decision,
      reviewedBy: session.username,
    });
    if (!res.ok || !res.order) {
      return NextResponse.json(
        { error: res.error || "Could not update Scan of Joy status." },
        { status: 400 }
      );
    }

    return NextResponse.json({ order: res.order });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
