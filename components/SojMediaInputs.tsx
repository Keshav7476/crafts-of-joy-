"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, RotateCcw, Square, Trash2, Upload } from "lucide-react";
import { JogwLoader, JogwSpinner } from "@/components/JogwLoader";

const MAX_IMAGE_DIMENSION = 1200;
const MAX_RECORD_SECONDS = 60;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not compress image."));
      },
      "image/jpeg",
      quality
    );
  });
}

async function compressPhotoInBrowser(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Unsupported image format. Please use JPG, PNG, or WebP."));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(img.width || 1, img.height || 1)
    );
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize image compressor.");
    }

    // White background so transparent PNGs never turn black in JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let blob = await canvasToBlob(canvas, 0.78);
    if (blob.size > 350 * 1024) {
      blob = await canvasToBlob(canvas, 0.62);
    }
    if (blob.size > 480 * 1024) {
      blob = await canvasToBlob(canvas, 0.5);
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

export interface SojMediaInputsProps {
  photoPath: string;
  photoPreviewUrl: string;
  photoSizeInfo: string;
  audioPath: string;
  audioPreviewUrl: string;
  audioSizeInfo: string;
  onPhotoChange: (next: {
    path: string;
    previewUrl: string;
    sizeInfo: string;
  }) => void;
  onAudioChange: (next: {
    path: string;
    previewUrl: string;
    sizeInfo: string;
  }) => void;
  onBusyChange?: (busy: boolean) => void;
}

export function SojMediaInputs({
  photoPath,
  photoPreviewUrl,
  photoSizeInfo,
  audioPath,
  audioPreviewUrl,
  audioSizeInfo,
  onPhotoChange,
  onAudioChange,
  onBusyChange,
}: SojMediaInputsProps) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioError, setAudioError] = useState("");
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    onBusyChange?.(photoBusy || audioBusy || recording);
  }, [photoBusy, audioBusy, recording, onBusyChange]);

  // Clean up mic & timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPhotoError("");
    setPhotoBusy(true);
    try {
      const compressed = await compressPhotoInBrowser(file);
      const formData = new FormData();
      formData.append("kind", "photo");
      formData.append("file", compressed, "soj-photo.jpg");

      const res = await fetch("/api/soj/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.path) {
        setPhotoError(data.error || "Could not upload photo.");
        return;
      }

      if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      const nextPreview = URL.createObjectURL(compressed);
      onPhotoChange({
        path: data.path,
        previewUrl: nextPreview,
        sizeInfo: `${formatBytes(file.size)} → ${formatBytes(compressed.size)}`,
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not compress or upload that image."
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  function handleRemovePhoto() {
    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoError("");
    onPhotoChange({ path: "", previewUrl: "", sizeInfo: "" });
  }

  async function uploadAudioBlob(
    blob: Blob,
    mimeType: string,
    originalName?: string
  ) {
    setAudioBusy(true);
    setAudioError("");
    try {
      const file =
        blob instanceof File
          ? blob
          : (() => {
              const ext = mimeType.includes("mp4")
                ? "m4a"
                : mimeType.includes("ogg")
                ? "ogg"
                : "webm";
              return new File([blob], originalName || `soj-voice.${ext}`, {
                type: mimeType || "audio/webm",
              });
            })();
      const formData = new FormData();
      formData.append("kind", "audio");
      formData.append("file", file);

      const res = await fetch("/api/soj/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.path) {
        setAudioError(data.error || "Could not upload voice note.");
        return;
      }

      if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      const nextPreview = URL.createObjectURL(blob);
      onAudioChange({
        path: data.path,
        previewUrl: nextPreview,
        sizeInfo: formatBytes(blob.size),
      });
    } catch {
      setAudioError("Network error while uploading voice note.");
    } finally {
      setAudioBusy(false);
    }
  }

  async function handleAudioFileSelected(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setAudioError("");
    if (file.size > MAX_AUDIO_BYTES) {
      setAudioError(
        "Audio file exceeds 2 MB. Please upload a shorter clip (MP3/M4A/WAV/OGG) or record a voice note."
      );
      return;
    }

    await uploadAudioBlob(file, file.type || "", file.name);
  }

  async function startRecording() {
    setAudioError("");
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setAudioError(
        "Voice recording is not supported in this browser. Try Chrome or Safari."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const options: MediaRecorderOptions = {
        audioBitsPerSecond: 32000, // ~4 KB/sec -> ~240 KB for 60s
      };
      if (mimeType) options.mimeType = mimeType;

      const recorder = new MediaRecorder(stream, options);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);

        const resolvedMime =
          recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        chunksRef.current = [];
        if (blob.size > 500) {
          void uploadAudioBlob(blob, resolvedMime);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS) {
            stopRecording();
          }
          return Math.min(MAX_RECORD_SECONDS, next);
        });
      }, 1000);
    } catch {
      setAudioError(
        "Microphone access denied. Please allow microphone permission in your browser settings."
      );
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
  }

  function handleRemoveAudio() {
    if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setAudioError("");
    setRecordSeconds(0);
    onAudioChange({ path: "", previewUrl: "", sizeInfo: "" });
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      {/* Slot 2: Photo Upload (Auto-Compressed) */}
      <div className="rounded-2xl border border-terracotta-200/90 bg-terracotta-50/35 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-earth-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta-100 text-terracotta-700">
              <ImagePlus className="h-3.5 w-3.5" />
            </span>
            <span>
              Photo{" "}
              <span className="font-normal text-xs text-earth-600">(optional)</span>
            </span>
          </p>
          {photoSizeInfo && (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
              {photoSizeInfo}
            </span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          onChange={handlePhotoSelected}
          className="hidden"
        />

        {photoPath && photoPreviewUrl ? (
          <div className="space-y-2">
            <img
              src={photoPreviewUrl}
              alt="Scan of Joy photo preview"
              className="max-h-44 w-full rounded-xl border border-earth-200 bg-cream/40 object-contain"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy}
                className="btn-secondary flex-1 text-xs py-1.5"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={photoBusy}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={photoBusy}
            className="flex h-[84px] w-full items-center justify-center gap-2.5 rounded-xl border border-dashed border-terracotta-200 bg-white px-4 text-xs font-semibold text-earth-700 hover:border-terracotta-400 hover:bg-terracotta-50/40 transition disabled:opacity-60"
          >
            {photoBusy ? (
              <JogwSpinner size="sm" />
            ) : (
              <ImagePlus className="h-5 w-5 text-terracotta-600 shrink-0" />
            )}
            <span>{photoBusy ? "Uploading..." : "Add Photo"}</span>
          </button>
        )}

        {photoError && (
          <p className="text-xs font-medium text-red-600">{photoError}</p>
        )}
      </div>

      {/* Slot 3: Voice Note (Max 60s / 2 MB) */}
      <div className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-earth-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <Mic className="h-3.5 w-3.5" />
            </span>
            <span>
              Voice Note{" "}
              <span className="font-normal text-xs text-earth-600">(optional)</span>
            </span>
          </p>
          {audioSizeInfo ? (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
              {audioSizeInfo}
            </span>
          ) : (
            <span className="text-[11px] text-earth-600">max 60s</span>
          )}
        </div>

        <input
          ref={audioFileInputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.webm"
          onChange={handleAudioFileSelected}
          className="hidden"
        />

        {recording ? (
          <div className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4">
            <div className="flex items-center gap-2 text-xs font-bold text-red-700">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
              {formatTimer(recordSeconds)} / {formatTimer(MAX_RECORD_SECONDS)}
            </div>
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-700"
            >
              <Square className="h-3 w-3 fill-white" />
              Stop &amp; Save
            </button>
          </div>
        ) : audioBusy ? (
          <div className="flex h-[84px] items-center justify-center rounded-xl border border-earth-200 bg-cream/40 px-4">
            <JogwLoader size="sm" label="Uploading voice note..." />
          </div>
        ) : audioPath && audioPreviewUrl ? (
          <div className="space-y-2">
            <audio controls src={audioPreviewUrl} className="w-full h-10" />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startRecording}
                className="btn-secondary flex-1 text-xs py-1.5 px-2.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-record
              </button>
              <button
                type="button"
                onClick={() => audioFileInputRef.current?.click()}
                className="btn-secondary flex-1 text-xs py-1.5 px-2.5"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </button>
              <button
                type="button"
                onClick={handleRemoveAudio}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={startRecording}
              className="flex h-[84px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-200 bg-white px-3 text-xs font-semibold text-earth-700 hover:border-amber-400 hover:bg-amber-50/50 transition"
            >
              <Mic className="h-4 w-4 text-amber-700" />
              <span>Record</span>
            </button>
            <button
              type="button"
              onClick={() => audioFileInputRef.current?.click()}
              className="flex h-[84px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-200 bg-white px-3 text-xs font-semibold text-earth-700 hover:border-amber-400 hover:bg-amber-50/50 transition"
            >
              <Upload className="h-4 w-4 text-amber-700" />
              <span>Upload</span>
            </button>
          </div>
        )}

        {audioError && (
          <p className="text-xs font-medium text-red-600">{audioError}</p>
        )}
      </div>
    </div>
  );
}
