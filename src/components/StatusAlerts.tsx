"use client";

import React from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";

export function ProcessingBanner({
  active,
  title,
  subtitle,
  elapsedSeconds,
}: {
  active: boolean;
  title: string;
  subtitle?: string;
  elapsedSeconds?: number;
}) {
  if (!active) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[#B8955A]/40 bg-[#F5EFE3] px-5 py-4 text-[#1F1D1B]"
    >
      <div className="flex items-start gap-3">
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#945B5B]" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{title}</p>
            {typeof elapsedSeconds === "number" && (
              <span className="rounded-full border border-[#B8955A]/40 bg-[#FAF7F2] px-2.5 py-0.5 text-xs text-[#5B544D]">
                {elapsedSeconds}s elapsed
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-xs text-[#5B544D]">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

export function ErrorNotice({
  message,
  onRetry,
  actionHref,
  actionLabel,
}: {
  message: string | null;
  onRetry?: () => void;
  actionHref?: string;
  actionLabel?: string;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#945B5B]/40 bg-[#F8ECEC] px-5 py-4 text-[#1F1D1B]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#945B5B]" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-[#7A3F3F]">Operation Could Not Complete</p>
          <p className="mt-1 text-xs leading-relaxed text-[#4F2D2D]">{message}</p>
          {(onRetry || actionHref) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="rounded-lg border border-[#945B5B]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#7A3F3F] transition hover:bg-[#FAF7F2]"
                >
                  Try Again
                </button>
              )}
              {actionHref && actionLabel && (
                <a
                  href={actionHref}
                  className="rounded-lg bg-[#1F1D1B] px-3 py-1.5 text-xs font-medium text-[#FAF7F2] transition hover:bg-[#3A3531]"
                >
                  {actionLabel}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SuccessToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-[#B8955A]/50 bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1F1D1B] shadow-sm"
    >
      <Sparkles className="h-3.5 w-3.5 text-[#B8955A]" />
      <span>{message}</span>
    </div>
  );
}
