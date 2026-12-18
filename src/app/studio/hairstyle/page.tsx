"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Scissors, Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { CatalogHairstyleItem, HAIRSTYLE_CATALOG } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";
import { HairstyleRecommendation } from "@/types/stylesense";

export default function HairstyleStudioPage() {
  const { user, photos, savedLooks, addPhoto, saveLook, recordActivity, getAiHeaders } = useAuth();

  const [portraitUrl, setPortraitUrl] = useState<string | null>(user?.avatarDataUrl || null);
  const [presentation, setPresentation] = useState<string>(user?.genderPresentation || "all");
  const [length, setLength] = useState<string>("all");
  const [texture, setTexture] = useState<string>("all");
  const [maintenance, setMaintenance] = useState<string>("all");

  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [faceObservation, setFaceObservation] = useState<string | null>(null);
  const [aiStyles, setAiStyles] = useState<HairstyleRecommendation[]>([]);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const portraitLibrary = useMemo(
    () => photos.filter((p) => p.kind === "portrait").map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  const filteredCatalog = useMemo(() => {
    return HAIRSTYLE_CATALOG.filter((item) => {
      if (presentation !== "all" && item.presentation !== presentation) return false;
      if (length !== "all" && item.length !== length) return false;
      if (texture !== "all" && item.texture !== texture) return false;
      if (maintenance !== "all" && item.maintenance !== maintenance) return false;
      return true;
    });
  }, [presentation, length, texture, maintenance]);

  const previousHairstyles = useMemo(
    () => savedLooks.filter((l) => l.category === "hairstyle"),
    [savedLooks]
  );

  if (!user) return null;

  const handleGenerate = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/hairstyle", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          profile: user,
          portraitDataUrl: portraitUrl?.startsWith("data:") ? portraitUrl : undefined,
          presentation,
          length: length === "all" ? "any" : length,
          texture: texture === "all" ? "natural" : texture,
          maintenance: maintenance === "all" ? "medium" : maintenance,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate hairstyle recommendations.");
      }
      setFaceObservation(data.faceShapeObservation || null);
      setAiStyles(data.recommendations || []);
      await recordActivity("Hairstyle Studio", "Generated hair recommendations", `${presentation} • ${length}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to generate hairstyles.");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSaveCatalog = async (item: CatalogHairstyleItem) => {
    await saveLook({
      category: "hairstyle",
      title: item.name,
      subtitle: `${item.presentation} • ${item.length} • ${item.maintenance} maintenance`,
      resultImageUrl: item.imageUrl,
      metadata: { item },
    });
    setSavedIds((prev) => ({ ...prev, [item.id]: true }));
    setToast(`Saved "${item.name}" to your library.`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveAi = async (rec: HairstyleRecommendation) => {
    await saveLook({
      category: "hairstyle",
      title: rec.name,
      subtitle: `${rec.forPresentation} • ${rec.length} ${rec.texture}`,
      metadata: { rec },
    });
    setSavedIds((prev) => ({ ...prev, [rec.id]: true }));
    setToast(`Saved "${rec.name}" to your library.`);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Hairstyle Studio"
      subtitle="Discover tailored hairstyles for men and women by hair length, texture, and maintenance, then preview references directly on yourself."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
          <ImageDropzone
            label="Your Portrait (Optional)"
            hint="Upload a front-facing portrait for face-shape-aware cut suggestions."
            value={portraitUrl}
            onChange={setPortraitUrl}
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

          <div className="space-y-3 border-t border-[#E3DBD0] pt-4">
            <div>
              <label className="block text-xs font-semibold">Category / Presentation</label>
              <select
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-sm"
              >
                <option value="all">All (Men & Women)</option>
                <option value="feminine">Women&apos;s Hairstyles</option>
                <option value="masculine">Men&apos;s Hairstyles</option>
                <option value="androgynous">Androgynous Cuts</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold">Length</label>
                <select
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-2 py-1.5 text-xs"
                >
                  <option value="all">Any</option>
                  <option value="short">Short</option>
                  <option value="medium">Medium</option>
                  <option value="long">Long</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold">Texture</label>
                <select
                  value={texture}
                  onChange={(e) => setTexture(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-2 py-1.5 text-xs"
                >
                  <option value="all">Any</option>
                  <option value="straight">Straight</option>
                  <option value="wavy">Wavy</option>
                  <option value="curly">Curly</option>
                  <option value="coily">Coily</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold">Maintenance</label>
                <select
                  value={maintenance}
                  onChange={(e) => setMaintenance(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-2 py-1.5 text-xs"
                >
                  <option value="all">Any</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={loadingAi}
              onClick={() => void handleGenerate()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1D1B] py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
            >
              <Scissors className="h-4 w-4 text-[#B8955A]" />
              <span>{loadingAi ? "Analyzing Proportions..." : "Get AI Hairstyle Suggestions"}</span>
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6 lg:col-span-8">
          <SuccessToast message={toast} />
          <ProcessingBanner
            active={loadingAi}
            title="Analyzing hair proportions and styling preferences..."
            subtitle="Generating personalized haircut suggestions with Gemini Flash."
          />
          <ErrorNotice
            message={aiError}
            onRetry={() => void handleGenerate()}
            actionHref="/profile"
            actionLabel="Check API Key in Profile"
          />

          {aiStyles.length > 0 && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#B8955A]/40 bg-[#F5EFE3] p-4">
                <p className="text-xs font-semibold text-[#7A3F3F]">PROPORTION & FRAMING OBSERVATION</p>
                <p className="mt-1 text-sm text-[#1F1D1B]">{faceObservation}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {aiStyles.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium capitalize text-[#945B5B]">
                        <span>{rec.forPresentation}</span>
                        <span>
                          {rec.length} • {rec.texture} • {rec.maintenance} care
                        </span>
                      </div>
                      <h3 className="font-editorial text-2xl font-semibold">{rec.name}</h3>
                      <p className="text-xs text-[#5B544D]">{rec.faceShapeNotes}</p>
                      <p className="rounded-lg bg-[#FAF7F2] p-2.5 text-xs text-[#1F1D1B]">
                        <span className="font-semibold">Styling:</span> {rec.stylingInstructions}
                      </p>
                      <p className="text-[11px] text-[#847B72]">
                        Product: {rec.productTip} • Tone: {rec.colorSuggestion}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#E3DBD0] pt-3">
                      <button
                        type="button"
                        disabled={Boolean(savedIds[rec.id])}
                        onClick={() => void handleSaveAi(rec)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#B57B7B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#945B5B]"
                      >
                        {savedIds[rec.id] ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        {savedIds[rec.id] ? "Saved" : "Save Style"}
                      </button>
                      <Sparkles className="h-4 w-4 text-[#B8955A]" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Reference Catalog */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold">
                Hairstyle Reference Gallery ({filteredCatalog.length})
              </h2>
              <Link
                href="/studio/hairstyle-try-on"
                className="text-xs font-semibold text-[#945B5B] underline"
              >
                Upload Custom Hair Reference →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {filteredCatalog.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9]"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-[#F1EAE0]">
                      <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                      <span className="absolute left-3 top-3 rounded-full bg-[#FAF7F2]/90 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#1F1D1B]">
                        {item.presentation} • {item.length}
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-editorial text-xl font-semibold">{item.name}</h3>
                      <p className="mt-1 text-xs text-[#5B544D]">{item.summary}</p>
                      <p className="mt-2 text-[11px] text-[#847B72]">
                        Best for: {item.bestFor}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#E3DBD0] bg-[#FAF7F2] px-4 py-3">
                    <Link
                      href={`/studio/hairstyle-try-on?hair=${encodeURIComponent(item.imageUrl)}&label=${encodeURIComponent(item.name)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1F1D1B] px-3 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A3531]"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#B8955A]" />
                      Try Hairstyle On Me
                    </Link>
                    <button
                      type="button"
                      disabled={Boolean(savedIds[item.id])}
                      onClick={() => void handleSaveCatalog(item)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#B57B7B]/40 bg-[#F3E7E7] px-3 py-1.5 text-xs font-medium text-[#7A3F3F] hover:bg-[#EAD7D7]"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {savedIds[item.id] ? "Saved" : "Save"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {previousHairstyles.length > 0 && (
            <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
              <h3 className="font-editorial text-xl font-semibold">Previous Saved Hairstyles</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {previousHairstyles.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-3 text-xs">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-[#5B544D]">{item.subtitle}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
