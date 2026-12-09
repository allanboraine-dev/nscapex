"use client";

import { useState } from "react";
import { ImageOff, RefreshCw } from "lucide-react";

interface ScanPreviewImageProps {
  src: string | null;
  alt: string;
  aspectRatio?: "video" | "square";
}

export function ScanPreviewImage({
  src,
  alt,
  aspectRatio = "video",
}: ScanPreviewImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    src ? "loading" : "error"
  );
  const [retryCount, setRetryCount] = useState(0);

  const aspectClass =
    aspectRatio === "square" ? "aspect-square" : "aspect-video";

  if (!src) {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 flex flex-col items-center justify-center p-4 text-center`}
      >
        <ImageOff className="w-8 h-8 text-slate-500 mb-2" />
        <p className="text-xs text-slate-400">
          No handwritten scan attached yet
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-800 bg-slate-950`}
    >
      {status === "loading" && (
        <div className="absolute inset-0 animate-pulse bg-slate-800/70 flex items-center justify-center">
          <span className="text-xs text-slate-400 font-medium">
            Loading scan preview...
          </span>
        </div>
      )}

      {status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-slate-900/90">
          <ImageOff className="w-7 h-7 text-amber-400 mb-2" />
          <p className="text-xs text-slate-300 mb-3">
            Scan preview failed to load or signed URL expired.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setRetryCount((c) => c + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${src}-${retryCount}`}
          src={src}
          alt={alt}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          className={`w-full h-full object-contain transition-opacity duration-200 ${
            status === "loaded" ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
