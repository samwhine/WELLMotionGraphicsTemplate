"use client";

import { useEffect, useRef } from "react";
import { assetStore } from "@/engine/assets";
import { drawPhotoCover } from "@/engine/draw";
import { renderFrame, renderStaticFrame } from "@/engine/engine";
import { RATIOS, type TemplateDef } from "@/engine/types";
import { useFontsReady } from "@/lib/hooks";
import { templateRatio } from "@/lib/template-utils";
import { cn } from "@/lib/utils";

interface TemplateThumbProps {
  template: TemplateDef;
  width?: number;
  className?: string;
  /** Time in seconds; defaults to a moment where the template is fully composed. */
  time?: number;
  /** How the canvas bitmap fits its box. */
  fit?: "cover" | "contain";
}

/** Small live canvas preview for gallery cards (static frame, no loop). */
export function TemplateThumb({ template, width = 480, className, time, fit = "cover" }: TemplateThumbProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fontsReady = useFontsReady();
  const ratio = templateRatio(template);
  const dims = RATIOS[ratio] ?? RATIOS["16:9"];
  const height = Math.max(2, Math.round((width * dims.h) / dims.w));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const params = { ...template.defaults, ratio };
    try {
      if (template.exportKind === "feed") {
        renderStaticFrame(ctx, template, params, 0, width, height, assetStore);
      } else {
        const dur = Math.max(0.6, template.getDuration(params));
        const t = time ?? Math.min(1.7, dur * 0.58);
        renderFrame(ctx, template, params, t, width, height, assetStore);
      }
    } catch {
      // Thumbnail failures must never break the gallery.
    }
  }, [template, ratio, width, height, time, fontsReady]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden="true"
      className={cn("block h-full w-full", fit === "contain" ? "object-contain" : "object-cover", className)}
      data-testid={`thumb-${template.id}`}
    />
  );
}

interface PhotoThumbProps {
  src: string;
  width?: number;
  height?: number;
  className?: string;
  /** Draw a subtle inner border and rounded corners. */
  rounded?: boolean;
}

/** Draws a photo reference (sample or uploaded) into a small canvas. */
export function PhotoThumb({ src, width = 144, height = 96, className, rounded = true }: PhotoThumbProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const img = src ? assetStore.getImage(src) : null;
    if (img) {
      try {
        drawPhotoCover(ctx, img, 0, 0, width, height, { radius: 0 });
      } catch {
        // Ignore broken images.
      }
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(0, 0, width, height);
    }
  }, [src, width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden="true"
      className={cn("block h-full w-full object-cover", rounded && "rounded-lg", className)}
    />
  );
}
