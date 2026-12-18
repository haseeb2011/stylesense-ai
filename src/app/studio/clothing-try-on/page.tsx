"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Layers, Plus, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BeforeAfterCompare } from "@/components/BeforeAfterCompare";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { useAuth } from "@/lib/client/auth-context";

interface GarmentSlot {
  id: string;
  imageUrl: string | null;
  label: string;
}

interface TryOnResultItem {
  variationLabel: string;
  imageUrl: string;
  garmentUsed: string;
}

function ClothingTryOnInner() {
  const searchParams = useSearchParams();
  const { user, photos, savedLooks, addPhoto, saveLook, recordActivity, getAiHeaders } = useAuth();

  const paramGarment = searchParams.get("garment");
  const paramLabel = searchParams.get("label") || "";

  const [userPhoto, setUserPhoto] = useState<string | null>(user?.avatarDataUrl || null);
  const [garments, setGarments] = useState<GarmentSlot[]>(() =>
    paramGarment
      ? [{ id: "slot-1", imageUrl: paramGarment, label: paramLabel }]
      : [{ id: "slot-1", imageUrl: null, label: "" }]
  );
  const [variations, setVariations] = useState<1 | 2>(1);
  const [autoCrop, setAutoCrop] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<TryOnResultItem[]>([]);
  const [engineUsed, setEngineUsed] = useState<string>("");
  const [savedIndexes, setSavedIndexes] = useState<Record<number, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [generating]);

  const portraitLibrary = useMemo(
    () => photos.filter((p) => p.kind === "portrait").map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  const garmentLibrary = useMemo(
    () => photos.filter((p) => p.kind === "clothing").map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  const historyItems = useMemo(
    () => savedLooks.filter((l) => l.category === "clothing-try-on"),
    [savedLooks]
  );

  if (!user) return null;

  const updateGarmentSlot = (id: string, patch: Partial<GarmentSlot>) => {
    setGarments((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const addGarmentSlot = () => {
    if (garments.length >= 3) return;
    setGarments((prev) => [...prev, { id: `slot-${Date.now()}`, imageUrl: null, label: "" }]);
  };

  const removeGarmentSlot = (id: string) => {
    if (garments.length <= 1) return;
    setGarments((prev) => prev.filter((g) => g.id !== id));
  };

  const handleGenerate = async () => {
    setError(null);
    const activeGarments = garments.filter((g) => Boolean(g.imageUrl));
    if (!userPhoto) {
      setError("Please upload your personal photograph (Image 1) first.");
      return;
    }
    if (activeGarments.length === 0) {
      setError("Please upload or select at least one clothing reference photograph (Image 2).");
      return;
    }

    setElapsed(0);
    setGenerating(true);
    setResults([]);
    setSavedIndexes({});
    try {
      const res = await fetch("/api/tryon/clothing", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          userImageUrl: userPhoto,
          garments: activeGarments.map((g) => ({
            imageUrl: g.imageUrl,
            label: g.label,
          })),
          autoCrop,
          variations,
          engine: user.preferredTryOnEngine || "free-gradio",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Virtual clothing try-on failed.");
      }
      setResults(data.results || []);
      setEngineUsed(data.engineUsed || "IDM-VTON");
      await recordActivity(
        "Custom Clothing Try-On",
        "Generated virtual try-on",
        `${activeGarments.length} garment reference(s)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Virtual clothing try-on failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveResult = async (idx: number, resItem: TryOnResultItem) => {
    if (!userPhoto) return;
    const refs = garments.map((g) => g.imageUrl).filter(Boolean) as string[];
    await saveLook({
      category: "clothing-try-on",
      title: resItem.garmentUsed || resItem.variationLabel,
      subtitle: `${resItem.variationLabel} • ${engineUsed}`,
      originalImageUrl: userPhoto,
      referenceImageUrl: refs[0],
      referenceImages: refs,
      resultImageUrl: resItem.imageUrl,
      metadata: { engineUsed, variationLabel: resItem.variationLabel },
    });
    setSavedIndexes((prev) => ({ ...prev, [idx]: true }));
    setToast("Saved clothing try-on to your library.");
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Custom Clothing Try-On Studio"
      subtitle="Upload your own photograph alongside one or multiple clothing references to generate a realistic virtual try-on preview."
    >
      {/* Dual Upload Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Image 1: User Photo */}
        <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-5">
          <p className="mb-1 text-xs font-semibold tracking-wider text-[#945B5B]">IMAGE 1 • USER PHOTOGRAPH</p>
          <ImageDropzone
            label="Your Photograph"
            hint="Clear upper-body or full-body front-facing photo works best."
            value={userPhoto}
            onChange={setUserPhoto}
            onSavedToLibrary={(dataUrl, name) => {
              void addPhoto({ kind: "portrait", label: name, dataUrl });
            }}
            presets={[
              { label: "Sample Woman", imageUrl: "/catalog/sample-woman.jpg" },
              { label: "Sample Man", imageUrl: "/catalog/sample-man.jpg" },
            ]}
            savedPhotos={portraitLibrary}
          />
        </div>

        {/* Image 2: Clothing Reference(s) */}
        <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#B8955A]">
                IMAGE 2 • CLOTHING REFERENCE(S)
              </p>
              <p className="text-xs text-[#5B544D]">
                Supports tops, blazers, dresses, coats, shirts, or multi-piece complete outfits.
              </p>
            </div>
            {garments.length < 3 && (
              <button
                type="button"
                onClick={addGarmentSlot}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CFC4B4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1F1D1B] hover:border-[#B8955A]"
              >
                <Plus className="h-3.5 w-3.5 text-[#945B5B]" />
                Add Outfit Piece
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-1">
            {garments.map((slot, index) => (
              <div key={slot.id} className="space-y-3 rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1F1D1B]">
                    Clothing Reference {garments.length > 1 ? `#${index + 1}` : ""}
                  </span>
                  {garments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeGarmentSlot(slot.id)}
                      className="inline-flex items-center gap-1 text-xs text-[#945B5B] hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove Piece
                    </button>
                  )}
                </div>

                <ImageDropzone
                  label="Garment Photo"
                  hint="Upload any clothing photograph (flat-lay, hanger, store photo, or worn)."
                  value={slot.imageUrl}
                  onChange={(url) => updateGarmentSlot(slot.id, { imageUrl: url })}
                  onSavedToLibrary={(dataUrl, name) => {
                    void addPhoto({ kind: "clothing", label: name, dataUrl });
                  }}
                  presets={[
                    { label: "Camel Blazer", imageUrl: "/catalog/garment-blazer.jpg" },
                    { label: "Rose Silk Dress", imageUrl: "/catalog/garment-rose-dress.jpg" },
                    { label: "Ivory Overshirt", imageUrl: "/catalog/garment-linen-overshirt.jpg" },
                  ]}
                  savedPhotos={garmentLibrary}
                  compact
                />

                <div>
                  <label className="block text-[11px] font-medium text-[#5B544D]">
                    Optional Garment Description (helps preserve exact cut & sleeves)
                  </label>
                  <input
                    type="text"
                    value={slot.label}
                    onChange={(e) => updateGarmentSlot(slot.id, { label: e.target.value })}
                    placeholder="e.g. tailored camel double-breasted wool blazer"
                    className="mt-1 w-full rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-3 py-1.5 text-xs outline-none focus:border-[#B57B7B]"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Try-On Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E3DBD0] pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 text-[#5B544D]">
                <span>Variations:</span>
                <select
                  value={variations}
                  onChange={(e) => setVariations(Number(e.target.value) as 1 | 2)}
                  className="rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-2.5 py-1 text-xs"
                >
                  <option value={1}>1 Primary Preview</option>
                  <option value={2}>2 Outfit Variations</option>
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 text-[#5B544D]">
                <input
                  type="checkbox"
                  checked={autoCrop}
                  onChange={(e) => setAutoCrop(e.target.checked)}
                  className="accent-[#B57B7B]"
                />
                <span>Auto-crop 3:4 portrait</span>
              </label>
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F1D1B] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
            >
              <Layers className="h-4 w-4 text-[#B8955A]" />
              <span>{generating ? "Generating Try-On..." : "Generate Virtual Try-On"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Processing & Errors */}
      <SuccessToast message={toast} />

      <ProcessingBanner
        active={generating}
        elapsedSeconds={elapsed}
        title="Generating realistic clothing try-on on your photograph..."
        subtitle="Using your uploaded garment reference(s) with IDM-VTON. Free GPU runs typically finish in 20–45 seconds."
      />

      <ErrorNotice
        message={error}
        onRetry={() => void handleGenerate()}
        actionHref="/profile"
        actionLabel="Engine & Token Settings"
      />

      {/* Generated Before/After Results */}
      {results.length > 0 && userPhoto && (
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#B8955A]" />
            <h2 className="font-editorial text-2xl font-semibold">
              Try-On Results ({results.length})
            </h2>
          </div>
          {results.map((resItem, idx) => (
            <BeforeAfterCompare
              key={`${resItem.variationLabel}-${idx}`}
              originalUrl={userPhoto}
              generatedUrl={resItem.imageUrl}
              title={`${resItem.variationLabel} — ${resItem.garmentUsed}`}
              engineBadge={engineUsed}
              saved={Boolean(savedIndexes[idx])}
              onSave={() => handleSaveResult(idx, resItem)}
              downloadFilename={`stylesense-clothing-tryon-${idx + 1}.png`}
            />
          ))}
        </section>
      )}

      {/* Generation History */}
      {historyItems.length > 0 && (
        <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
          <h3 className="font-editorial text-2xl font-semibold">Previous Clothing Try-On History</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {historyItems.slice(0, 6).map((item) => (
              <div key={item.id} className="overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#FAF7F2]">
                {item.resultImageUrl && (
                  <img
                    src={item.resultImageUrl}
                    alt={item.title}
                    className="aspect-[3/4] w-full object-contain bg-[#F1EAE0]"
                  />
                )}
                <div className="p-3">
                  <p className="truncate text-xs font-semibold text-[#1F1D1B]">{item.title}</p>
                  <p className="text-[11px] text-[#847B72]">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

export default function ClothingTryOnPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#5B544D]">Loading Clothing Try-On Studio...</div>}>
      <ClothingTryOnInner />
    </Suspense>
  );
}
