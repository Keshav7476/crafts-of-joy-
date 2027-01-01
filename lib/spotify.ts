import { SpotifyTrackSummary } from "./types";

const spotifyClientId = (process.env.SPOTIFY_CLIENT_ID || "").trim();
const spotifyClientSecret = (process.env.SPOTIFY_CLIENT_SECRET || "").trim();

export const isSpotifyApiConfigured = Boolean(
  spotifyClientId && spotifyClientSecret
);

let cachedToken: { accessToken: string; expiresAt: number } | null = null;
const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SEARCH_CACHE_MAX = 150;
const searchCache = new Map<
  string,
  { tracks: SpotifyTrackSummary[]; expiresAt: number }
>();

function getCachedSearch(key: string): SpotifyTrackSummary[] | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return entry.tracks;
}

function setCachedSearch(key: string, tracks: SpotifyTrackSummary[]) {
  if (searchCache.size >= SEARCH_CACHE_MAX) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }
  searchCache.set(key, { tracks, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
}

async function getSpotifyAccessToken(): Promise<string | null> {
  if (!isSpotifyApiConfigured) return null;

  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.accessToken;
  }

  const basic = Buffer.from(
    `${spotifyClientId}:${spotifyClientSecret}`
  ).toString("base64");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    console.error("[Spotify Token Error] status:", res.status);
    return null;
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) return null;

  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return cachedToken.accessToken;
}

export function extractSpotifyTrackId(input: string): string | null {
  const trimmed = (input || "").trim();
  if (!trimmed) return null;

  // Match spotify:track:<id>
  const uriMatch = trimmed.match(/^spotify:track:([A-Za-z0-9]{22})$/);
  if (uriMatch) return uriMatch[1];

  // Match https://open.spotify.com/track/<id> or /intl-xx/track/<id>
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === "open.spotify.com") {
      const urlMatch = parsed.pathname.match(
        /^\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})(?:\/)?$/i
      );
      if (urlMatch) return urlMatch[1];
    }
  } catch {
    // not a URL
  }

  return null;
}

interface RawSpotifyTrack {
  id: string;
  name: string;
  artists?: { name: string }[];
  album?: {
    name?: string;
    images?: { url: string; width?: number }[];
  };
  external_urls?: { spotify?: string };
}

function mapSpotifyTrack(raw: RawSpotifyTrack): SpotifyTrackSummary {
  const artists =
    (raw.artists || []).map((a) => a.name).filter(Boolean).join(", ") ||
    "Spotify Artist";
  const images = raw.album?.images || [];
  const albumArt =
    images.find((img) => (img.width || 0) <= 300)?.url ||
    images[images.length - 1]?.url ||
    images[0]?.url ||
    null;

  return {
    id: raw.id,
    title: raw.name,
    artist: artists,
    album: raw.album?.name,
    albumArt,
    url:
      raw.external_urls?.spotify ||
      `https://open.spotify.com/track/${raw.id}`,
  };
}

export async function searchSpotifyTracks(query: string): Promise<{
  configured: boolean;
  tracks: SpotifyTrackSummary[];
  error?: string;
}> {
  const q = query.trim();
  if (!q) {
    return { configured: isSpotifyApiConfigured, tracks: [] };
  }

  if (!isSpotifyApiConfigured) {
    return {
      configured: false,
      tracks: [],
      error:
        "Spotify search API keys are not configured. You can paste a Spotify song link below.",
    };
  }

  const cacheKey = q.toLowerCase();
  const cached = getCachedSearch(cacheKey);
  if (cached) {
    return { configured: true, tracks: cached };
  }

  const token = await getSpotifyAccessToken();
  if (!token) {
    return {
      configured: true,
      tracks: [],
      error:
        "Could not connect to Spotify search right now. You can paste a Spotify song link instead.",
    };
  }

  // Keep limit <= 8 to stay safely inside Spotify 2026 Development Mode search cap
  const params = new URLSearchParams({
    q,
    type: "track",
    limit: "8",
    market: "IN",
  });

  const res = await fetch(
    `https://api.spotify.com/v1/search?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    }
  );

  if (!res.ok) {
    console.error("[Spotify Search Error] status:", res.status);
    return {
      configured: true,
      tracks: [],
      error:
        "Spotify search is temporarily unavailable. Please paste a Spotify song link instead.",
    };
  }

  const data = (await res.json()) as {
    tracks?: { items?: RawSpotifyTrack[] };
  };
  const tracks = (data.tracks?.items || [])
    .filter((t) => Boolean(t?.id && t?.name))
    .map(mapSpotifyTrack);

  if (tracks.length > 0) {
    setCachedSearch(cacheKey, tracks);
  }

  return { configured: true, tracks };
}

export async function resolveSpotifyTrackLink(input: string): Promise<{
  ok: boolean;
  track?: SpotifyTrackSummary;
  error?: string;
}> {
  const trackId = extractSpotifyTrackId(input);
  if (!trackId) {
    return {
      ok: false,
      error:
        "Please paste a valid Spotify song link (e.g. https://open.spotify.com/track/...).",
    };
  }

  const canonicalUrl = `https://open.spotify.com/track/${trackId}`;

  // 1. Try Spotify Web API if configured (gives crisp title + artist + album art)
  if (isSpotifyApiConfigured) {
    try {
      const token = await getSpotifyAccessToken();
      if (token) {
        const apiRes = await fetch(
          `https://api.spotify.com/v1/tracks/${trackId}?market=IN`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
            signal: AbortSignal.timeout(6000),
          }
        );
        if (apiRes.ok) {
          const raw = (await apiRes.json()) as RawSpotifyTrack;
          if (raw?.id && raw?.name) {
            return { ok: true, track: mapSpotifyTrack(raw) };
          }
        }
      }
    } catch {
      // fall through cleanly to oEmbed
    }
  }

  // 2. Always-free Spotify oEmbed fallback (no API key or Premium needed)
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      canonicalUrl
    )}`;
    const oembedRes = await fetch(oembedUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (oembedRes.ok) {
      const info = (await oembedRes.json()) as {
        title?: string;
        thumbnail_url?: string;
      };
      return {
        ok: true,
        track: {
          id: trackId,
          title: info.title || "Spotify Track",
          artist: "Spotify",
          albumArt: info.thumbnail_url || null,
          url: canonicalUrl,
        },
      };
    }
  } catch {
    // fall through
  }

  return {
    ok: true,
    track: {
      id: trackId,
      title: "Dedicated Spotify Track",
      artist: "Spotify",
      albumArt: null,
      url: canonicalUrl,
    },
  };
}
