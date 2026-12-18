"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/client/auth-context";
import { BudgetTier, GenderPresentation } from "@/types/stylesense";
import { PREFERENCE_OPTIONS } from "@/data/catalog";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [genderPresentation, setGenderPresentation] = useState<GenderPresentation>("all");
  const [ageRange, setAgeRange] = useState("25–34");
  const [budgetPreference, setBudgetPreference] = useState<BudgetTier>("mid-range");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        name,
        email,
        password,
        profilePatch: {
          genderPresentation,
          ageRange,
          budgetPreference,
        },
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-[#E3DBD0] bg-[#FFFDF9] p-8 shadow-sm">
        <Link href="/" className="inline-flex items-baseline gap-2">
          <span className="font-editorial text-2xl font-semibold text-[#1F1D1B]">StyleSense</span>
          <span className="text-xs font-semibold tracking-widest text-[#B8955A]">AI</span>
        </Link>

        <div className="mt-5">
          <h1 className="font-editorial text-3xl font-semibold text-[#1F1D1B]">
            Create your atelier profile
          </h1>
          <p className="mt-1 text-sm text-[#5B544D]">
            Personalize your fashion, hairstyle, and skincare experience. All preferences remain editable later.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Age Range</label>
              <select
                value={ageRange}
                onChange={(e) => setAgeRange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
              >
                {PREFERENCE_OPTIONS.ageRanges.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5B544D]">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5B544D]">Password (min 6 characters)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Style Presentation</label>
              <select
                value={genderPresentation}
                onChange={(e) => setGenderPresentation(e.target.value as GenderPresentation)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
              >
                <option value="all">Balanced (Men & Women)</option>
                <option value="feminine">Women / Feminine</option>
                <option value="masculine">Men / Masculine</option>
                <option value="androgynous">Androgynous / Gender-Fluid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Budget Preference</label>
              <select
                value={budgetPreference}
                onChange={(e) => setBudgetPreference(e.target.value as BudgetTier)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
              >
                <option value="budget">Accessible / Budget</option>
                <option value="mid-range">Mid-Range Contemporary</option>
                <option value="luxury">Luxury Editorial</option>
                <option value="bespoke">Bespoke Atelier</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#945B5B]/40 bg-[#F8ECEC] px-4 py-3 text-xs text-[#7A3F3F]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1D1B] py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-[#B8955A]" />
            <span>{submitting ? "Creating Atelier..." : "Create Account & Enter Studio"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#5B544D]">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-semibold text-[#945B5B] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
