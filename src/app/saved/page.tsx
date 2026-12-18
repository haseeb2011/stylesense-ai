"use client";

import React, { useMemo, useState } from "react";
import { Columns2, Download, Sparkles, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BeforeAfterCompare } from "@/components/BeforeAfterCompare";
import { useAuth } from "@/lib/client/auth-context";
import { downloadImageUrl } from "@/lib/client/image-utils";
import { SavedCategory, SavedLookItem } from "@/types/stylesense";

const TABS: { id: "all" | SavedCategory; label: string }[] = [
  { id: "all", label: "All Saved" },
  { id: "fashion", label: "Fashion Looks" },
  { id: "clothing-try-on", label: "Clothing Try-On" },
  { id: "hairstyle", label: "Hairstyles" },
  { id: "hairstyle-try-on", label: "Hairstyle Try-On" },
  { id: "makeover", label: "Complete Makeovers" },
  { id: "skincare", label: "Skincare Routines" },
];

export default function SavedPage() {
  const { savedLooks, skincareRecords, removeLook, removeSkincareRecord } = useAuth();
  const [activeTab, setActiveTab] = useState<"all" | SavedCategory>("all");
  const [compareItem, setCompareItem] = useState<SavedLookItem | null>(null);

  const filteredLooks = useMemo(() => {
    if (activeTab === "all") return savedLooks;
    return savedLooks.filter((item) => item.category === activeTab);
  }, [savedLooks, activeTab]);

  const showSkincare = activeTab === "all" || activeTab === "skincare";

  return (
    <AppShell
      title="Saved Looks & Transformation History"
      subtitle="Revisit, compare, download, or clean up your curated fashion looks, hairstyles, try-ons, makeovers, and skincare routines."
    >
      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              activeTab === tab.id
                ? "border-[#1F1D1B] bg-[#1F1D1B] text-[#FAF7F2]"
                : "border-[#E3DBD0] bg-[#FFFDF9] text-[#5B544D] hover:border-[#B8955A]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Comparison Modal / Panel */}
      {compareItem && compareItem.originalImageUrl && compareItem.resultImageUrl && (
        <div className="space-y-3 rounded-2xl border-2 border-[#B8955A]/50 bg-[#F1EAE0] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A3F3F]">
              Comparing Transformation: {compareItem.title}
            </span>
            <button
              type="button"
              onClick={() => setCompareItem(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CFC4B4] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium"
            >
              <X className="h-3.5 w-3.5" />
              Close Compare
            </button>
          </div>
          <BeforeAfterCompare
            originalUrl={compareItem.originalImageUrl}
            generatedUrl={compareItem.resultImageUrl}
            title={compareItem.title}
            engineBadge={String(compareItem.metadata?.engineUsed || "StyleSense AI")}
            downloadFilename={`stylesense-${compareItem.id}.png`}
          />
        </div>
      )}

      {/* Saved Visual Looks & Try-Ons */}
      {activeTab !== "skincare" && (
        <section className="space-y-3">
          {filteredLooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CFC4B4] bg-[#FFFDF9] p-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-[#B8955A]" />
              <p className="mt-2 text-sm font-medium text-[#1F1D1B]">No saved items in this category yet.</p>
              <p className="mt-1 text-xs text-[#847B72]">
                Save any generated try-on, makeover, outfit recommendation, or hairstyle from the studios.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredLooks.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9]"
                >
                  <div>
                    {item.resultImageUrl ? (
                      <div className="relative aspect-[4/3] bg-[#F1EAE0]">
                        <img
                          src={item.resultImageUrl}
                          alt={item.title}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-[#1F1D1B]/85 px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#FAF7F2]">
                          {item.category.replace(/-/g, " ")}
                        </span>
                      </div>
                    ) : (
                      <div className="flex aspect-[4/3] flex-col items-center justify-center bg-[#F1EAE0] px-6 text-center">
                        <Sparkles className="h-6 w-6 text-[#B8955A]" />
                        <p className="mt-2 font-editorial text-xl font-semibold">{item.title}</p>
                        <p className="mt-1 text-xs text-[#5B544D]">{item.subtitle}</p>
                      </div>
                    )}

                    <div className="p-4">
                      <h3 className="font-editorial text-xl font-semibold text-[#1F1D1B]">{item.title}</h3>
                      {item.subtitle && <p className="mt-1 text-xs text-[#5B544D]">{item.subtitle}</p>}
                      <p className="mt-2 text-[11px] text-[#847B72]">
                        Saved {new Date(item.createdAt).toLocaleString()}
                        {item.occasion ? ` • ${item.occasion}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E3DBD0] bg-[#FAF7F2] px-4 py-3">
                    {item.originalImageUrl && item.resultImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCompareItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CFC4B4] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#1F1D1B] hover:border-[#B8955A]"
                      >
                        <Columns2 className="h-3.5 w-3.5 text-[#945B5B]" />
                        Compare
                      </button>
                    )}
                    {item.resultImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadImageUrl(item.resultImageUrl!, `stylesense-${item.category}-${item.id}.png`)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1F1D1B] px-2.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A3531]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeLook(item.id)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#945B5B] hover:border-[#945B5B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Saved Skincare Routines */}
      {showSkincare && skincareRecords.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="font-editorial text-2xl font-semibold">Saved Skincare Routines & Records</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {skincareRecords.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#945B5B]">
                        {rec.skinTypePreference} • {rec.budget}
                      </p>
                      <h3 className="font-editorial text-xl font-semibold">
                        {rec.concerns.join(", ") || "Cosmetic Skincare Routine"}
                      </h3>
                    </div>
                    {rec.photoDataUrl && (
                      <img
                        src={rec.photoDataUrl}
                        alt="Skincare check-in"
                        className="h-14 w-14 rounded-xl border border-[#E3DBD0] object-cover"
                      />
                    )}
                  </div>
                  <p className="text-xs text-[#5B544D]">
                    AM: {rec.morningRoutine.map((r) => r.productType).join(" → ")}
                  </p>
                  <p className="text-xs text-[#5B544D]">
                    PM: {rec.eveningRoutine.map((r) => r.productType).join(" → ")}
                  </p>
                  {rec.progressNote && (
                    <p className="rounded-lg bg-[#F1EAE0] px-3 py-2 text-xs text-[#1F1D1B]">
                      Progress note: {rec.progressNote}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E3DBD0] pt-3 text-xs text-[#847B72]">
                  <span>{new Date(rec.createdAt).toLocaleString()}</span>
                  <button
                    type="button"
                    onClick={() => void removeSkincareRecord(rec.id)}
                    className="inline-flex items-center gap-1 font-medium text-[#945B5B] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
