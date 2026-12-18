"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Shirt,
  Sparkles,
  Sun,
  User,
  Wand2,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/client/auth-context";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio/fashion", label: "Fashion Studio", icon: Shirt },
  { href: "/studio/clothing-try-on", label: "Clothing Try-On", icon: Sparkles },
  { href: "/studio/hairstyle", label: "Hairstyle Studio", icon: Scissors },
  { href: "/studio/hairstyle-try-on", label: "Hairstyle Try-On", icon: Wand2 },
  { href: "/studio/skincare", label: "Skincare Studio", icon: Sun },
  { href: "/studio/makeover", label: "Complete Makeover", icon: Sparkles },
  { href: "/saved", label: "Saved & History", icon: Bookmark },
  { href: "/profile", label: "Profile & Settings", icon: User },
];

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/auth/login");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="text-center">
          <p className="font-editorial text-2xl font-semibold text-[#1F1D1B]">StyleSense AI</p>
          <p className="mt-1 text-xs text-[#847B72]">Loading your personal atelier...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-8 shadow-sm">
          <p className="font-editorial text-3xl font-semibold text-[#1F1D1B]">StyleSense AI</p>
          <p className="mt-2 text-sm text-[#5B544D]">
            Sign in or create a free atelier profile to access your personalized studios, virtual try-on history, and saved looks.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/auth/login"
              className="rounded-lg bg-[#1F1D1B] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="rounded-lg border border-[#B57B7B] bg-[#F3E7E7] px-5 py-2.5 text-sm font-medium text-[#7A3F3F] transition hover:bg-[#EAD7D7]"
            >
              Create Account
            </Link>
          </div>
          <Link href="/" className="mt-4 inline-block text-xs text-[#847B72] underline">
            Return to StyleSense Overview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1D1B]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E3DBD0] bg-[#FAF7F2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] p-2 text-[#1F1D1B] lg:hidden"
              aria-label="Toggle studio menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-editorial text-2xl font-semibold tracking-tight text-[#1F1D1B]">
                StyleSense
              </span>
              <span className="text-xs font-semibold tracking-widest text-[#B8955A]">AI</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-full border border-[#E3DBD0] bg-[#FFFDF9] py-1 pl-1.5 pr-3 text-xs font-medium text-[#1F1D1B] transition hover:border-[#B8955A]"
            >
              {user.avatarDataUrl ? (
                <img
                  src={user.avatarDataUrl}
                  alt={user.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F1EAE0] text-[11px] font-semibold text-[#945B5B]">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="hidden sm:inline">{user.name}</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3DBD0] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#5B544D] transition hover:border-[#945B5B] hover:text-[#945B5B]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav className="sticky top-20 space-y-1 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition ${
                    active
                      ? "bg-[#1F1D1B] font-medium text-[#FAF7F2]"
                      : "text-[#5B544D] hover:bg-[#F1EAE0] hover:text-[#1F1D1B]"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-[#B8955A]" : "text-[#945B5B]"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-[#1F1D1B]/40 lg:hidden" onClick={() => setMobileOpen(false)}>
            <nav
              className="h-full w-72 space-y-1 border-r border-[#E3DBD0] bg-[#FFFDF9] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#E3DBD0] pb-3">
                <span className="font-editorial text-xl font-semibold">StyleSense Studios</span>
                <button type="button" onClick={() => setMobileOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition ${
                      active
                        ? "bg-[#1F1D1B] font-medium text-[#FAF7F2]"
                        : "text-[#5B544D] hover:bg-[#F1EAE0]"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? "text-[#B8955A]" : "text-[#945B5B]"}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Studio Canvas */}
        <main className="min-w-0 flex-1 space-y-6">
          <div className="border-b border-[#E3DBD0] pb-4">
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[#1F1D1B] sm:text-4xl">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-[#5B544D]">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
