/**
 * Local bundled font choices for the global editor font picker.
 * All families are loaded offline via @fontsource imports in app/layout.tsx.
 * An empty id means "follow the template" (no override).
 */
export type FontCategory = "Sans" | "Serif" | "Display" | "Mono" | "Tulisan";

export interface FontOption {
  id: string;
  label: string;
  /** CSS font-family name as declared by @fontsource. */
  family: string;
  category: FontCategory;
  /** Representative weight used by the picker preview. */
  previewWeight: number;
}

export const FONT_CATEGORIES: FontCategory[] = ["Sans", "Serif", "Display", "Mono", "Tulisan"];

export const FONT_OPTIONS: FontOption[] = [
  { id: "inter", label: "Inter", family: "Inter Variable", category: "Sans", previewWeight: 700 },
  { id: "dm-sans", label: "DM Sans", family: "DM Sans Variable", category: "Sans", previewWeight: 700 },
  { id: "manrope", label: "Manrope", family: "Manrope Variable", category: "Sans", previewWeight: 700 },
  { id: "space-grotesk", label: "Space Grotesk", family: "Space Grotesk Variable", category: "Sans", previewWeight: 700 },
  { id: "plus-jakarta-sans", label: "Plus Jakarta Sans", family: "Plus Jakarta Sans Variable", category: "Sans", previewWeight: 700 },
  { id: "outfit", label: "Outfit", family: "Outfit Variable", category: "Sans", previewWeight: 700 },
  { id: "playfair-display", label: "Playfair Display", family: "Playfair Display Variable", category: "Serif", previewWeight: 700 },
  { id: "lora", label: "Lora", family: "Lora Variable", category: "Serif", previewWeight: 700 },
  { id: "fraunces", label: "Fraunces", family: "Fraunces Variable", category: "Serif", previewWeight: 700 },
  { id: "source-serif-4", label: "Source Serif 4", family: "Source Serif 4 Variable", category: "Serif", previewWeight: 700 },
  { id: "bebas-neue", label: "Bebas Neue", family: "Bebas Neue", category: "Display", previewWeight: 400 },
  { id: "anton", label: "Anton", family: "Anton", category: "Display", previewWeight: 400 },
  { id: "oswald", label: "Oswald", family: "Oswald Variable", category: "Display", previewWeight: 700 },
  { id: "archivo-black", label: "Archivo Black", family: "Archivo Black", category: "Display", previewWeight: 400 },
  { id: "jetbrains-mono", label: "JetBrains Mono", family: "JetBrains Mono Variable", category: "Mono", previewWeight: 700 },
  { id: "space-mono", label: "Space Mono", family: "Space Mono", category: "Mono", previewWeight: 700 },
  { id: "caveat", label: "Caveat", family: "Caveat Variable", category: "Tulisan", previewWeight: 700 },
  { id: "patrick-hand", label: "Patrick Hand", family: "Patrick Hand", category: "Tulisan", previewWeight: 400 },
  { id: "permanent-marker", label: "Permanent Marker", family: "Permanent Marker", category: "Tulisan", previewWeight: 400 },
];

const EMOJI_FALLBACK = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif';

export function fontOption(id: string | null | undefined): FontOption | undefined {
  if (!id) return undefined;
  return FONT_OPTIONS.find((f) => f.id === id);
}

/** Complete canvas font-family stack for a font id, or null for "follow the template". */
export function fontStackFor(id: string | null | undefined): string | null {
  const option = fontOption(id);
  if (!option) return null;
  return `"${option.family}", ${EMOJI_FALLBACK}`;
}

/** CSS font stack for UI previews of a selected font, falling back to the app UI font. */
export function fontCssStack(id: string | null | undefined): string | undefined {
  const option = fontOption(id);
  if (!option) return undefined;
  return `"${option.family}", var(--font-sans)`;
}

/**
 * Waits until a font choice is decoded and ready for canvas drawing.
 * No-op outside the browser (unit tests / SSR).
 */
export async function ensureFontLoaded(id: string | null | undefined): Promise<void> {
  if (typeof document === "undefined" || !fontOption(id)) return;
  const option = fontOption(id);
  if (!option) return;
  const family = `"${option.family}"`;
  try {
    await Promise.all([
      document.fonts.load(`400 16px ${family}`),
      document.fonts.load(`500 16px ${family}`),
      document.fonts.load(`600 16px ${family}`),
      document.fonts.load(`700 16px ${family}`),
      document.fonts.load(`800 16px ${family}`),
      document.fonts.load('400 24px "Noto Color Emoji"'),
    ]);
  } catch {
    // Missing fonts fall back to system fonts; rendering still proceeds.
  }
}
