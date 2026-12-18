import { BudgetTier, GenderPresentation } from "@/types/stylesense";

export interface CatalogOutfitItem {
  id: string;
  title: string;
  presentation: GenderPresentation;
  category: "Tailoring" | "Evening" | "Casual Luxe" | "Smart Business" | "Resort" | "Streetwear";
  style: string;
  occasion: string;
  budget: BudgetTier;
  priceEstimate: string;
  colors: string[];
  imageUrl: string;
  garmentDescription: string;
  pieces: string[];
  fabricNote: string;
  editorialNote: string;
}

export interface CatalogHairstyleItem {
  id: string;
  name: string;
  presentation: "feminine" | "masculine" | "androgynous";
  category: string;
  length: "short" | "medium" | "long";
  texture: "straight" | "wavy" | "curly" | "coily";
  maintenance: "low" | "medium" | "high";
  imageUrl: string;
  summary: string;
  bestFor: string;
  stylingRoutine: string;
}

export const FASHION_CATALOG: CatalogOutfitItem[] = [
  {
    id: "camel-double-blazer",
    title: "The Sculpted Camel Atelier Blazer",
    presentation: "all",
    category: "Tailoring",
    style: "Minimalist Editorial",
    occasion: "Business & Gallery",
    budget: "luxury",
    priceEstimate: "\$380 – \$620",
    colors: ["Camel", "Warm Ivory", "Espresso"],
    imageUrl: "/catalog/garment-blazer.jpg",
    garmentDescription: "camel beige double-breasted tailored wool blazer jacket",
    pieces: [
      "Double-breasted virgin wool blazer with peak lapels",
      "Fine-gauge ivory merino mock-neck knit",
      "Pleated wide-leg wool-blend trousers",
      "Minimalist brushed-gold cuff",
    ],
    fabricNote: "100% brushed Italian virgin wool with cupro lining for clean drape.",
    editorialNote:
      "Balances structured shoulder lines with warm earth tones for effortless authority.",
  },
  {
    id: "dusty-rose-satin-midi",
    title: "Muted Rose Bias-Cut Silk Midi",
    presentation: "feminine",
    category: "Evening",
    style: "Romantic Minimal",
    occasion: "Evening & Celebration",
    budget: "mid-range",
    priceEstimate: "\$165 – \$290",
    colors: ["Muted Rose", "Champagne Gold", "Ivory"],
    imageUrl: "/catalog/garment-rose-dress.jpg",
    garmentDescription: "muted dusty rose satin wrap midi dress",
    pieces: [
      "Bias-cut dusty rose mulberry silk wrap midi dress",
      "Strappy warm-gold leather heeled sandals",
      "Sculptural pearl drop earrings",
    ],
    fabricNote: "Fluid heavy-weight satin crepe that catches warm evening light softly.",
    editorialNote:
      "Designed to flatter natural movement while keeping the palette refined and luminous.",
  },
  {
    id: "ivory-linen-overshirt",
    title: "Riviera Ivory Tailored Overshirt",
    presentation: "masculine",
    category: "Casual Luxe",
    style: "Modern Classic",
    occasion: "Daytime & Travel",
    budget: "mid-range",
    priceEstimate: "\$110 – \$195",
    colors: ["Warm Ivory", "Sand", "Charcoal"],
    imageUrl: "/catalog/garment-linen-overshirt.jpg",
    garmentDescription: "ivory cream tailored linen button-up overshirt",
    pieces: [
      "Heavyweight Belgian linen-cotton chore overshirt",
      "Ribbed bone-white heavyweight tee",
      "Relaxed pleated sand chinos",
      "Suede minimalist loafers",
    ],
    fabricNote: "Breathable slubbed European linen blended for crisp collar structure.",
    editorialNote:
      "An elevated warm-weather layer that bridges relaxed weekend ease and smart dining.",
  },
  {
    id: "charcoal-trench-ensemble",
    title: "Monochrome Charcoal & Ivory Set",
    presentation: "all",
    category: "Smart Business",
    style: "Architectural Chic",
    occasion: "Work & City",
    budget: "budget",
    priceEstimate: "\$85 – \$145",
    colors: ["Charcoal", "Ivory", "Soft Beige"],
    imageUrl: "/catalog/garment-charcoal-set.jpg",
    garmentDescription: "tailored charcoal grey wool blazer layered over crisp ivory poplin shirt",
    pieces: [
      "Structured neutral blazer over crisp poplin shirt",
      "High-rise tailored ankle trousers",
      "Clean leather derby or pointed loafer",
    ],
    fabricNote: "Crease-resistant structured twill designed for full-day comfort.",
    editorialNote:
      "High-contrast charcoal against warm ivory creates instant visual polish at accessible prices.",
  },
];

