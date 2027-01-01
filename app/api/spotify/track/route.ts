import { NextRequest, NextResponse } from "next/server";
import { resolveSpotifyTrackLink } from "@/lib/spotify";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = String(body?.url || "");
    const res = await resolveSpotifyTrackLink(url);
    if (!res.ok || !res.track) {
      return NextResponse.json(
        { error: res.error || "Invalid Spotify track link." },
        { status: 400 }
      );
    }
    return NextResponse.json({ track: res.track });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
