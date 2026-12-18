"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Layers,
  Scissors,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sun,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/lib/client/auth-context";

const STUDIO_INTROS = [
  {
    title: "Fashion Studio",
    href: "/studio/fashion",
    icon: Shirt,
    description:
      "Explore tailored outfit combinations across categories, occasions, budgets, and palettes shaped around your proportions.",
    tag: "Wardrobe Curation",
  },
  {
    title: "Custom Clothing Try-On",
    href: "/studio/clothing-try-on",
    icon: Layers,
    description:
      "Upload your portrait and any garment reference — jackets, dresses, shirts, or complete multi-piece outfits — and preview them on yourself.",
    tag: "Dual-Image Try-On",
  },
  {
    title: "Hairstyle Studio",
    href: "/studio/hairstyle",
    icon: Scissors,
    description:
      "Browse men's and women's editorial cuts filtered by length, texture, and maintenance, matched to your facial geometry.",
    tag: "Men & Women",
  },
  {
    title: "Custom Hairstyle Try-On",
    href: "/studio/hairstyle-try-on",
    icon: Wand2,
    description:
      "Upload your photo alongside any hairstyle reference to transfer hair shape and tone while preserving your natural facial identity.",
    tag: "Identity Preserved",
  },
  {
    title: "Skincare Studio",
    href: "/studio/skincare",
    icon: Sun,
    description:
      "Receive cosmetic facial observations, morning & evening routines, ingredient breakdowns, and product guides matched to your budget.",
    tag: "Cosmetic Guidance",
  },
  {
    title: "Complete Makeover Studio",
    href: "/studio/makeover",
    icon: Sparkles,
    description:
      "Coordinate clothing and hairstyle transformations in one occasion-driven preview with multiple variations and before-after comparison.",
    tag: "Flagship Experience",
  },
];

