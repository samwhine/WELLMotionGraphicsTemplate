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
      bgPreset: ["#f2f2f7", "#e5e5ea"],
      surface: "#ffffff",
      surface2: "#f2f2f7",
      surfaceSolid: "#ffffff",
      text: "#1c1c1e",
      muted: "#8e8e93",
      accent: acc,
      border: "rgba(60,60,67,0.18)",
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
    bgPreset: ["#000000", "#1c1c1e"],
    surface: "#1c1c1e",
    surface2: "#2c2c2e",
    surfaceSolid: "#1c1c1e",
    text: "#f5f5f7",
    muted: "#8e8e93",
    accent: acc,
    border: "rgba(84,84,88,0.65)",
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
