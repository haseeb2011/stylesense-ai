"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, Sun } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BeforeAfterCompare } from "@/components/BeforeAfterCompare";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { FASHION_CATALOG, HAIRSTYLE_CATALOG, PREFERENCE_OPTIONS } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";

interface MakeoverResult {
  variationLabel: string;
  imageUrl: string;
}

interface MakeoverPlan {
  conceptTitle: string;
  editorialDirection: string;
  fashionDirection: {
    silhouette: string;
    palette: string[];
    keyGarment: string;
    stylingTip: string;
  };
  hairstyleDirection: {
    cutAndShape: string;
    toneAndFinish: string;
    howItPairsWithOutfit: string;
  };
}

export default function CompleteMakeoverPage() {
  const { user, photos, savedLooks, skincareRecords, addPhoto, saveLook, recordActivity, getAiHeaders } =
    useAuth();

  const [userPhoto, setUserPhoto] = useState<string | null>(user?.avatarDataUrl || null);
  const [garmentPhoto, setGarmentPhoto] = useState<string | null>(FASHION_CATALOG[0].imageUrl);
  const [garmentLabel, setGarmentLabel] = useState<string>(FASHION_CATALOG[0].garmentDescription);
  const [hairPhoto, setHairPhoto] = useState<string | null>(HAIRSTYLE_CATALOG[0].imageUrl);
  const [hairLabel, setHairLabel] = useState<string>(HAIRSTYLE_CATALOG[0].name);
  const [occasion, setOccasion] = useState<string>(
    user?.occasionPreferences[0] || "Evening Dinner"
  );
  const [variations, setVariations] = useState<1 | 2>(1);
  const [activeSection, setActiveSection] = useState<"makeover" | "skincare-separate">("makeover");

  const [planning, setPlanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<MakeoverPlan | null>(null);
  const [results, setResults] = useState<MakeoverResult[]>([]);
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

  const previousMakeovers = useMemo(
    () => savedLooks.filter((l) => l.category === "makeover"),
    [savedLooks]
  );

  if (!user) return null;

  const handleBuildPlan = async () => {
    setError(null);
    setPlanning(true);
    try {
      const res = await fetch("/api/ai/makeover-plan", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          profile: user,
          portraitDataUrl: userPhoto?.startsWith("data:") ? userPhoto : undefined,
          occasion,
          outfitNotes: garmentLabel,
          hairstyleNotes: hairLabel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create makeover direction.");
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Makeover planning failed.");
    } finally {
      setPlanning(false);
    }
  };

  const handleRunMakeover = async () => {
    setError(null);
    if (!userPhoto) {
      setError("Please upload your photograph first.");
      return;
    }
    if (!garmentPhoto && !hairPhoto) {
      setError("Select or upload at least a clothing or hairstyle reference.");
      return;
    }

    setElapsed(0);
    setGenerating(true);
    setResults([]);
    setSavedIndexes({});
    try {
      const res = await fetch("/api/tryon/makeover", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          userImageUrl: userPhoto,
          garmentImageUrl: garmentPhoto || undefined,
          garmentLabel,
          hairstyleImageUrl: hairPhoto || undefined,
          hairstyleLabel: hairLabel,
          occasion,
          variations,
          engine: user.preferredTryOnEngine || "free-gradio",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Complete makeover failed.");
      setResults(data.results || []);
      setEngineUsed(data.engineUsed || "HairFastGAN + IDM-VTON");
      await recordActivity("Complete Makeover Studio", "Generated makeover", occasion);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Complete makeover generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (idx: number, resItem: MakeoverResult) => {
    if (!userPhoto) return;
    await saveLook({
      category: "makeover",
      title: `${occasion} Makeover — ${hairLabel || "Styled"} + ${garmentLabel || "Outfit"}`,
      subtitle: `${resItem.variationLabel} • ${engineUsed}`,
      occasion,
      originalImageUrl: userPhoto,
      referenceImageUrl: garmentPhoto || hairPhoto || undefined,
      resultImageUrl: resItem.imageUrl,
      metadata: { engineUsed, plan, garmentLabel, hairLabel },
    });
    setSavedIndexes((prev) => ({ ...prev, [idx]: true }));
    setToast("Saved complete makeover to your library.");
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Complete Makeover Studio"
      subtitle="Coordinate your fashion and hairstyle transformations together for a chosen occasion. Skincare guidance stays strictly separated in its own tab."
    >
      {/* Strict Separation Tabs: Makeover (Fashion + Hair) vs Skincare Information */}
      <div className="flex flex-wrap gap-2 border-b border-[#E3DBD0] pb-3">
        <button
          type="button"
          onClick={() => setActiveSection("makeover")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
            activeSection === "makeover"
              ? "bg-[#1F1D1B] text-[#FAF7F2]"
              : "border border-[#E3DBD0] bg-[#FFFDF9] text-[#5B544D]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#B8955A]" />
          Fashion + Hairstyle Makeover
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("skincare-separate")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
            activeSection === "skincare-separate"
              ? "bg-[#1F1D1B] text-[#FAF7F2]"
              : "border border-[#E3DBD0] bg-[#FFFDF9] text-[#5B544D]"
          }`}
        >
          <Sun className="h-3.5 w-3.5 text-[#945B5B]" />
          Separate Skincare Summary
        </button>
      </div>

      {activeSection === "skincare-separate" ? (
        <section className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#945B5B]">SEPARATE SKINCARE MODULE</p>
              <h2 className="font-editorial text-2xl font-semibold">
                Your Skincare Records (Independent of Makeover Render)
              </h2>
              <p className="mt-1 text-xs text-[#5B544D]">
                Skincare information is maintained separately from visual clothing and hairstyle transformations.
              </p>
            </div>
            <Link
              href="/studio/skincare"
              className="rounded-xl bg-[#1F1D1B] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
            >
              Open Full Skincare Studio
            </Link>
          </div>

          {skincareRecords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E3DBD0] bg-[#FAF7F2] p-6 text-xs text-[#847B72]">
              No skincare records saved yet. Run a cosmetic skincare assessment in the Skincare Studio.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {skincareRecords.slice(0, 2).map((rec) => (
                <div key={rec.id} className="rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-4 text-xs">
                  <p className="font-semibold text-[#1F1D1B]">
                    {rec.skinTypePreference} — {rec.concerns.join(", ")}
                  </p>
                  <p className="mt-2 text-[#5B544D]">
                    AM: {rec.morningRoutine.map((s) => s.productType).join(" → ")}
                  </p>
                  <p className="mt-1 text-[#5B544D]">
                    PM: {rec.eveningRoutine.map((s) => s.productType).join(" → ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* 3-Column Coordinated Setup */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
              <p className="mb-1 text-xs font-semibold text-[#945B5B]">1. YOUR PHOTOGRAPH</p>
              <ImageDropzone
                label="Portrait Photograph"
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
                compact
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
              <p className="text-xs font-semibold text-[#B8955A]">2. FASHION SELECTION</p>
              <ImageDropzone
                label="Clothing Reference"
                value={garmentPhoto}
                onChange={(url) => {
                  setGarmentPhoto(url);
                  const found = FASHION_CATALOG.find((f) => f.imageUrl === url);
                  if (found) setGarmentLabel(found.garmentDescription);
                }}
                presets={FASHION_CATALOG.map((f) => ({ label: f.title, imageUrl: f.imageUrl }))}
                compact
              />
              <input
                type="text"
                value={garmentLabel}
                onChange={(e) => setGarmentLabel(e.target.value)}
                placeholder="Garment description"
                className="w-full rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
              <p className="text-xs font-semibold text-[#945B5B]">3. HAIRSTYLE SELECTION</p>
              <ImageDropzone
                label="Hairstyle Reference"
                value={hairPhoto}
                onChange={(url) => {
                  setHairPhoto(url);
                  const found = HAIRSTYLE_CATALOG.find((h) => h.imageUrl === url);
                  if (found) setHairLabel(found.name);
                }}
                presets={HAIRSTYLE_CATALOG.map((h) => ({ label: h.name, imageUrl: h.imageUrl }))}
                compact
              />
              <input
                type="text"
                value={hairLabel}
                onChange={(e) => setHairLabel(e.target.value)}
                placeholder="Hairstyle name"
                className="w-full rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Occasion & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E3DBD0] bg-[#F1EAE0] p-5">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#5B544D]">Occasion</label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="mt-1 rounded-xl border border-[#CFC4B4] bg-[#FFFDF9] px-3 py-2 text-xs"
                >
                  {PREFERENCE_OPTIONS.occasions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#5B544D]">Variations</label>
                <select
                  value={variations}
                  onChange={(e) => setVariations(Number(e.target.value) as 1 | 2)}
                  className="mt-1 rounded-xl border border-[#CFC4B4] bg-[#FFFDF9] px-3 py-2 text-xs"
                >
                  <option value={1}>1 Complete Makeover</option>
                  <option value={2}>2 Makeover Variations</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={planning}
                onClick={() => void handleBuildPlan()}
                className="rounded-xl border border-[#1F1D1B] bg-[#FFFDF9] px-4 py-2.5 text-xs font-medium text-[#1F1D1B] transition hover:bg-[#FAF7F2] disabled:opacity-60"
              >
                {planning ? "Planning Concept..." : "Get Coordinated Style Plan"}
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleRunMakeover()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F1D1B] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4 text-[#B8955A]" />
                <span>{generating ? "Generating Makeover..." : "Generate Complete Makeover"}</span>
              </button>
            </div>
          </div>

          <SuccessToast message={toast} />

          <ProcessingBanner
            active={generating || planning}
            elapsedSeconds={generating ? elapsed : undefined}
            title={
              planning
                ? "Coordinating fashion & hairstyle direction..."
                : "Generating complete Fashion + Hairstyle makeover..."
            }
            subtitle={
              generating
                ? "Chaining hairstyle transfer (HairFastGAN) and clothing try-on (IDM-VTON) on your photograph."
                : "Evaluating occasion harmony with Gemini Flash."
            }
          />

          <ErrorNotice
            message={error}
            onRetry={() => void handleRunMakeover()}
            actionHref="/profile"
            actionLabel="Engine & API Settings"
          />

          {/* Coordinated Plan */}
          {plan && (
            <div className="rounded-2xl border border-[#B8955A]/50 bg-[#FFFDF9] p-6">
              <p className="text-xs font-semibold text-[#945B5B]">COORDINATED MAKEOVER BRIEF</p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold">{plan.conceptTitle}</h2>
              <p className="mt-1 text-sm text-[#5B544D]">{plan.editorialDirection}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-[#FAF7F2] p-4 text-xs">
                  <p className="font-semibold text-[#1F1D1B]">Fashion Direction</p>
                  <p className="mt-1 text-[#5B544D]">Silhouette: {plan.fashionDirection.silhouette}</p>
                  <p className="mt-1 text-[#5B544D]">Hero Piece: {plan.fashionDirection.keyGarment}</p>
                  <p className="mt-1 text-[#5B544D]">Styling Tip: {plan.fashionDirection.stylingTip}</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-4 text-xs">
                  <p className="font-semibold text-[#1F1D1B]">Hairstyle Direction</p>
                  <p className="mt-1 text-[#5B544D]">Shape: {plan.hairstyleDirection.cutAndShape}</p>
                  <p className="mt-1 text-[#5B544D]">Finish: {plan.hairstyleDirection.toneAndFinish}</p>
                  <p className="mt-1 text-[#5B544D]">Pairing: {plan.hairstyleDirection.howItPairsWithOutfit}</p>
                </div>
              </div>
            </div>
          )}

          {/* Makeover Results */}
          {results.length > 0 && userPhoto && (
            <section className="space-y-6">
              {results.map((resItem, idx) => (
                <BeforeAfterCompare
                  key={`${resItem.variationLabel}-${idx}`}
                  originalUrl={userPhoto}
                  generatedUrl={resItem.imageUrl}
                  title={resItem.variationLabel}
                  engineBadge={engineUsed}
                  saved={Boolean(savedIndexes[idx])}
                  onSave={() => handleSave(idx, resItem)}
                  downloadFilename={`stylesense-makeover-${idx + 1}.png`}
                />
              ))}
            </section>
          )}

          {previousMakeovers.length > 0 && (
            <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
              <h3 className="font-editorial text-2xl font-semibold">Previous Saved Makeovers</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {previousMakeovers.slice(0, 6).map((item) => (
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
        </>
      )}
    </AppShell>
  );
}