export const HAIRSTYLE_CATALOG: CatalogHairstyleItem[] = [
  {
    id: "french-chin-bob",
    name: "Textured French Bob",
    presentation: "feminine",
    category: "Bobs & Crops",
    length: "short",
    texture: "wavy",
    maintenance: "low",
    imageUrl: "/catalog/hair-french-bob.jpg",
    summary: "Jaw-grazing Parisian bob with soft wispy movement and subtle crown lift.",
    bestFor: "Oval, heart, and square face proportions seeking effortless polish.",
    stylingRoutine: "Air-dry with lightweight sea-salt mist or quick 5-minute round brush finish.",
  },
  {
    id: "modern-textured-crop",
    name: "Modern Textured Crop & Taper",
    presentation: "masculine",
    category: "Tailored Crops",
    length: "short",
    texture: "straight",
    maintenance: "low",
    imageUrl: "/catalog/hair-textured-crop.jpg",
    summary: "Clean tapered temples paired with choppy layered crown texture and natural fringe.",
    bestFor: "Oval, diamond, and round faces wanting clean definition with minimal styling time.",
    stylingRoutine: "Work a pea-sized matte clay through towel-dried hair and finger-style forward.",
  },
  {
    id: "honey-curtain-waves",
    name: "Layered Waves & Curtain Fringe",
    presentation: "feminine",
    category: "Long Layers",
    length: "long",
    texture: "wavy",
    maintenance: "medium",
    imageUrl: "/catalog/hair-soft-waves.jpg",
    summary: "Face-framing curtain layers cascading into soft, luminous mid-back waves.",
    bestFor: "All face shapes; softens jawlines and highlights cheekbones.",
    stylingRoutine: "Apply thermal protectant, blow-dry fringe away from face, finish with silk oil.",
  },
  {
    id: "classic-swept-waves",
    name: "Swept-Back Medium Flow",
    presentation: "masculine",
    category: "Medium Classic",
    length: "medium",
    texture: "wavy",
    maintenance: "medium",
    imageUrl: "/catalog/hair-swept-waves.jpg",
    summary: "Medium-length natural flow swept gently off the forehead with soft nape tapering.",
    bestFor: "Square, oval, and oblong faces; timeless editorial volume.",
    stylingRoutine: "Apply light curl-defining cream on damp hair and brush back while drying.",
  },
];

export const PREFERENCE_OPTIONS = {
  clothingStyles: [
    "Minimalist Editorial",
    "Classic Tailored",
    "Smart Casual",
    "Romantic Soft",
    "Streetwear Luxe",
    "Monochrome",
    "Resort & Linen",
    "Evening Formal",
  ],
  hairstyles: [
    "Textured Crop",
    "French Bob",
    "Layered Waves",
    "Swept-Back Flow",
    "Sleek Straight",
    "Defined Curls",
    "Tapered Fade",
    "Soft Fringe",
  ],
  colors: [
    "Warm Ivory",
    "Camel & Beige",
    "Charcoal",
    "Muted Rose",
    "Espresso Brown",
    "Sage Olive",
    "Midnight Navy",
    "Champagne Gold",
  ],
  occasions: [
    "Daily Editorial",
    "Office & Business",
    "Evening Dinner",
    "Wedding & Gala",
    "Creative Weekend",
    "Travel & Resort",
  ],
  skincareConcerns: [
    "Dryness & Dehydration",
    "Oiliness & Shine",
    "Uneven Tone",
    "Visible Pores",
    "Fine Lines",
    "Redness & Sensitivity",
    "Occasional Blemishes",
    "Dullness",
  ],
  stylingGoals: [
    "Build a cohesive capsule wardrobe",
    "Discover flattering silhouettes",
    "Test new hairstyles before salon cut",
    "Refine morning skincare consistency",
    "Elevate formal & event dressing",
  ],
  ageRanges: ["18–24", "25–34", "35–44", "45–54", "55+"],
};
