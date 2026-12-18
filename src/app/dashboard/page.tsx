"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Clock,
  Image as ImageIcon,
  Layers,
  Scissors,
  Shirt,
  Sliders,
  Sparkles,
  Sun,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/client/auth-context";

const STUDIO_CARDS = [
  {
    href: "/studio/fashion",
    title: "Fashion Studio",
    desc: "Tailored outfits, categories, palettes & budgets",
    icon: Shirt,
  },
  {
    href: "/studio/clothing-try-on",
    title: "Custom Clothing Try-On",
    desc: "Upload your photo + garment reference(s)",
    icon: Layers,
  },
  {
    href: "/studio/hairstyle",
    title: "Hairstyle Studio",
    desc: "Cuts by length, texture & maintenance",
    icon: Scissors,
  },
  {
    href: "/studio/hairstyle-try-on",
    title: "Custom Hairstyle Try-On",
    desc: "Apply any hairstyle reference to your portrait",
    icon: Wand2,
  },
  {
    href: "/studio/skincare",
    title: "Skincare Studio",
    desc: "Cosmetic photo review & AM/PM routines",
    icon: Sun,
  },
  {
    href: "/studio/makeover",
    title: "Complete Makeover Studio",
    desc: "Coordinated fashion + hair transformations",
    icon: Sparkles,
  },
];

export default function DashboardPage() {
  const { user, photos, savedLooks, skincareRecords, activities } = useAuth();
  if (!user) return null;

  const transformations = savedLooks.filter((l) =>
    ["clothing-try-on", "hairstyle-try-on", "makeover"].includes(l.category)
  );

  return (
    <AppShell
      title={`Welcome back, ${user.name}`}
      subtitle="Your personal fashion, hairstyle, and skincare command center."
    >
      {/* Welcome & Profile Summary Banner */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#F1EAE0] p-6 lg:col-span-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {user.avatarDataUrl ? (
              <img
                src={user.avatarDataUrl}
                alt={user.name}
                className="h-20 w-20 rounded-2xl border border-[#CFC4B4] object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#CFC4B4] bg-[#FFFDF9] font-editorial text-3xl font-semibold text-[#945B5B]">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wider text-[#945B5B]">PERSONAL ATELIER</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#1F1D1B]">{user.name}</h2>
              <p className="text-xs text-[#5B544D]">
                Presentation: <span className="font-medium capitalize">{user.genderPresentation}</span> • Age{" "}
                {user.ageRange} • Budget:{" "}
                <span className="font-medium capitalize">{user.budgetPreference}</span>
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] p-3">
              <p className="font-editorial text-2xl font-semibold">{photos.length}</p>
              <p className="text-xs text-[#847B72]">Uploaded Photos</p>
            </div>
            <div className="rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] p-3">
              <p className="font-editorial text-2xl font-semibold">{savedLooks.length}</p>
              <p className="text-xs text-[#847B72]">Saved Looks</p>
            </div>
            <div className="rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] p-3">
              <p className="font-editorial text-2xl font-semibold">{transformations.length}</p>
              <p className="text-xs text-[#847B72]">Transformations</p>
            </div>
            <div className="rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] p-3">
              <p className="font-editorial text-2xl font-semibold">{skincareRecords.length}</p>
              <p className="text-xs text-[#847B72]">Skincare Logs</p>
            </div>
          </div>
        </div>

        {/* Personal Preferences Snapshot */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold">Personal Preferences</h3>
              <Sliders className="h-4 w-4 text-[#B8955A]" />
            </div>
            <div className="space-y-2 text-xs text-[#5B544D]">
              <div>
                <p className="font-medium text-[#1F1D1B]">Clothing Styles</p>
                <p>{user.preferredClothingStyles.join(", ") || "Not selected"}</p>
              </div>
              <div>
                <p className="font-medium text-[#1F1D1B]">Color Palette</p>
                <p>{user.preferredColors.join(", ") || "Not selected"}</p>
              </div>
              <div>
                <p className="font-medium text-[#1F1D1B]">Skincare Focus</p>
                <p>{user.skincareConcerns.join(", ") || "General maintenance"}</p>
              </div>
            </div>
          </div>
          <Link
            href="/profile"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CFC4B4] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1F1D1B] transition hover:border-[#B57B7B]"
          >
            Edit Profile & Preferences
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Studio Directory */}
      <section className="space-y-3">
        <h2 className="font-editorial text-2xl font-semibold">All Styling Studios</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {STUDIO_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 transition hover:border-[#B8955A]"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] text-[#945B5B]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#1F1D1B]">{card.title}</h3>
                    <p className="mt-0.5 text-xs text-[#5B544D]">{card.desc}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#847B72] transition group-hover:translate-x-0.5 group-hover:text-[#1F1D1B]" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Uploaded Photos & Previous Transformations */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#945B5B]" />
              <h3 className="font-editorial text-xl font-semibold">Uploaded Photographs</h3>
            </div>
            <Link href="/studio/clothing-try-on" className="text-xs font-medium text-[#945B5B] underline">
              Upload new
            </Link>
          </div>
          {photos.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E3DBD0] bg-[#FAF7F2] p-6 text-center text-xs text-[#847B72]">
              No photographs uploaded yet. Upload your portrait or reference images inside any studio to build your quick-select library.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {photos.slice(0, 8).map((p) => (
                <div key={p.id} className="overflow-hidden rounded-xl border border-[#E3DBD0] bg-[#F1EAE0]">
                  <img src={p.dataUrl} alt={p.label} className="aspect-square w-full object-cover" />
                  <p className="truncate px-2 py-1 text-[10px] text-[#5B544D]">{p.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-[#B8955A]" />
              <h3 className="font-editorial text-xl font-semibold">Previous Transformations & Saved</h3>
            </div>
            <Link href="/saved" className="text-xs font-medium text-[#945B5B] underline">
              View all
            </Link>
          </div>
          {savedLooks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E3DBD0] bg-[#FAF7F2] p-6 text-center text-xs text-[#847B72]">
              Your saved outfits, hairstyles, try-ons, and makeovers will appear here once you save a result.
            </p>
          ) : (
            <div className="space-y-2.5">
              {savedLooks.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  href="/saved"
                  className="flex items-center gap-3 rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] p-2.5 transition hover:border-[#B8955A]"
                >
                  {item.resultImageUrl ? (
                    <img
                      src={item.resultImageUrl}
                      alt={item.title}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F1EAE0] text-[#945B5B]">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#1F1D1B]">{item.title}</p>
                    <p className="text-[11px] capitalize text-[#847B72]">
                      {item.category.replace(/-/g, " ")} • {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#945B5B]" />
          <h3 className="font-editorial text-xl font-semibold">Recent Activity</h3>
        </div>
        {activities.length === 0 ? (
          <p className="text-xs text-[#847B72]">No recent activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#E3DBD0]">
            {activities.slice(0, 6).map((act) => (
              <div key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-[#1F1D1B]">{act.action}</span>
                  <span className="text-[#5B544D]"> — {act.detail}</span>
                </div>
                <span className="text-[#847B72]">
                  {act.studio} • {new Date(act.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
