import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { SOJ_MEDIA_BUCKET, storeDemoSojMedia } from "@/lib/store";
import {
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

export const dynamic = "force-dynamic";

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB (already ~150-250 KB after client compression)
const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB (already ~200-350 KB for 60s voice note)

const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ALLOWED_AUDIO_EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

const AUDIO_EXT_TO_MIME: Record<string, string> = {
  webm: "audio/webm",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

function normalizeMime(raw: string): string {
  return (raw || "").split(";")[0].trim().toLowerCase();
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const kind = String(formData.get("kind") || "").trim();
    const file = formData.get("file");

    if (kind !== "photo" && kind !== "audio") {
      return NextResponse.json(
        { error: "Invalid upload kind." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please attach a valid file." },
        { status: 400 }
      );
    }

    const baseMime = normalizeMime(file.type);
    const maxBytes = kind === "photo" ? MAX_PHOTO_BYTES : MAX_AUDIO_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error:
            kind === "photo"
              ? "Compressed photo exceeds 2 MB limit. Please pick a smaller image."
              : "Audio file exceeds 2 MB limit. Please upload a smaller clip or record under 60 seconds.",
        },
        { status: 400 }
      );
    }

    let ext = "";
    let contentType = baseMime;
    if (kind === "photo") {
      ext = ALLOWED_PHOTO_TYPES[baseMime] || "";
      if (!ext) {
        return NextResponse.json(
          { error: "Only JPEG, PNG, or WebP photos are supported." },
          { status: 400 }
        );
      }
    } else {
      ext = ALLOWED_AUDIO_EXTENSIONS[baseMime] || "";
      if (!ext) {
        const nameExt = (file.name.split(".").pop() || "").toLowerCase();
        if (AUDIO_EXT_TO_MIME[nameExt]) {
          ext = nameExt;
          contentType = AUDIO_EXT_TO_MIME[nameExt];
        } else if (baseMime.startsWith("audio/")) {
          ext = "webm";
        } else {
          return NextResponse.json(
            { error: "Unsupported audio format. Please use MP3, M4A, WAV, OGG, AAC, or WebM." },
            { status: 400 }
          );
        }
      }
      if (!contentType) contentType = AUDIO_EXT_TO_MIME[ext] || "audio/webm";
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!isSupabaseConfigured) {
      const demoPath = `demo-${kind}-${crypto.randomUUID()}`;
      const dataUrl = `data:${contentType};base64,${buffer.toString("base64")}`;
      storeDemoSojMedia(demoPath, dataUrl);
      return NextResponse.json({
        ok: true,
        path: demoPath,
        size: file.size,
      });
    }

    const sb = getSupabaseAdminClient();
    if (!sb) {
      return NextResponse.json(
        { error: "Storage service is not configured." },
        { status: 500 }
      );
    }

    const folder = kind === "photo" ? "photos" : "audio";
    const storagePath = `${folder}/${crypto.randomUUID()}.${ext}`;

    const { error } = await sb.storage
      .from(SOJ_MEDIA_BUCKET)
      .upload(storagePath, buffer, {
        contentType,
        upsert: false,
        cacheControl: "3600",
      });

    if (error) {
      console.error("[SoJ Upload Error]", error.message);
      const isBucketMissing =
        error.message.toLowerCase().includes("bucket") &&
        error.message.toLowerCase().includes("not found");
      return NextResponse.json(
        {
          error: isBucketMissing
            ? 'Supabase Storage bucket "soj-media" does not exist yet. Please create it in Supabase SQL Editor first.'
            : `Upload failed: ${error.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      path: storagePath,
      size: file.size,
    });
  } catch (err) {
    console.error("[POST /api/soj/upload]", err);
    return NextResponse.json(
      { error: "Could not process upload." },
      { status: 400 }
    );
  }
}
