import type { Params, StyleMode, Theme } from "./types";

const ACCENT_FALLBACK = "#0a84ff";

export function styleMode(value: unknown): StyleMode {
  return value === "light" || value === "glass" ? value : "dark";
}

export function resolveTheme(mode: StyleMode, accent: string | undefined): Theme {
  const acc = accent && accent.trim() ? accent : ACCENT_FALLBACK;
  if (mode === "light") {
    return {
      mode,
      bgPreset: ["#f7f7f9", "#e6e9ef"],
      surface: "#ffffff",
      surface2: "#e9e9ee",
      surfaceSolid: "#ffffff",
      text: "#1d1d1f",
      muted: "#6e6e73",
      accent: acc,
      border: "rgba(0,0,0,0.08)",
      isGlass: false,
      dark: false,
    };
  }
  if (mode === "glass") {
    return {
      mode,
      bgPreset: ["#c9d3e4", "#8fa2c0"],
      surface: "rgba(22,24,32,0.52)",
      surface2: "rgba(255,255,255,0.16)",
      surfaceSolid: "rgba(22,24,32,0.82)",
      text: "#ffffff",
      muted: "rgba(255,255,255,0.74)",
      accent: acc,
      border: "rgba(255,255,255,0.30)",
      isGlass: true,
      dark: true,
    };
  }
  return {
    mode: "dark",
    bgPreset: ["#0a0b10", "#171b26"],
    surface: "#1c1c1f",
    surface2: "#2b2b30",
    surfaceSolid: "#1c1c1f",
    text: "#f5f5f7",
    muted: "#9a9aa3",
    accent: acc,
    border: "rgba(255,255,255,0.10)",
    isGlass: false,
    dark: true,
  };
}

export function themeFor(params: Params): Theme {
  return resolveTheme(styleMode(params.style), typeof params.accent === "string" ? params.accent : undefined);
}

/** Text colour: explicit `color` param, or theme text when empty. */
export function textColor(params: Params, theme: Theme): string {
  const c = params.color;
  return typeof c === "string" && c.trim() ? c : theme.text;
}