const GALLERY_PREVIEWS = [
  {
    src: "/catalog/garment-blazer.jpg",
    title: "Tailored Camel Atelier Blazer",
    caption: "Clothing Reference • Virtual Try-On Ready",
  },
  {
    src: "/catalog/hair-french-bob.jpg",
    title: "Textured French Bob",
    caption: "Women's Hairstyle Reference • Low Maintenance",
  },
  {
    src: "/catalog/garment-rose-dress.jpg",
    title: "Muted Rose Bias Silk Midi",
    caption: "Evening Capsule • Fashion Studio",
  },
  {
    src: "/catalog/hair-textured-crop.jpg",
    title: "Modern Textured Crop",
    caption: "Men's Hairstyle Reference • Tapered Sides",
  },
  {
    src: "/catalog/garment-linen-overshirt.jpg",
    title: "Riviera Ivory Linen Overshirt",
    caption: "Smart Casual • Menswear & Unisex",
  },
  {
    src: "/catalog/hair-swept-waves.jpg",
    title: "Swept-Back Medium Flow",
    caption: "Editorial Grooming • Natural Volume",
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1D1B]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E3DBD0] bg-[#FAF7F2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-editorial text-2xl font-semibold tracking-tight">StyleSense</span>
            <span className="text-xs font-semibold tracking-widest text-[#B8955A]">AI</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#5B544D] md:flex">
            <a href="#studios" className="transition hover:text-[#1F1D1B]">
              Studios
            </a>
            <a href="#how-it-works" className="transition hover:text-[#1F1D1B]">
              How It Works
            </a>
            <a href="#gallery" className="transition hover:text-[#1F1D1B]">
              Preview Gallery
            </a>
            <a href="#highlights" className="transition hover:text-[#1F1D1B]">
              Highlights
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1D1B] px-4 py-2 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-4 py-2 text-sm font-medium text-[#1F1D1B] transition hover:border-[#B8955A]"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className="rounded-lg bg-[#1F1D1B] px-4 py-2 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-12 sm:px-8 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E3DBD0] bg-[#F1EAE0] px-3.5 py-1 text-xs font-medium text-[#5B544D]">
              <Sparkles className="h-3.5 w-3.5 text-[#B8955A]" />
              Personal Fashion, Hairstyle & Skincare Atelier
            </div>
            <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-tight text-[#1F1D1B] sm:text-5xl lg:text-6xl">
              Try every silhouette, haircut, and routine on yourself first.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#5B544D]">
              StyleSense AI brings personal wardrobe curation, dual-image custom clothing try-on, identity-preserving hairstyle previews, and non-medical skincare guidance into one calm editorial platform for both men and women.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={user ? "/dashboard" : "/auth/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F1D1B] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
              >
                {user ? "Enter Personal Studio" : "Get Started Free"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={user ? "/studio/clothing-try-on" : "/auth/login"}
                className="inline-flex items-center gap-2 rounded-xl border border-[#B57B7B] bg-[#F3E7E7] px-6 py-3 text-sm font-medium text-[#7A3F3F] transition hover:bg-[#EAD7D7]"
              >
                Try Custom Clothing Try-On
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-[#E3DBD0] pt-6 text-xs text-[#5B544D]">
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#1F1D1B]">6 Studios</p>
                <p>Integrated styling & beauty</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#1F1D1B]">2-Image</p>
                <p>Exact reference try-on</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#1F1D1B]">100% Honest</p>
                <p>Real AI & live comparisons</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#E3DBD0] bg-[#F1EAE0] p-3 shadow-sm">
              <img
                src="/catalog/hero-editorial.jpg"
                alt="StyleSense AI editorial fashion showcase for women and men"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs text-[#5B544D]">
                <span>Curated for Women & Men • Warm Editorial Atelier</span>
                <span className="font-medium text-[#945B5B]">Real Virtual Try-On + Gemini Vision</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Introductions */}
      <section id="studios" className="border-y border-[#E3DBD0] bg-[#F1EAE0]/65 py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-[#945B5B]">THE SIX STUDIOS</p>
            <h2 className="font-editorial text-3xl font-semibold sm:text-4xl">
              Every aspect of your personal style, thoughtfully connected.
            </h2>
            <p className="text-sm text-[#5B544D]">
              Start from your saved profile preferences or jump directly into a specialized studio with your own reference photos.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {STUDIO_INTROS.map((studio) => {
              const Icon = studio.icon;
              return (
                <Link
                  key={studio.title}
                  href={user ? studio.href : "/auth/register"}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6 transition hover:border-[#B8955A]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] text-[#945B5B]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-[#E3DBD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#5B544D]">
                        {studio.tag}
                      </span>
                    </div>
                    <h3 className="mt-5 font-editorial text-2xl font-semibold text-[#1F1D1B]">
                      {studio.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B544D]">{studio.description}</p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#945B5B] transition group-hover:translate-x-0.5">
                    <span>Open studio</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#B8955A]">HOW IT WORKS</p>
          <h2 className="font-editorial text-3xl font-semibold sm:text-4xl">
            From your photograph to side-by-side transformation.
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6">
            <span className="font-editorial text-3xl font-semibold text-[#B8955A]">01</span>
            <h3 className="mt-2 text-base font-semibold">Set Preferences & Portrait</h3>
            <p className="mt-1.5 text-sm text-[#5B544D]">
              Create your profile with presentation, budget, color palette, hair texture, and skincare concerns — editable anytime.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6">
            <span className="font-editorial text-3xl font-semibold text-[#B8955A]">02</span>
            <h3 className="mt-2 text-base font-semibold">Upload Reference Photos</h3>
            <p className="mt-1.5 text-sm text-[#5B544D]">
              Pair your portrait with your own garment or hairstyle reference photo (or choose from our curated editorial library).
            </p>
          </div>
          <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6">
            <span className="font-editorial text-3xl font-semibold text-[#B8955A]">03</span>
            <h3 className="mt-2 text-base font-semibold">Compare, Save & Download</h3>
            <p className="mt-1.5 text-sm text-[#5B544D]">
              Inspect before-and-after sliders, generate look variations, save to your personal library, and download high-res previews.
            </p>
          </div>
        </div>
      </section>

      {/* Visual Preview Gallery */}
      <section id="gallery" className="border-y border-[#E3DBD0] bg-[#F1EAE0]/55 py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#945B5B]">VISUAL PREVIEW GALLERY</p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold sm:text-4xl">
                Curated garments & hairstyle references ready to try on.
              </h2>
            </div>
            <Link
              href={user ? "/studio/makeover" : "/auth/register"}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#945B5B] underline underline-offset-4"
            >
              Launch Complete Makeover Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY_PREVIEWS.map((item) => (
              <div
                key={item.title}
                className="overflow-hidden rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9]"
              >
                <div className="aspect-[4/3] bg-[#F1EAE0]">
                  <img
                    src={item.src}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <p className="font-editorial text-xl font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#847B72]">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights + CTA */}
      <section id="highlights" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-8 rounded-3xl border border-[#E3DBD0] bg-[#FFFDF9] p-8 lg:grid-cols-12 lg:p-10">
          <div className="space-y-4 lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-[#B8955A]">WHY STYLESENSE AI</p>
            <h2 className="font-editorial text-3xl font-semibold sm:text-4xl">
              Built for authenticity, clarity, and real visual control.
            </h2>
            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              {[
                "Exact uploaded garment & hairstyle references used",
                "Facial identity preservation across hair previews",
                "Before-and-after slider & side-by-side comparison",
                "Cosmetic skincare clearly separated from medical advice",
                "Complete Fashion + Hair makeovers with variations",
                "Personal dashboard, history, save & download controls",
              ].map((feat) => (
                <div key={feat} className="flex items-start gap-2.5 text-sm text-[#5B544D]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#945B5B]" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E3DBD0] bg-[#F1EAE0] p-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3F3F]">
                <ShieldCheck className="h-4 w-4" />
                <span>Private Personal Atelier</span>
              </div>
              <h3 className="font-editorial text-2xl font-semibold">
                Ready to curate your next look?
              </h3>
              <p className="text-sm text-[#5B544D]">
                Create your StyleSense profile in seconds and explore every studio with your own photographs.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={user ? "/dashboard" : "/auth/register"}
                className="flex-1 rounded-xl bg-[#1F1D1B] px-5 py-3 text-center text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
              >
                Get Started
              </Link>
              <Link
                href={user ? "/saved" : "/auth/login"}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFC4B4] bg-[#FFFDF9] px-5 py-3 text-sm font-medium text-[#1F1D1B] transition hover:border-[#B8955A]"
              >
                <Bookmark className="h-4 w-4 text-[#B57B7B]" />
                {user ? "Saved Looks" : "Sign In"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E3DBD0] bg-[#F1EAE0]/70 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-editorial text-xl font-semibold">StyleSense AI</p>
            <p className="mt-0.5 text-xs text-[#847B72]">
              Personal Fashion, Hairstyle & Cosmetic Skincare Studio for Men & Women.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-[#5B544D]">
            <Link href="/studio/fashion" className="hover:text-[#1F1D1B]">
              Fashion Studio
            </Link>
            <Link href="/studio/clothing-try-on" className="hover:text-[#1F1D1B]">
              Clothing Try-On
            </Link>
            <Link href="/studio/hairstyle" className="hover:text-[#1F1D1B]">
              Hairstyle Studio
            </Link>
            <Link href="/studio/hairstyle-try-on" className="hover:text-[#1F1D1B]">
              Hairstyle Try-On
            </Link>
            <Link href="/studio/skincare" className="hover:text-[#1F1D1B]">
              Skincare Studio
            </Link>
            <Link href="/studio/makeover" className="hover:text-[#1F1D1B]">
              Makeover Studio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
