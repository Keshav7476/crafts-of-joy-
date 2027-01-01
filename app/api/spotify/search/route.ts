import { NextRequest, NextResponse } from "next/server";
import { searchSpotifyTracks } from "@/lib/spotify";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  if (q.trim().length < 2) {
    return NextResponse.json({
      configured: true,
      tracks: [],
    });
  }

  try {
    const result = await searchSpotifyTracks(q);
    const headers: HeadersInit = {};
    if (result.configured && !result.error) {
      headers["Cache-Control"] =
        "public, s-maxage=300, stale-while-revalidate=600";
    }
    return NextResponse.json(result, { headers });
  } catch (err) {
    console.error("[GET /api/spotify/search]", err);
    return NextResponse.json(
      {
        configured: true,
        tracks: [],
        error: "Unable to search Spotify right now. Try pasting a track link.",
      },
      { status: 500 }
    );
  }
}
