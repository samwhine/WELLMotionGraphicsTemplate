"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { assetStore } from "@/engine/assets";
import { renderFrame, renderStaticFrame } from "@/engine/engine";
import { ensureFontLoaded } from "@/engine/fonts";
import { photosOf } from "@/engine/schema";
import { RATIOS, type Params, type TemplateDef } from "@/engine/types";
import { useFontsReady } from "@/lib/hooks";
import { templateRatio } from "@/lib/template-utils";
import { cn, formatClock } from "@/lib/utils";
import { useEditorStore } from "@/state/editorStore";
import { useUiStore } from "@/state/uiStore";

const PREVIEW_MAX_SIDE = 960;

export function previewSize(template: TemplateDef, params: Params): { w: number; h: number } {
  const ratio = templateRatio(template, params);
  const dims = RATIOS[ratio] ?? RATIOS["16:9"];
  const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(dims.w, dims.h));
  return { w: Math.max(2, Math.round(dims.w * scale)), h: Math.max(2, Math.round(dims.h * scale)) };
}

function PlaybackBar({ template, params }: { template: TemplateDef; params: Params }) {
  const time = useEditorStore((s) => s.time);
  const playing = useEditorStore((s) => s.playing);
  const setTime = useEditorStore((s) => s.setTime);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const isFeed = template.exportKind === "feed";

  if (isFeed) {
    const slides = Math.max(1, Math.min(10, photosOf(params).slice(0, 10).length));
    const active = Math.max(0, Math.min(slides - 1, Math.round(typeof params.activeSlide === "number" ? params.activeSlide : 0)));
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3" data-testid="feed-playback-note">
        <div className="flex items-center gap-2">
          {Array.from({ length: slides }, (_, i) => (
            <span
              key={i}
              className={cn("h-2 rounded-full transition-all", i === active ? "w-6 bg-accent" : "w-2 bg-fill")}
            />
          ))}
          <span className="ml-1 text-[13px] font-medium text-label">
            Slide {active + 1} of {slides}
          </span>
        </div>
        <span className="text-[12px] text-label-2">
          Preview per slide. Change &ldquo;Preview slide&rdquo; in the Control panel. Export includes every slide.
        </span>
      </div>
    );
  }

  const dur = Math.max(0.5, template.getDuration(params));
  const shown = Math.max(0, Math.min(time, dur));
  const toggle = () => {
    const s = useEditorStore.getState();
    if (!s.playing && s.time >= dur - 0.02) s.setTime(0);
    s.togglePlaying();
  };
  return (
    <div className="mt-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="btn btn-primary h-11 w-11 flex-none rounded-full p-0 shadow-sm"
          onClick={toggle}
          aria-label={playing ? "Pause animation" : "Play animation"}
          data-testid="play-toggle"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon h-11 w-11 flex-none rounded-full p-0"
          onClick={() => setTime(0)}
          aria-label="Back to the beginning"
          data-testid="play-restart"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <input
          type="range"
          className="range min-w-0 flex-1"
          min={0}
          max={dur}
          step={0.01}
          value={shown}
          aria-label="Animation time position"
          data-testid="time-slider"
          onPointerDown={() => setPlaying(false)}
          onChange={(e) => {
            setPlaying(false);
            setTime(Number(e.target.value));
          }}
        />
        <span className="flex-none text-[13px] tabular-nums text-label" data-testid="editor-time">
          {formatClock(shown, true)} <span className="text-label-2">/ {formatClock(dur, true)}</span>
        </span>
      </div>
    </div>
  );
}

export function TemplateStage({ template, params }: { template: TemplateDef; params: Params }) {
  const fontsReady = useFontsReady();
  const fontId = useEditorStore((s) => s.fontId);
  const [fontRevision, setFontRevision] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    void ensureFontLoaded(fontId).then(() => {
      if (!cancelled) setFontRevision((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [fontId]);

  useEffect(() => {
    if (!fontsReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let last = performance.now();
    let lastParams: Params | null = null;
    let lastTime = -1;
    let lastW = 0;
    let lastH = 0;
    let lastTpl = "";
    let lastFont = "\u0000";
    let lastErrorParams: Params | null = null;

    const tick = (now: number) => {
      const s = useEditorStore.getState();
      const tpl = s.templateId === template.id ? template : undefined;
      if (tpl) {
        const isFeed = tpl.exportKind === "feed";
        const dur = Math.max(0.5, tpl.getDuration(s.params));
        let t = s.time;
        if (s.playing && !isFeed) {
          const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
          t = s.time + dt;
          if (t >= dur) t = 0;
          useEditorStore.setState({ time: t });
        } else if (t > dur) {
          t = dur;
        }
        const { w, h } = previewSize(tpl, s.params);
        const fontIdNow = s.fontId;
        const changed =
          s.params !== lastParams ||
          t !== lastTime ||
          w !== lastW ||
          h !== lastH ||
          tpl.id !== lastTpl ||
          fontIdNow !== lastFont;
        if (changed) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            try {
              if (isFeed) renderStaticFrame(ctx, tpl, s.params, dur, w, h, assetStore, { fontId: fontIdNow });
              else renderFrame(ctx, tpl, s.params, t, w, h, assetStore, { fontId: fontIdNow });
            } catch (err) {
              if (lastErrorParams !== s.params) {
                lastErrorParams = s.params;
                useUiStore
                  .getState()
                  .showToast(`Gagal merender pratinjau: ${err instanceof Error ? err.message : "unknown error"}`, "error");
              }
            }
          }
          lastParams = s.params;
          lastTime = t;
          lastW = w;
          lastH = h;
          lastTpl = tpl.id;
          lastFont = fontIdNow;
        }
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fontsReady, template, fontRevision]);

  return (
    <section className="panel overflow-hidden p-3 sm:p-4" aria-label="Template preview">
      <div className="stage-bg relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-[16px] border border-separator p-3 sm:p-5">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="checkerboard block h-auto max-h-[62vh] w-auto max-w-full rounded-[12px] shadow-[0_18px_46px_-20px_rgba(0,0,0,0.45)] ring-1 ring-separator"
          data-testid="stage-canvas"
          aria-label={`Pratinjau ${template.name}`}
        />
      </div>
      <PlaybackBar template={template} params={params} />
    </section>
  );
}
