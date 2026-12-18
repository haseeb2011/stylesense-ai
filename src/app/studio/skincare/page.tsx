"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, Check, Info, ShieldAlert, Sun } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { PREFERENCE_OPTIONS } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";
import { BudgetTier, SkincareProductItem } from "@/types/stylesense";

interface SkincareResponse {
  disclaimer: string;
  cosmeticObservations: string[];
  morningRoutine: SkincareProductItem[];
  eveningRoutine: SkincareProductItem[];
  cleanserRecommendation: SkincareProductItem;
  moisturizerRecommendation: SkincareProductItem;
  sunscreenRecommendation: SkincareProductItem;
  ingredientGlossary: { ingredient: string; benefit: string; caution: string }[];
}

function ProductSpotCard({ title, item }: { title: string; item: SkincareProductItem }) {
  return (
    <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-4">
      <div className="flex items-center justify-between text-[11px] font-semibold text-[#945B5B]">
        <span>{title}</span>
        <span>{item.estimatedPrice}</span>
      </div>
      <h4 className="mt-1 font-editorial text-xl font-semibold text-[#1F1D1B]">{item.name}</h4>
      <p className="text-xs font-medium text-[#5B544D]">{item.productType}</p>
      <p className="mt-2 text-xs text-[#5B544D]">{item.whyItFits}</p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {item.keyIngredients.map((ing) => (
          <span
            key={ing}
            className="rounded-full border border-[#E3DBD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-medium text-[#1F1D1B]"
          >
            {ing}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function SkincareStudioPage() {
  const { user, photos, skincareRecords, addPhoto, addSkincareRecord, getAiHeaders } = useAuth();

  const [facePhoto, setFacePhoto] = useState<string | null>(user?.avatarDataUrl || null);
  const [concerns, setConcerns] = useState<string[]>(user?.skincareConcerns || ["Dryness & Dehydration"]);
  const [skinType, setSkinType] = useState<string>(user?.skinTypePreference || "Combination / Balanced");
  const [budget, setBudget] = useState<BudgetTier>(user?.budgetPreference || "mid-range");
  const [progressNote, setProgressNote] = useState<string>("");

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SkincareResponse | null>(null);
  const [savedRecord, setSavedRecord] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const skinPhotoLibrary = useMemo(
    () =>
      photos
        .filter((p) => p.kind === "skincare" || p.kind === "portrait")
        .map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  if (!user) return null;

  const toggleConcern = (c: string) => {
    setConcerns((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const handleAnalyze = async () => {
    setError(null);
    setSavedRecord(false);
    if (!facePhoto && concerns.length === 0) {
      setError("Please upload a facial photograph or select at least one skin concern.");
      return;
    }

    setAnalyzing(true);
    try {
      const previousSummary = skincareRecords[0]
        ? `Previous record (${new Date(skincareRecords[0].createdAt).toLocaleDateString()}): ${skincareRecords[0].concerns.join(", ")}. Note: ${skincareRecords[0].progressNote || "None"}`
        : undefined;

      const res = await fetch("/api/ai/skincare", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          photoDataUrl: facePhoto?.startsWith("data:") ? facePhoto : undefined,
          concerns,
          skinTypePreference: skinType,
          budget,
          previousNotes: previousSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Skincare analysis failed.");
      }
      setAnalysis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Skincare analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveRecord = async () => {
    if (!analysis) return;
    await addSkincareRecord({
      photoDataUrl: facePhoto || undefined,
      concerns,
      skinTypePreference: skinType,
      budget,
      disclaimer: analysis.disclaimer,
      cosmeticObservations: analysis.cosmeticObservations,
      morningRoutine: analysis.morningRoutine,
      eveningRoutine: analysis.eveningRoutine,
      cleanserRecommendation: analysis.cleanserRecommendation,
      moisturizerRecommendation: analysis.moisturizerRecommendation,
      sunscreenRecommendation: analysis.sunscreenRecommendation,
      ingredientGlossary: analysis.ingredientGlossary,
      progressNote: progressNote.trim() || undefined,
    });
    setSavedRecord(true);
    setToast("Skincare routine & progress check-in saved.");
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Skincare Studio"
      subtitle="Upload a facial photograph to receive cosmetic observations, personalized morning & evening routines, product guidance, and ingredient education."
    >
      {/* Cosmetic vs Medical Clarity Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#B8955A]/50 bg-[#F5EFE3] px-5 py-4 text-xs text-[#1F1D1B]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#945B5B]" />
        <div>
          <p className="font-semibold">Cosmetic Observations Only — Not a Medical Diagnosis</p>
          <p className="mt-0.5 text-[#5B544D]">
            StyleSense AI provides cosmetic appearance guidance, skincare routine structure, and ingredient education. It does not diagnose medical conditions or replace a licensed dermatologist.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs */}
        <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
          <ImageDropzone
            label="Facial Photograph (Recommended)"
            hint="Natural daylight, makeup-free or bare skin facing camera works best."
            value={facePhoto}
            onChange={setFacePhoto}
            onSavedToLibrary={(dataUrl, name) => {
              void addPhoto({ kind: "skincare", label: name, dataUrl });
            }}
            presets={[
              { label: "Sample Woman", imageUrl: "/catalog/sample-woman.jpg" },
              { label: "Sample Man", imageUrl: "/catalog/sample-man.jpg" },
            ]}
            savedPhotos={skinPhotoLibrary}
            compact
          />

          <div className="space-y-3 border-t border-[#E3DBD0] pt-4">
            <div>
              <label className="block text-xs font-semibold">Skin Preference / Type</label>
              <select
                value={skinType}
                onChange={(e) => setSkinType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="Balanced / Normal">Balanced / Normal</option>
                <option value="Dry / Dehydrated">Dry / Dehydrated</option>
                <option value="Oily / Shine-Prone">Oily / Shine-Prone</option>
                <option value="Combination / Balanced">Combination / Balanced</option>
                <option value="Sensitive / Reactive">Sensitive / Reactive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold">Budget Tier</label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value as BudgetTier)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="budget">Accessible / Drugstore</option>
                <option value="mid-range">Mid-Range Derm-Cosmetic</option>
                <option value="luxury">Luxury Skincare</option>
                <option value="bespoke">Bespoke Curated</option>
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold">Reported Skin Concerns</p>
              <div className="flex flex-wrap gap-1.5">
                {PREFERENCE_OPTIONS.skincareConcerns.map((c) => {
                  const active = concerns.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleConcern(c)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "border-[#1F1D1B] bg-[#1F1D1B] text-[#FAF7F2]"
                          : "border-[#E3DBD0] bg-[#FAF7F2] text-[#5B544D]"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">Progress Check-In Note (Optional)</label>
              <textarea
                rows={2}
                value={progressNote}
                onChange={(e) => setProgressNote(e.target.value)}
                placeholder="e.g. Week 2 on hydrating cleanser — less tightness after washing"
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs outline-none focus:border-[#B57B7B]"
              />
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={() => void handleAnalyze()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1D1B] py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
            >
              <Sun className="h-4 w-4 text-[#B8955A]" />
              <span>{analyzing ? "Analyzing Skin..." : "Run Cosmetic Skincare Analysis"}</span>
            </button>
          </div>
        </div>

        {/* Right Analysis Canvas */}
        <div className="space-y-6 lg:col-span-8">
          <SuccessToast message={toast} />

          <ProcessingBanner
            active={analyzing}
            title="Reviewing facial appearance and skincare preferences..."
            subtitle="Generating cosmetic observations, AM/PM routines, and ingredient notes via Gemini Flash Vision."
          />

          <ErrorNotice
            message={error}
            onRetry={() => void handleAnalyze()}
            actionHref="/profile"
            actionLabel="Check API Key in Profile"
          />

          {analysis && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
                <div>
                  <p className="text-xs font-semibold text-[#945B5B]">COSMETIC APPEARANCE SUMMARY</p>
                  <p className="mt-1 text-xs text-[#5B544D]">{analysis.disclaimer}</p>
                </div>
                <button
                  type="button"
                  disabled={savedRecord}
                  onClick={() => void handleSaveRecord()}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition ${
                    savedRecord
                      ? "border border-[#B8955A] bg-[#F5EFE3] text-[#1F1D1B]"
                      : "bg-[#B57B7B] text-white hover:bg-[#945B5B]"
                  }`}
                >
                  {savedRecord ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                  {savedRecord ? "Saved to Records" : "Save Routine & Track Progress"}
                </button>
              </div>

              <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
                <h3 className="font-editorial text-2xl font-semibold">Cosmetic Observations</h3>
                <ul className="mt-3 space-y-2 text-xs text-[#5B544D]">
                  {analysis.cosmeticObservations.map((obs) => (
                    <li key={obs} className="rounded-lg bg-[#FAF7F2] px-3.5 py-2 text-[#1F1D1B]">
                      • {obs}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Core 3 Product Recommendations */}
              <div className="grid gap-4 md:grid-cols-3">
                <ProductSpotCard title="CLEANSER" item={analysis.cleanserRecommendation} />
                <ProductSpotCard title="MOISTURIZER" item={analysis.moisturizerRecommendation} />
                <ProductSpotCard title="SUNSCREEN" item={analysis.sunscreenRecommendation} />
              </div>

              {/* Morning & Evening Routines */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
                  <h3 className="font-editorial text-2xl font-semibold">Morning Routine</h3>
                  <div className="mt-3 space-y-2.5">
                    {analysis.morningRoutine.map((step) => (
                      <div key={step.step + step.name} className="rounded-xl bg-[#FAF7F2] p-3 text-xs">
                        <p className="font-semibold text-[#1F1D1B]">
                          {step.step} — {step.productType}
                        </p>
                        <p className="text-[#945B5B]">{step.name}</p>
                        <p className="mt-1 text-[#5B544D]">{step.whyItFits}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
                  <h3 className="font-editorial text-2xl font-semibold">Evening Routine</h3>
                  <div className="mt-3 space-y-2.5">
                    {analysis.eveningRoutine.map((step) => (
                      <div key={step.step + step.name} className="rounded-xl bg-[#FAF7F2] p-3 text-xs">
                        <p className="font-semibold text-[#1F1D1B]">
                          {step.step} — {step.productType}
                        </p>
                        <p className="text-[#945B5B]">{step.name}</p>
                        <p className="mt-1 text-[#5B544D]">{step.whyItFits}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ingredient Information */}
              <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-[#B8955A]" />
                  <h3 className="font-editorial text-2xl font-semibold">Ingredient Guide</h3>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {analysis.ingredientGlossary.map((ing) => (
                    <div key={ing.ingredient} className="rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-3 text-xs">
                      <p className="font-semibold text-[#1F1D1B]">{ing.ingredient}</p>
                      <p className="mt-1 text-[#5B544D]">{ing.benefit}</p>
                      <p className="mt-1 text-[11px] text-[#945B5B]">Usage note: {ing.caution}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Progress Tracking & Previous Records */}
          <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
            <h3 className="font-editorial text-2xl font-semibold">
              Skincare Progress & Previous Records ({skincareRecords.length})
            </h3>
            {skincareRecords.length === 0 ? (
              <p className="mt-2 text-xs text-[#847B72]">
                Save your skincare analysis to start tracking skin hydration, comfort, and routine progress over time.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {skincareRecords.map((rec) => (
                  <div key={rec.id} className="rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#1F1D1B]">
                        {rec.concerns.join(", ")} ({rec.skinTypePreference})
                      </span>
                      <span className="text-[#847B72]">
                        {new Date(rec.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {rec.progressNote && (
                      <p className="mt-1 text-[#5B544D]">Note: {rec.progressNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
