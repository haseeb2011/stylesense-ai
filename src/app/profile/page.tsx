"use client";

import React, { useEffect, useState } from "react";
import { Check, KeyRound, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ImageDropzone } from "@/components/ImageDropzone";
import { PREFERENCE_OPTIONS } from "@/data/catalog";
import { useAuth } from "@/lib/client/auth-context";
import { BudgetTier, GenderPresentation, TryOnEngine, UserProfile } from "@/types/stylesense";

function ChipSelector({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (item: string) => {
    if (selected.includes(item)) {
      onChange(selected.filter((x) => x !== item));
    } else {
      onChange([...selected, item]);
    }
  };
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-[#1F1D1B]">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? "border-[#1F1D1B] bg-[#1F1D1B] text-[#FAF7F2]"
                  : "border-[#E3DBD0] bg-[#FAF7F2] text-[#5B544D] hover:border-[#B8955A]"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateProfile, getAiHeaders } = useAuth();
  if (!user) return <AppShell title="Personal Profile & Styling Preferences"><div /></AppShell>;
  return <ProfileEditor key={user.id} user={user} updateProfile={updateProfile} getAiHeaders={getAiHeaders} />;
}

function ProfileEditor({
  user,
  updateProfile,
  getAiHeaders,
}: {
  user: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  getAiHeaders: () => Record<string, string>;
}) {
  const [name, setName] = useState(user.name);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(user.avatarDataUrl || null);
  const [genderPresentation, setGenderPresentation] = useState<GenderPresentation>(user.genderPresentation);
  const [ageRange, setAgeRange] = useState(user.ageRange);
  const [preferredClothingStyles, setPreferredClothingStyles] = useState<string[]>(user.preferredClothingStyles);
  const [preferredHairstyles, setPreferredHairstyles] = useState<string[]>(user.preferredHairstyles);
  const [preferredColors, setPreferredColors] = useState<string[]>(user.preferredColors);
  const [budgetPreference, setBudgetPreference] = useState<BudgetTier>(user.budgetPreference);
  const [occasionPreferences, setOccasionPreferences] = useState<string[]>(user.occasionPreferences);
  const [skincareConcerns, setSkincareConcerns] = useState<string[]>(user.skincareConcerns);
  const [skinTypePreference, setSkinTypePreference] = useState(user.skinTypePreference);
  const [stylingGoals, setStylingGoals] = useState<string[]>(user.stylingGoals);
  const [customGeminiKey, setCustomGeminiKey] = useState(user.customGeminiKey || "");
  const [customHfToken, setCustomHfToken] = useState(user.customHfToken || "");
  const [preferredTryOnEngine, setPreferredTryOnEngine] = useState<TryOnEngine>(
    user.preferredTryOnEngine || "free-gradio"
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{
    geminiConfigured: boolean;
    freeModels?: string[];
    limits?: { clientRpm: number; clientRpd: number };
    rateLimit?: { remainingMinute: number; remainingDay: number };
  } | null>(null);

  useEffect(() => {
    fetch("/api/health", { headers: getAiHeaders() })
      .then((r) => r.json())
      .then((d) => setHealthStatus(d))
      .catch(() => {});
  }, [getAiHeaders, savedNotice]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateProfile({
        name: name.trim() || user.name,
        avatarDataUrl: avatarDataUrl || undefined,
        genderPresentation,
        ageRange,
        preferredClothingStyles,
        preferredHairstyles,
        preferredColors,
        budgetPreference,
        occasionPreferences,
        skincareConcerns,
        skinTypePreference,
        stylingGoals,
        customGeminiKey: customGeminiKey.trim() || undefined,
        customHfToken: customHfToken.trim() || undefined,
        preferredTryOnEngine,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Personal Profile & Styling Preferences"
      subtitle="Every studio adapts to these saved preferences. Update them anytime."
    >
      <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Avatar Upload */}
          <div className="rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-4">
            <ImageDropzone
              label="Profile Photograph"
              hint="Used as your profile avatar and quick portrait across studios."
              value={avatarDataUrl}
              onChange={setAvatarDataUrl}
              presets={[
                { label: "Sample Woman", imageUrl: "/catalog/sample-woman.jpg" },
                { label: "Sample Man", imageUrl: "/catalog/sample-man.jpg" },
              ]}
              compact
            />
          </div>

          {/* Core Identity & Presentation */}
          <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-5 lg:col-span-8">
            <h2 className="font-editorial text-2xl font-semibold">Identity & Foundations</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#F1EAE0] px-3.5 py-2 text-sm text-[#847B72]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">
                  Gender Presentation & Styling Focus
                </label>
                <select
                  value={genderPresentation}
                  onChange={(e) => setGenderPresentation(e.target.value as GenderPresentation)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
                >
                  <option value="all">Balanced (Men & Women)</option>
                  <option value="feminine">Women / Feminine</option>
                  <option value="masculine">Men / Masculine</option>
                  <option value="androgynous">Androgynous / Gender-Fluid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">Age Range</label>
                <select
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
                >
                  {PREFERENCE_OPTIONS.ageRanges.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">Budget Preference</label>
                <select
                  value={budgetPreference}
                  onChange={(e) => setBudgetPreference(e.target.value as BudgetTier)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
                >
                  <option value="budget">Accessible / Budget</option>
                  <option value="mid-range">Mid-Range Contemporary</option>
                  <option value="luxury">Luxury Editorial</option>
                  <option value="bespoke">Bespoke Atelier</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5B544D]">Skin Type Preference</label>
                <select
                  value={skinTypePreference}
                  onChange={(e) => setSkinTypePreference(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FAF7F2] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
                >
                  <option value="Balanced / Normal">Balanced / Normal</option>
                  <option value="Dry / Dehydrated">Dry / Dehydrated</option>
                  <option value="Oily / Shine-Prone">Oily / Shine-Prone</option>
                  <option value="Combination / Balanced">Combination / Balanced</option>
                  <option value="Sensitive / Reactive">Sensitive / Reactive</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-select Style & Beauty Preferences */}
        <div className="space-y-5 rounded-2xl border border-[#E3DBD0] bg-[#FFFDF9] p-6">
          <h2 className="font-editorial text-2xl font-semibold">Style, Hair, Color & Skincare Preferences</h2>
          <ChipSelector
            label="Preferred Clothing Styles"
            options={PREFERENCE_OPTIONS.clothingStyles}
            selected={preferredClothingStyles}
            onChange={setPreferredClothingStyles}
          />
          <ChipSelector
            label="Preferred Hairstyles"
            options={PREFERENCE_OPTIONS.hairstyles}
            selected={preferredHairstyles}
            onChange={setPreferredHairstyles}
          />
          <ChipSelector
            label="Preferred Colors"
            options={PREFERENCE_OPTIONS.colors}
            selected={preferredColors}
            onChange={setPreferredColors}
          />
          <ChipSelector
            label="Occasion Preferences"
            options={PREFERENCE_OPTIONS.occasions}
            selected={occasionPreferences}
            onChange={setOccasionPreferences}
          />
          <ChipSelector
            label="Skincare Concerns"
            options={PREFERENCE_OPTIONS.skincareConcerns}
            selected={skincareConcerns}
            onChange={setSkincareConcerns}
          />
          <ChipSelector
            label="Personal Styling Goals"
            options={PREFERENCE_OPTIONS.stylingGoals}
            selected={stylingGoals}
            onChange={setStylingGoals}
          />
        </div>

        {/* Free-Tier AI Engine & Optional Personal Keys */}
        <div className="space-y-4 rounded-2xl border border-[#E3DBD0] bg-[#F1EAE0] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#945B5B]" />
              <h2 className="font-editorial text-2xl font-semibold">AI Engine & API Keys (Optional)</h2>
            </div>
            {healthStatus && (
              <span className="rounded-full border border-[#CFC4B4] bg-[#FFFDF9] px-3 py-1 text-xs text-[#5B544D]">
                Gemini Free Tier ({healthStatus.freeModels?.[0] || "gemini-3.5-flash-lite"}):{" "}
                {healthStatus.geminiConfigured ? "Active" : "Needs key"} •{" "}
                {healthStatus.rateLimit
                  ? `${healthStatus.rateLimit.remainingMinute}/${healthStatus.limits?.clientRpm || 8} RPM · ${healthStatus.rateLimit.remainingDay}/${healthStatus.limits?.clientRpd || 120} RPD left`
                  : "Rate guard active"}
              </span>
            )}
          </div>
          <p className="text-xs text-[#5B544D]">
            Virtual try-on defaults to the free open-source Gradio engines (IDM-VTON & HairFastGAN). For AI recommendations & skincare analysis, enter a free Google AI Studio key below if the server key is not configured.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">
                Personal Gemini API Key (stored locally)
              </label>
              <input
                type="password"
                value={customGeminiKey}
                onChange={(e) => setCustomGeminiKey(e.target.value)}
                placeholder="AIza..."
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">
                Optional Hugging Face Token (ZeroGPU priority)
              </label>
              <input
                type="password"
                value={customHfToken}
                onChange={(e) => setCustomHfToken(e.target.value)}
                placeholder="hf_..."
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B544D]">Virtual Try-On Engine</label>
              <select
                value={preferredTryOnEngine}
                onChange={(e) => setPreferredTryOnEngine(e.target.value as TryOnEngine)}
                className="mt-1 w-full rounded-xl border border-[#E3DBD0] bg-[#FFFDF9] px-3.5 py-2 text-sm outline-none focus:border-[#B57B7B]"
              >
                <option value="free-gradio">Free Gradio (IDM-VTON & HairFastGAN)</option>
                <option value="gemini-image">Gemini Image Model (requires billed key)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A3F3F]">
              <Check className="h-4 w-4" />
              Preferences saved
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F1D1B] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#3A3531] disabled:opacity-60"
          >
            <Save className="h-4 w-4 text-[#B8955A]" />
            <span>{saving ? "Saving..." : "Save Profile & Preferences"}</span>
          </button>
        </div>
      </form>
    </AppShell>
  );
}
