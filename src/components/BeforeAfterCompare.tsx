"use client";

import React, { useState } from "react";
import { Bookmark, Check, Columns2, Download, SlidersHorizontal } from "lucide-react";
import { downloadImageUrl } from "@/lib/client/image-utils";

export function BeforeAfterCompare({
  originalUrl,
  generatedUrl,
  title,
  engineBadge,
  onSave,
  saved,
  downloadFilename = "stylesense-result.png",
}: {
  originalUrl: string;
  generatedUrl: string;
  title: string;
  engineBadge?: string;
  onSave?: () => Promise<void> | void;
  saved?: boolean;
  downloadFilename?: string;
}) {
  const [mode, setMode] = useState<"side-by-side" | "slider">("side-by-side");
  const [split, setSplit] = useState(50);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!onSave || saved) return;
    setSaving(true);
    try {
      await onSave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3DBD0] pb-4">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#1F1D1B]">{title}</h3>
          {engineBadge && (
            <p className="mt-0.5 text-xs text-[#847B72]">Generated via {engineBadge}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={() => setMode("side-by-side")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mode === "side-by-side"
                  ? "bg-[#1F1D1B] text-[#FAF7F2]"
                  : "text-[#5B544D] hover:text-[#1F1D1B]"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setMode("slider")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mode === "slider"
                  ? "bg-[#1F1D1B] text-[#FAF7F2]"
                  : "text-[#5B544D] hover:text-[#1F1D1B]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Compare Slider
            </button>
          </div>

          {onSave && (
            <button
              type="button"
              disabled={saving || saved}
              onClick={() => void handleSave()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                saved
                  ? "border border-[#B8955A] bg-[#F5EFE3] text-[#1F1D1B]"
                  : "bg-[#B57B7B] text-white hover:bg-[#945B5B]"
              }`}
            >
              {saved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {saved ? "Saved to Library" : saving ? "Saving..." : "Save Look"}
            </button>
          )}

          <button
            type="button"
            onClick={() => downloadImageUrl(generatedUrl, downloadFilename)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1F1D1B] bg-[#1F1D1B] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
        </div>
      </div>

      {mode === "side-by-side" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#E3DBD0] bg-[#F1EAE0] px-3 py-0.5 text-xs font-medium text-[#5B544D]">
                Original Photograph
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] aspect-[3/4]">
              <img
                src={originalUrl}
                alt="Original user photograph"
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#B8955A]/50 bg-[#F5EFE3] px-3 py-0.5 text-xs font-semibold text-[#1F1D1B]">
                AI Generated Preview
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border-2 border-[#B8955A]/50 bg-[#F1EAE0] aspect-[3/4]">
              <img
                src={generatedUrl}
                alt="Generated virtual try-on result"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative mx-auto max-w-lg overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] aspect-[3/4]">
            <img
              src={generatedUrl}
              alt="Generated virtual try-on"
              className="absolute inset-0 h-full w-full object-contain"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
            >
              <img
                src={originalUrl}
                alt="Original photograph"
                className="h-full w-full object-contain"
              />
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#B8955A] shadow"
              style={{ left: `${split}%` }}
            />
            <span className="absolute left-3 top-3 rounded-full bg-[#1F1D1B]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF7F2]">
              Original
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-[#945B5B]/90 px-2.5 py-0.5 text-[11px] font-medium text-white">
              Generated
            </span>
          </div>
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <span className="text-xs font-medium text-[#5B544D]">Original</span>
            <input
              type="range"
              min={5}
              max={95}
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
              aria-label="Before and after comparison split"
              className="h-1.5 flex-1 cursor-pointer accent-[#B57B7B]"
            />
            <span className="text-xs font-medium text-[#945B5B]">Generated</span>
          </div>
        </div>
      )}
    </div>
  );
}
