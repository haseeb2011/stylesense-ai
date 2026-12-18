# StyleSense AI

Personal Fashion, Hairstyle & Cosmetic Skincare Atelier built with Next.js App Router, TypeScript, and Tailwind CSS.

**Live App:** https://stylesense-ai-tau.vercel.app

## Features
- **Authentication & Personal Profile**: PBKDF2 + HMAC-SHA256 signed session cookies, editable preferences (presentation, age range, clothing styles, hairstyles, color palette, budget, occasions, skincare concerns, styling goals), and profile photo.
- **Fashion Studio**: Curated wardrobe catalog + free-tier rate-limited Gemini Flash personalized outfit combinations, outfit detail drawers, and one-click try-on launch.
- **Custom Clothing Try-On**: Dual-image virtual try-on (`yisol/IDM-VTON` via `@gradio/client`) supporting single or multiple clothing references, complete outfit combos, before-and-after slider, save, and download.
- **Hairstyle Studio & Custom Hairstyle Try-On**: Men's & women's hairstyle discovery plus facial-identity-preserving hairstyle transfer (`AIRI-Institute/HairFastGAN`).
- **Skincare Studio**: Cosmetic facial observations (explicitly distinguished from medical diagnoses), morning/evening routines, cleanser/moisturizer/sunscreen recommendations, ingredient guide, and progress tracking.
- **Complete Makeover Studio**: Coordinated fashion + hairstyle occasion transformations with multiple variations (skincare displayed separately).
- **Personal Dashboard & Saved Looks**: Unified history, comparison slider, download, and deletion backed by browser IndexedDB.

## Environment Variables
See [`.env.example`](./.env.example).
- `GEMINI_API_KEY` (optional server-side key; users can also set a personal free Google AI Studio key inside Profile & Settings)
- `AUTH_SECRET` (recommended random secret for production cookie signing)
- `HF_TOKEN` (optional Hugging Face token for ZeroGPU queue priority)
