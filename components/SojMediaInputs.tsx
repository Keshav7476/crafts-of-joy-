"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, RotateCcw, Square, Trash2, Upload } from "lucide-react";
import { Badge, Button, Panel } from "@/components/ui";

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
    ctx.fillStyle = "#FFFFFF";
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
        setPhotoError(data.error || "Could not upload photo. Try a JPG, PNG, or WebP file.");
        return;
      }

      if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      const nextPreview = URL.createObjectURL(compressed);
      onPhotoChange({
        path: data.path,
        previewUrl: nextPreview,
        sizeInfo: `${formatBytes(file.size)} to ${formatBytes(compressed.size)}`,
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not compress or upload that image. Try a smaller photo."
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
        setAudioError(data.error || "Could not upload voice note. Try again.");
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
      setAudioError("Network error while uploading voice note. Check your connection and try again.");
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
        "Audio file exceeds 2 MB. Upload a shorter clip (MP3, M4A, WAV, or OGG) or record a voice note."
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
        "Voice recording is not supported in this browser. Try Chrome or Safari, or upload an audio file."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const options: MediaRecorderOptions = {
        audioBitsPerSecond: 32000,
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

        const resolvedMime = recorder.mimeType || mimeType || "audio/webm";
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
        "Microphone access denied. Allow microphone permission in your browser settings and try again."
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
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Photo Upload (Auto-Compressed) */}
      <Panel padding="sm" className="space-y-3 border border-ink/10 shadow-none bg-soft/45">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-small font-bold text-ink">
              Photo (optional)
            </p>
            <p className="text-small text-ink-2 mt-0.5">
              Auto-compressed before upload.
            </p>
          </div>
          {photoSizeInfo && (
            <Badge variant="successSoft" className="shrink-0">
              {photoSizeInfo}
            </Badge>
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
          <div className="space-y-3">
            <img
              src={photoPreviewUrl}
              alt="Scan of Joy photo preview"
              className="max-h-48 w-full rounded-xl bg-paper object-contain"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy}
                className="flex-1"
              >
                Replace
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={handleRemovePhoto}
                disabled={photoBusy}
                leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={photoBusy}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink/25 bg-paper px-4 py-6 text-small font-bold text-ink hover:bg-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 transition disabled:opacity-60"
          >
            <ImagePlus className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <span>{photoBusy ? "Uploading photo..." : "Choose photo"}</span>
          </button>
        )}

        {photoError && (
          <p className="text-small font-medium text-danger">{photoError}</p>
        )}
      </Panel>

      {/* Voice Recording / Audio Upload */}
      <Panel padding="sm" className="space-y-3 border border-ink/10 shadow-none bg-soft/45">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-small font-bold text-ink">
              Voice note (optional)
            </p>
            <p className="text-small text-ink-2 mt-0.5">
              Record up to {MAX_RECORD_SECONDS} seconds or upload up to 2 MB.
            </p>
          </div>
          {audioSizeInfo && (
            <Badge variant="successSoft" className="shrink-0">
              {audioSizeInfo}
            </Badge>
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
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/35 bg-danger/10 px-4 py-5">
            <div className="flex items-center gap-2 text-small font-bold text-danger tabular-nums">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
              Recording {formatTimer(recordSeconds)} / {formatTimer(MAX_RECORD_SECONDS)}
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={stopRecording}
              leftIcon={<Square className="h-3.5 w-3.5 fill-white" aria-hidden="true" />}
            >
              Stop and save
            </Button>
          </div>
        ) : audioBusy ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-paper px-4 py-6 text-small font-semibold text-ink">
            <Mic className="h-5 w-5 text-accent-text" aria-hidden="true" />
            Uploading voice note...
          </div>
        ) : audioPath && audioPreviewUrl ? (
          <div className="space-y-3">
            <audio controls src={audioPreviewUrl} className="w-full h-10" />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={startRecording}
                className="flex-1"
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Record again
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => audioFileInputRef.current?.click()}
                className="flex-1"
                leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
              >
                Upload file
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={handleRemoveAudio}
                leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={startRecording}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/25 bg-paper px-3 py-5 text-small font-bold text-ink hover:bg-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 transition"
            >
              <Mic className="h-5 w-5 text-accent-text" aria-hidden="true" />
              <span>Record</span>
            </button>
            <button
              type="button"
              onClick={() => audioFileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/25 bg-paper px-3 py-5 text-small font-bold text-ink hover:bg-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 transition"
            >
              <Upload className="h-5 w-5 text-accent-text" aria-hidden="true" />
              <span>Upload audio</span>
            </button>
          </div>
        )}

        {audioError && (
          <p className="text-small font-medium text-danger">{audioError}</p>
        )}
      </Panel>
    </div>
  );
}
