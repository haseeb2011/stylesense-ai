export type GenderPresentation = "feminine" | "masculine" | "androgynous" | "all";
export type BudgetTier = "budget" | "mid-range" | "luxury" | "bespoke";
export type TryOnEngine = "free-gradio" | "gemini-image";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarDataUrl?: string;
  genderPresentation: GenderPresentation;
  ageRange: string;
  preferredClothingStyles: string[];
  preferredHairstyles: string[];
  preferredColors: string[];
  budgetPreference: BudgetTier;
  occasionPreferences: string[];
  skincareConcerns: string[];
  skinTypePreference: string;
  stylingGoals: string[];
  customGeminiKey?: string;
  customHfToken?: string;
  preferredTryOnEngine: TryOnEngine;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAccountRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  passwordSalt: string;
  profile: UserProfile;
}

export type PhotoKind = "portrait" | "clothing" | "hairstyle" | "skincare";

export interface UploadedPhoto {
  id: string;
  userId: string;
  kind: PhotoKind;
  label: string;
  dataUrl: string;
  width?: number;
  height?: number;
  createdAt: string;
}

export type SavedCategory =
  | "fashion"
  | "hairstyle"
  | "clothing-try-on"
  | "hairstyle-try-on"
  | "makeover"
  | "skincare";

export interface SavedLookItem {
  id: string;
  userId: string;
  category: SavedCategory;
  title: string;
  subtitle?: string;
  occasion?: string;
  budget?: string;
  originalImageUrl?: string;
  referenceImageUrl?: string;
  referenceImages?: string[];
  resultImageUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface SkincareProductItem {
  step: string;
  productType: string;
  name: string;
  keyIngredients: string[];
  whyItFits: string;
  estimatedPrice: string;
}

export interface SkincareAnalysisRecord {
  id: string;
  userId: string;
  photoDataUrl?: string;
  concerns: string[];
  skinTypePreference: string;
  budget: BudgetTier;
  disclaimer: string;
  cosmeticObservations: string[];
  morningRoutine: SkincareProductItem[];
  eveningRoutine: SkincareProductItem[];
  cleanserRecommendation: SkincareProductItem;
  moisturizerRecommendation: SkincareProductItem;
  sunscreenRecommendation: SkincareProductItem;
  ingredientGlossary: { ingredient: string; benefit: string; caution: string }[];
  progressNote?: string;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  userId: string;
  studio: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface FashionOutfitRecommendation {
  id: string;
  title: string;
  category: string;
  style: string;
  occasion: string;
  budgetTier: string;
  palette: string[];
  summary: string;
  pieces: { slot: string; item: string; fabric: string; color: string; fitNotes: string }[];
  stylingNotes: string;
  footwearAndAccessories: string;
}

export interface HairstyleRecommendation {
  id: string;
  name: string;
  forPresentation: string;
  length: "short" | "medium" | "long";
  texture: "straight" | "wavy" | "curly" | "coily";
  maintenance: "low" | "medium" | "high";
  faceShapeNotes: string;
  stylingInstructions: string;
  productTip: string;
  colorSuggestion: string;
}
