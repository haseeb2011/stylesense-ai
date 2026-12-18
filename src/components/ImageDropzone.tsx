"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/client/image-utils";

interface QuickPreset {
  label: string;
  imageUrl: string;
}

export function ImageDropzone({
  label,
  hint,
  value,
  onChange,
  onSavedToLibrary,
  presets = [],
  savedPhotos = [],
  compact = false,
}: {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  onSavedToLibrary?: (dataUrl: string, name: string) => void;
  presets?: QuickPreset[];
  savedPhotos?: { id: string; label: string; dataUrl: string }[];
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setUploadError(null);
    try {
      const { dataUrl } = await fileToCompressedDataUrl(file, 1024, 0.88);
      onChange(dataUrl);
      if (onSavedToLibrary) {
        onSavedToLibrary(dataUrl, file.name);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not process image.");
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium text-[#1F1D1B]">{label}</label>
        {value && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-[#E3DBD0] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#5B544D] transition hover:border-[#B8955A] hover:text-[#1F1D1B]"
            >
              <RefreshCw className="h-3 w-3" />
              Replace
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setUploadError(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[#E3DBD0] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#945B5B] transition hover:border-[#945B5B]"
            >
              <Trash2 className="h-3 w-3" />
              Remove
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = "";
        }}
      />

      {value ? (
        <div
          className={`relative overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] ${
            compact ? "h-56" : "h-72"
          }`}
        >
          <img
            src={value}
            alt={label}
            className="h-full w-full object-contain"
          />
          <span className="absolute left-3 top-3 rounded-full border border-[#E3DBD0] bg-[#FFFDF9]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#1F1D1B]">
            Ready
          </span>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition ${
            compact ? "h-48" : "h-64"
          } ${
            dragOver
              ? "border-[#B57B7B] bg-[#F3E7E7]/60"
              : "border-[#CFC4B4] bg-[#FFFDF9] hover:border-[#B8955A] hover:bg-[#F1EAE0]/40"
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#E3DBD0] bg-[#F1EAE0]">
            <Upload className="h-5 w-5 text-[#945B5B]" />
          </div>
          <p className="text-sm font-medium text-[#1F1D1B]">
            Drop a photograph or click to browse
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#847B72]">
            {hint || "PNG, JPG, or WEBP. Automatically optimized for crisp virtual try-on."}
          </p>
        </div>
      )}

      {uploadError && <p className="text-xs font-medium text-[#945B5B]">{uploadError}</p>}

      {(presets.length > 0 || savedPhotos.length > 0) && (
        <div className="pt-1">
          <p className="mb-1.5 text-[11px] font-medium text-[#847B72]">
            Quick select from studio library:
          </p>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.imageUrl + preset.label}
                type="button"
                onClick={() => onChange(preset.imageUrl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-2.5 py-1 text-xs text-[#5B544D] transition hover:border-[#B57B7B] hover:text-[#1F1D1B]"
              >
                <ImagePlus className="h-3 w-3 text-[#B57B7B]" />
                {preset.label}
              </button>
            ))}
            {savedPhotos.slice(0, 3).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onChange(sp.dataUrl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3DBD0] bg-[#F1EAE0] px-2.5 py-1 text-xs text-[#1F1D1B] transition hover:border-[#B8955A]"
              >
                <img src={sp.dataUrl} alt={sp.label} className="h-4 w-4 rounded object-cover" />
                <span className="max-w-[110px] truncate">{sp.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
