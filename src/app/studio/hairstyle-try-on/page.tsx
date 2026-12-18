"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BeforeAfterCompare } from "@/components/BeforeAfterCompare";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { HAIRSTYLE_CATALOG } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";

interface HairResultItem {
  variationLabel: string;
  imageUrl: string;
  styleApplied: string;
}

function HairstyleTryOnInner() {
  const searchParams = useSearchParams();
  const { user, photos, savedLooks, addPhoto, saveLook, recordActivity, getAiHeaders } = useAuth();

  const paramHair = searchParams.get("hair");
  const paramLabel = searchParams.get("label") || "";

  const [userPhoto, setUserPhoto] = useState<string | null>(user?.avatarDataUrl || null);
  const [hairRefPhoto, setHairRefPhoto] = useState<string | null>(() => paramHair || null);
  const [hairLabel, setHairLabel] = useState<string>(() => paramLabel);
  const [variations, setVariations] = useState<1 | 2>(1);

  const [generating, setGenerating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<HairResultItem[]>([]);
  const [engineUsed, setEngineUsed] = useState("");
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

  const hairLibrary = useMemo(
    () => photos.filter((p) => p.kind === "hairstyle").map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  const previousHairTryOns = useMemo(
    () => savedLooks.filter((l) => l.category === "hairstyle-try-on"),
    [savedLooks]
  );

  if (!user) return null;

  const handleGenerate = async () => {
    setError(null);
    if (!userPhoto) {
      setError("Please upload your own photograph (Image 1) first.");
      return;
    }
    if (!hairRefPhoto) {
      setError("Please upload or select a hairstyle reference photograph (Image 2).");
      return;
    }

    setElapsed(0);
    setGenerating(true);
    setResults([]);
    setSavedIndexes({});
    try {
      const res = await fetch("/api/tryon/hairstyle", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          userImageUrl: userPhoto,
          hairstyleImageUrl: hairRefPhoto,
          hairstyleLabel: hairLabel || "Custom Hairstyle Reference",
          variations,
          engine: user.preferredTryOnEngine || "free-gradio",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Hairstyle transformation failed.");
      }
      setResults(data.results || []);
      setEngineUsed(data.engineUsed || "HairFastGAN");
      await recordActivity(
        "Custom Hairstyle Try-On",
        "Generated hairstyle preview",
        hairLabel || "Custom reference"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hairstyle transformation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (idx: number, resItem: HairResultItem) => {
    if (!userPhoto || !hairRefPhoto) return;
    await saveLook({
      category: "hairstyle-try-on",
      title: hairLabel || resItem.styleApplied,
      subtitle: `${resItem.variationLabel} • ${engineUsed}`,
      originalImageUrl: userPhoto,
      referenceImageUrl: hairRefPhoto,
      resultImageUrl: resItem.imageUrl,
      metadata: { engineUsed, variationLabel: resItem.variationLabel },
    });
    setSavedIndexes((prev) => ({ ...prev, [idx]: true }));
    setToast("Saved hairstyle transformation to your library.");
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Custom Hairstyle Try-On Studio"
      subtitle="Upload your portrait and any hairstyle reference photograph to visualize the cut on your own face while preserving your identity."
    >
      {/* Dual Upload */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-5">
          <p className="mb-1 text-xs font-semibold tracking-wider text-[#945B5B]">IMAGE 1 • YOUR PHOTOGRAPH</p>
          <ImageDropzone
            label="Your Own Portrait"
            hint="Use a clear, front-facing headshot with balanced lighting."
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

        <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-7">
          <p className="text-xs font-semibold tracking-wider text-[#B8955A]">
            IMAGE 2 • HAIRSTYLE REFERENCE PHOTOGRAPH
          </p>
          <ImageDropzone
            label="Desired Hairstyle Reference"
            hint="Upload any front-facing hairstyle photo or select a studio reference below."
            value={hairRefPhoto}
            onChange={setHairRefPhoto}
            onSavedToLibrary={(dataUrl, name) => {
              void addPhoto({ kind: "hairstyle", label: name, dataUrl });
            }}
            presets={HAIRSTYLE_CATALOG.map((h) => ({ label: h.name, imageUrl: h.imageUrl }))}
            savedPhotos={hairLibrary}
          />

          <div className="grid gap-3 border-t border-[#E3DBD0] pt-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Hairstyle Label (Optional)</label>
              <input
                type="text"
                value={hairLabel}
                onChange={(e) => setHairLabel(e.target.value)}
                placeholder="e.g. Textured French Bob"
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs outline-none focus:border-[#B57B7B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Generated Variations</label>
              <select
                value={variations}
                onChange={(e) => setVariations(Number(e.target.value) as 1 | 2)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs outline-none focus:border-[#B57B7B]"
              >
                <option value={1}>1 Balanced Identity Blend</option>
                <option value={2}>2 Blending Variations</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-[#847B72]">
              Transfers hair shape & tone directly onto your face without substituting another person.
            </p>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1F1D1B] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4 text-[#B8955A]" />
              <span>{generating ? "Applying Hairstyle..." : "Try Hairstyle On Me"}</span>
            </button>
          </div>
        </div>
      </div>

      <SuccessToast message={toast} />

      <ProcessingBanner
        active={generating}
        elapsedSeconds={elapsed}
        title="Applying hairstyle reference while preserving facial identity..."
        subtitle="Aligning facial landmarks and blending hair structure via HairFastGAN."
      />

      <ErrorNotice
        message={error}
        onRetry={() => void handleGenerate()}
        actionHref="/profile"
        actionLabel="Engine & Token Settings"
      />

      {results.length > 0 && userPhoto && (
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#B8955A]" />
            <h2 className="font-editorial text-2xl font-semibold">
              Hairstyle Transformations ({results.length})
            </h2>
          </div>
          {results.map((resItem, idx) => (
            <BeforeAfterCompare
              key={`${resItem.variationLabel}-${idx}`}
              originalUrl={userPhoto}
              generatedUrl={resItem.imageUrl}
              title={`${resItem.variationLabel} — ${resItem.styleApplied}`}
              engineBadge={engineUsed}
              saved={Boolean(savedIndexes[idx])}
              onSave={() => handleSave(idx, resItem)}
              downloadFilename={`stylesense-hairstyle-${idx + 1}.png`}
            />
          ))}
        </section>
      )}

      {previousHairTryOns.length > 0 && (
        <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
          <h3 className="font-editorial text-2xl font-semibold">Previous Hairstyle Transformations</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previousHairTryOns.slice(0, 6).map((item) => (
              <div key={item.id} className="overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#FAF7F2]">
                {item.resultImageUrl && (
                  <img
                    src={item.resultImageUrl}
                    alt={item.title}
                    className="aspect-[3/4] w-full object-contain bg-[#F1EAE0]"
                  />
                )}
                <div className="p-3">
                  <p className="truncate text-xs font-semibold">{item.title}</p>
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

export default function HairstyleTryOnPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#5B544D]">Loading Hairstyle Try-On Studio...</div>}>
      <HairstyleTryOnInner />
    </Suspense>
  );
}
