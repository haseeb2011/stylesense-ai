"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Eye, Layers, Sparkles, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ImageDropzone } from "@/components/ImageDropzone";
import { ErrorNotice, ProcessingBanner, SuccessToast } from "@/components/StatusAlerts";
import { CatalogOutfitItem, FASHION_CATALOG, PREFERENCE_OPTIONS } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";
import { BudgetTier, FashionOutfitRecommendation } from "@/types/stylesense";

export default function FashionStudioPage() {
  const { user, photos, savedLooks, addPhoto, saveLook, recordActivity, getAiHeaders } = useAuth();

  const [portraitUrl, setPortraitUrl] = useState<string | null>(user?.avatarDataUrl || null);
  const [category, setCategory] = useState<string>("All");
  const [selectedStyle, setSelectedStyle] = useState<string>(
    user?.preferredClothingStyles[0] || "Minimalist Editorial"
  );
  const [occasion, setOccasion] = useState<string>(
    user?.occasionPreferences[0] || "Daily Editorial"
  );
  const [budget, setBudget] = useState<BudgetTier>(user?.budgetPreference || "mid-range");
  const [selectedColors, setSelectedColors] = useState<string[]>(
    user?.preferredColors.slice(0, 3) || ["Warm Ivory", "Camel & Beige", "Charcoal"]
  );

  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [personalNote, setPersonalNote] = useState<string | null>(null);
  const [aiOutfits, setAiOutfits] = useState<FashionOutfitRecommendation[]>([]);
  const [detailOutfit, setDetailOutfit] = useState<{
    title: string;
    subtitle: string;
    pieces: string[];
    notes: string;
    palette?: string[];
  } | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const portraitLibrary = useMemo(
    () => photos.filter((p) => p.kind === "portrait").map((p) => ({ id: p.id, label: p.label, dataUrl: p.dataUrl })),
    [photos]
  );

  const genderPresentation = user?.genderPresentation;
  const filteredCatalog = useMemo(() => {
    return FASHION_CATALOG.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (
        genderPresentation &&
        genderPresentation !== "all" &&
        item.presentation !== "all" &&
        item.presentation !== genderPresentation
      ) {
        return false;
      }
      return true;
    });
  }, [category, genderPresentation]);

  const previousFashion = useMemo(
    () => savedLooks.filter((l) => l.category === "fashion"),
    [savedLooks]
  );

  if (!user) return null;

  const toggleColor = (c: string) => {
    setSelectedColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const handleGenerateRecommendations = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/fashion", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          profile: user,
          portraitDataUrl: portraitUrl?.startsWith("data:") ? portraitUrl : undefined,
          category,
          style: selectedStyle,
          occasion,
          budget,
          colors: selectedColors,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate fashion recommendations.");
      }
      setPersonalNote(data.personalNote || null);
      setAiOutfits(data.outfits || []);
      await recordActivity("Fashion Studio", "Generated AI outfits", `${selectedStyle} • ${occasion}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to generate recommendations.");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSaveCatalogLook = async (item: CatalogOutfitItem) => {
    await saveLook({
      category: "fashion",
      title: item.title,
      subtitle: `${item.style} • ${item.priceEstimate}`,
      occasion: item.occasion,
      budget: item.budget,
      resultImageUrl: item.imageUrl,
      metadata: {
        pieces: item.pieces,
        fabricNote: item.fabricNote,
        editorialNote: item.editorialNote,
      },
    });
    setSavedIds((prev) => ({ ...prev, [item.id]: true }));
    setToast(`Saved "${item.title}" to your library.`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveAiOutfit = async (outfit: FashionOutfitRecommendation) => {
    await saveLook({
      category: "fashion",
      title: outfit.title,
      subtitle: `${outfit.style} • ${outfit.palette.join(", ")}`,
      occasion: outfit.occasion,
      budget: outfit.budgetTier,
      metadata: { outfit },
    });
    setSavedIds((prev) => ({ ...prev, [outfit.id]: true }));
    setToast(`Saved "${outfit.title}" to your library.`);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <AppShell
      title="Fashion Studio"
      subtitle="Explore personalized outfit combinations, browse clothing categories, filter by occasion and budget, and launch pieces into virtual try-on."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-5 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
          <ImageDropzone
            label="Your Photograph (Optional for Styling)"
            hint="Upload a portrait so AI tailors silhouettes and colors to you."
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
              <label className="block text-xs font-semibold text-[#1F1D1B]">Clothing Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-sm outline-none focus:border-[#B57B7B]"
              >
                {["All", "Tailoring", "Evening", "Casual Luxe", "Smart Business", "Resort", "Streetwear"].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F1D1B]">Preferred Style</label>
              <select
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-sm outline-none focus:border-[#B57B7B]"
              >
                {PREFERENCE_OPTIONS.clothingStyles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1F1D1B]">Occasion</label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs outline-none focus:border-[#B57B7B]"
                >
                  {PREFERENCE_OPTIONS.occasions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F1D1B]">Budget</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value as BudgetTier)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-2 text-xs outline-none focus:border-[#B57B7B]"
                >
                  <option value="budget">Budget</option>
                  <option value="mid-range">Mid-Range</option>
                  <option value="luxury">Luxury</option>
                  <option value="bespoke">Bespoke</option>
                </select>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#1F1D1B]">Explore Clothing Colors</p>
              <div className="flex flex-wrap gap-1.5">
                {PREFERENCE_OPTIONS.colors.map((c) => {
                  const active = selectedColors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleColor(c)}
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

            <button
              type="button"
              disabled={loadingAi}
              onClick={() => void handleGenerateRecommendations()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1D1B] py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#B8955A]" />
              <span>{loadingAi ? "Curating Outfits..." : "Generate Personalized Outfits"}</span>
            </button>
          </div>
        </div>

        {/* Right Results Canvas */}
        <div className="space-y-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SuccessToast message={toast} />
          </div>

          <ProcessingBanner
            active={loadingAi}
            title="Curating personalized outfit combinations..."
            subtitle="Analyzing your selected style, occasion, budget, and color palette with Gemini Flash."
          />

          <ErrorNotice
            message={aiError}
            onRetry={() => void handleGenerateRecommendations()}
            actionHref="/profile"
            actionLabel="Check API Key in Profile"
          />

          {/* AI Personalized Outfits */}
          {aiOutfits.length > 0 && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#B8955A]/40 bg-[#F5EFE3] p-4">
                <p className="text-xs font-semibold text-[#7A3F3F]">PERSONAL STYLIST NOTE</p>
                <p className="mt-1 text-sm text-[#1F1D1B]">{personalNote}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {aiOutfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#945B5B]">
                        <span>{outfit.style}</span>
                        <span className="capitalize">{outfit.budgetTier}</span>
                      </div>
                      <h3 className="font-editorial text-2xl font-semibold">{outfit.title}</h3>
                      <p className="text-xs text-[#5B544D]">{outfit.summary}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {outfit.palette.map((color) => (
                          <span
                            key={color}
                            className="rounded-full border border-[#E3DBD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] text-[#5B544D]"
                          >
                            {color}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E3DBD0] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setDetailOutfit({
                            title: outfit.title,
                            subtitle: `${outfit.occasion} • ${outfit.style}`,
                            pieces: outfit.pieces.map(
                              (p) => `${p.slot}: ${p.item} (${p.color}, ${p.fabric}) — ${p.fitNotes}`
                            ),
                            notes: `${outfit.stylingNotes} Accessories: ${outfit.footwearAndAccessories}`,
                            palette: outfit.palette,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E3DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1F1D1B] hover:border-[#B8955A]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Outfit Details
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(savedIds[outfit.id])}
                        onClick={() => void handleSaveAiOutfit(outfit)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#B57B7B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#945B5B] disabled:opacity-60"
                      >
                        {savedIds[outfit.id] ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                        {savedIds[outfit.id] ? "Saved" : "Save Look"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Outfit Detail Drawer */}
          {detailOutfit && (
            <div className="rounded-2xl border-2 border-[#B8955A]/50 bg-[#FFFDF9] p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3 border-b border-[#E3DBD0] pb-3">
                <div>
                  <p className="text-xs font-semibold text-[#945B5B]">{detailOutfit.subtitle}</p>
                  <h3 className="font-editorial text-2xl font-semibold">{detailOutfit.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOutfit(null)}
                  className="rounded-lg border border-[#E3DBD0] p-1.5 text-[#5B544D]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-4 space-y-2 text-xs text-[#1F1D1B]">
                {detailOutfit.pieces.map((piece) => (
                  <li key={piece} className="rounded-lg bg-[#FAF7F2] px-3 py-2">
                    {piece}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-[#5B544D]">{detailOutfit.notes}</p>
            </div>
          )}

          {/* Curated Editorial Catalog */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold">
                Curated Editorial Wardrobe ({filteredCatalog.length})
              </h2>
              <Link
                href="/studio/clothing-try-on"
                className="text-xs font-semibold text-[#945B5B] underline"
              >
                Upload Custom Garment →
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
                      <img src={item.imageUrl} alt={item.title} className="h-full w-full object-contain" />
                      <span className="absolute left-3 top-3 rounded-full bg-[#FAF7F2]/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#1F1D1B]">
                        {item.category}
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between text-[11px] text-[#847B72]">
                        <span>{item.occasion}</span>
                        <span>{item.priceEstimate}</span>
                      </div>
                      <h3 className="mt-1 font-editorial text-xl font-semibold">{item.title}</h3>
                      <p className="mt-1 text-xs text-[#5B544D]">{item.editorialNote}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#E3DBD0] bg-[#FAF7F2] px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDetailOutfit({
                          title: item.title,
                          subtitle: `${item.category} • ${item.priceEstimate}`,
                          pieces: item.pieces,
                          notes: `${item.fabricNote} ${item.editorialNote}`,
                          palette: item.colors,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium hover:border-[#B8955A]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                    <Link
                      href={`/studio/clothing-try-on?garment=${encodeURIComponent(item.imageUrl)}&label=${encodeURIComponent(item.garmentDescription)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1F1D1B] px-2.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A3531]"
                    >
                      <Layers className="h-3.5 w-3.5 text-[#B8955A]" />
                      Try On Me
                    </Link>
                    <button
                      type="button"
                      disabled={Boolean(savedIds[item.id])}
                      onClick={() => void handleSaveCatalogLook(item)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#B57B7B]/40 bg-[#F3E7E7] px-2.5 py-1.5 text-xs font-medium text-[#7A3F3F] hover:bg-[#EAD7D7]"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {savedIds[item.id] ? "Saved" : "Save"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Previous Fashion Results */}
          {previousFashion.length > 0 && (
            <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-editorial text-xl font-semibold">Previous Saved Fashion Looks</h3>
                <Link href="/saved" className="text-xs font-medium text-[#945B5B] underline">
                  Manage in Saved
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {previousFashion.slice(0, 4).map((look) => (
                  <div key={look.id} className="rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-3 text-xs">
                    <p className="font-semibold text-[#1F1D1B]">{look.title}</p>
                    <p className="mt-0.5 text-[#5B544D]">{look.subtitle}</p>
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
