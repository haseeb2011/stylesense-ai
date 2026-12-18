"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/client/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-[#E3DBD0] bg-[#FFFDF9] p-8 shadow-sm">
        <Link href="/" className="inline-flex items-baseline gap-2">
          <span className="font-editorial text-2xl font-semibold text-[#1F1D1B]">StyleSense</span>
          <span className="text-xs font-semibold tracking-widest text-[#B8955A]">AI</span>
        </Link>

        <div className="mt-5">
          <h1 className="font-editorial text-3xl font-semibold text-[#1F1D1B]">Welcome back</h1>
          <p className="mt-1 text-sm text-[#5B544D]">
            Sign in to access your saved looks, uploaded photos, and styling studios.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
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
            <label className="block text-xs font-medium text-[#5B544D]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#B57B7B]"
            />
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
            <span>{submitting ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#5B544D]">
          New to StyleSense AI?{" "}
          <Link href="/auth/register" className="font-semibold text-[#945B5B] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
