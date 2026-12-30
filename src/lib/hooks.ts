"use client";

import { useEffect, useState } from "react";

/** Resolves true once Inter Variable + Noto Color Emoji are loaded so canvas text measures correctly. */
export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await Promise.all([
          document.fonts.load('500 16px "Inter Variable"'),
          document.fonts.load('700 16px "Inter Variable"'),
          document.fonts.load('800 16px "Inter Variable"'),
          document.fonts.load('400 24px "Noto Color Emoji"'),
        ]);
      } catch {
        // Fall through: still wait for whatever fonts the browser has.
      }
      try {
        await document.fonts.ready;
      } catch {
        // Ignore.
      }
      if (!cancelled) setReady(true);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}
