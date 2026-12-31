"use client";

import { Copy, Plus, Scissors, Trash2, X } from "lucide-react";
import { clamp, EASING_OPTIONS, type EasingName } from "@/engine/easing";
import { ALL_EFFECTS, ENTER_EXIT } from "@/engine/schema";
import { SPRING_OPTIONS } from "@/engine/spring";
import { clipTransformAt, findClip, type StudioClip, type StudioProject } from "@/engine/timeline";
import { useStudioStore } from "@/state/studioStore";
import { formatClock } from "@/lib/utils";
import { NumberInput, SwitchButton } from "../FieldControl";

const EASING_CHOICES: { value: EasingName; label: string }[] = [{ value: "spring", label: "Spring" }, ...EASING_OPTIONS];

/** Effects the Studio layer compositor actually renders on clips. */
const STUDIO_CLIP_EFFECTS = [
  "glass",
  "glow",
  "shadow",
  "grain",
  "vignette",
  "motion-blur",
  "gradient-sweep",
  "light-sweep",
  "sparkle",
  "confetti",
];

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-label-2">{children}</h4>
      {right}
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  testId,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  testId: string;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="field-label !mb-1">
        <span>{label}</span>
        <span className="font-mono text-[11px] text-accent-text">{display}</span>
      </div>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={clamp(value, min, max)}
        aria-label={label}
        data-testid={testId}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function StudioInspector({ project }: { project: StudioProject }) {
  const selectedClipId = useStudioStore((s) => s.selectedClipId);
  const assets = useStudioStore((s) => s.assets);
  const time = useStudioStore((s) => s.time);
  const loc = selectedClipId ? findClip(project, selectedClipId) : null;

  if (!loc) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center" data-testid="inspector-empty">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-separator bg-fill-2 text-label-2">
          <Scissors className="h-5 w-5" />
        </div>
        <div className="text-sm font-semibold text-label">There are no selected clips yet</div>
        <p className="max-w-xs text-xs leading-relaxed text-label-2">
          Click a clip in the timeline to adjust position, scale, rotation, opacity, keyframes, in/out transitions, effects, volume, and text.
        </p>
      </div>
    );
  }

  const clip: StudioClip = loc.clip;
  const trackLocked = loc.track.locked;
  const asset = clip.assetId ? assets.find((a) => a.id === clip.assetId) : undefined;
  const local = clamp(time - clip.start, 0, clip.duration);
  const tr = clipTransformAt(clip, local);
  const setTransform = (patch: Partial<{ x: number; y: number; scale: number; rotation: number; opacity: number }>, field: string) => {
    useStudioStore.getState().setClipTransform(clip.id, patch, `insp:${field}:${clip.id}`);
  };
  const setProps = (patch: Partial<StudioClip>, field: string) => {
    useStudioStore.getState().setClipProps(clip.id, patch, `insp:${field}:${clip.id}`);
  };
  const sortedKfs = [...clip.keyframes].sort((a, b) => a.time - b.time);
  const hasKf = sortedKfs.length > 0;
  const fxList = Array.isArray(clip.effects) ? clip.effects : [];

  return (
    <div className="scroll-thin h-full space-y-3 overflow-y-auto p-3" data-testid="studio-inspector" data-clip-id={clip.id} data-kind={clip.kind}>
      {trackLocked ? (
        <div className="rounded-xl border border-orange/30 bg-orange/10 px-3 py-2 text-[11px] leading-relaxed text-orange-text">
          This track is locked. Unlock it in the timeline header to edit clips.
        </div>
      ) : null}

      {/* Header */}
      <div className="panel-soft p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="rounded-full border border-accent bg-tint px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-text">
            {clip.kind === "template" ? "Template" : clip.kind === "video" ? "Video" : clip.kind === "image" ? "Gambar" : clip.kind === "audio" ? "Audio" : "Teks"}
          </span>
          <span className="font-mono text-[11px] text-label-2" data-testid="insp-time-info">
            {formatClock(clip.start, true)} – {formatClock(clip.start + clip.duration, true)}
          </span>
        </div>
        <input
          type="text"
          className="input input-sm"
          value={clip.name}
          aria-label="Clip name"
          data-testid="insp-name"
          onChange={(e) => setProps({ name: e.target.value }, "name")}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => useStudioStore.getState().duplicateClip(clip.id)}
            data-testid="insp-duplicate"
          >
            <Copy className="h-3.5 w-3.5" />
            Duplikat
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => useStudioStore.getState().splitAt(clip.id, time)}
            data-testid="insp-split"
          >
            <Scissors className="h-3.5 w-3.5" />
            Split
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => useStudioStore.getState().deleteClip(clip.id)}
            data-testid="insp-delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Content-specific */}
      {clip.kind === "text" ? (
        <div className="panel-soft space-y-3 p-3">
          <SectionTitle>Teks</SectionTitle>
          <textarea
            className="input"
            rows={3}
            value={clip.text ?? ""}
            placeholder="Write text here…"
            aria-label="Body text"
            data-testid="insp-text"
            onChange={(e) => setProps({ text: e.target.value }, "text")}
          />
          <SliderRow
            label="Font size"
            value={clip.fontSize ?? 84}
            min={20}
            max={240}
            step={1}
            testId="insp-fontSize"
            display={`${Math.round(clip.fontSize ?? 84)} px`}
            onChange={(v) => setProps({ fontSize: v }, "fontSize")}
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-label-2">Ketebalan</span>
              <select
                className="input input-sm"
                value={String(clip.fontWeight ?? 700)}
                aria-label="Ketebalan font"
                data-testid="insp-weight"
                onChange={(e) => setProps({ fontWeight: Number(e.target.value) }, "weight")}
              >
                {[400, 500, 600, 700, 800, 900].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-label-2">Text color</span>
              <input
                type="color"
                className="swatch !h-8 !w-full"
                value={clip.color && /^#[0-9a-fA-F]{6}$/.test(clip.color) ? clip.color : "#ffffff"}
                aria-label="Text color"
                data-testid="insp-color"
                onChange={(e) => setProps({ color: e.target.value }, "color")}
              />
            </label>
          </div>
          <div className="flex items-end gap-2">
            <label className="block min-w-0 flex-1">
              <span className="mb-1 block text-[11px] font-medium text-label-2">Text background (hex, blank = transparent)</span>
              <input
                type="text"
                className="input input-sm font-mono text-xs"
                value={clip.background ?? ""}
                placeholder="contoh: #0a84ff"
                aria-label="Text background"
                data-testid="insp-textbg"
                onChange={(e) => setProps({ background: e.target.value }, "textbg")}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setProps({ background: "" }, "textbg")}
              data-testid="insp-textbg-clear"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {clip.kind === "image" ? (
        <div className="panel-soft p-3">
          <SectionTitle>Gambar</SectionTitle>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Adjustments in the frame</span>
            <select
              className="input input-sm"
              value={clip.fit ?? "cover"}
              data-testid="insp-fit"
              onChange={(e) => setProps({ fit: e.target.value === "contain" ? "contain" : "cover" }, "fit")}
            >
              <option value="cover">Cover (penuhi bingkai)</option>
              <option value="contain">Contain (load in the middle)</option>
            </select>
          </label>
        </div>
      ) : null}

      {clip.kind === "template" ? (
        <div className="rounded-xl border border-separator bg-fill-2 px-3 py-2 text-[11px] leading-relaxed text-label-2">
          The template&apos;s text, photo, and color parameters are stored on this clip. To change them, open the template in the gallery, then return to Studio.
        </div>
      ) : null}

      {/* Timing */}
      <div className="panel-soft p-3">
        <SectionTitle>Clip tempo</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Start (sec)</span>
            <NumberInput
              value={r2(clip.start)}
              min={0}
              max={180}
              step={0.05}
              testId="insp-start"
              ariaLabel="Clip start time"
              className="input-sm"
              onCommit={(v) => useStudioStore.getState().moveClip(clip.id, v, `insp:start:${clip.id}`)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Duration (sec)</span>
            <NumberInput
              value={r2(clip.duration)}
              min={0.1}
              max={180}
              step={0.05}
              testId="insp-duration"
              ariaLabel="Clip duration"
              className="input-sm"
              onCommit={(v) => useStudioStore.getState().trimClipEnd(clip.id, clip.start + v, `insp:duration:${clip.id}`)}
            />
          </label>
        </div>
        <div className="mt-2 text-[11px] leading-relaxed text-label-2">
          {clip.sourceDuration != null
            ? `Source ${clip.sourceDuration.toFixed(2)}s · start trim ${clip.trimStart.toFixed(2)}s. You can also drag/trim directly in the timeline.`
            : "The duration can be changed here or by dragging the edge of the clip in the timeline."}
        </div>
      </div>

      {/* Volume */}
      {clip.kind === "audio" || clip.kind === "video" ? (
        <div className="panel-soft p-3">
          <SectionTitle
            right={
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-label-2">Bisu</span>
                <SwitchButton
                  checked={clip.muted}
                  onChange={(next) => setProps({ muted: next }, "muted")}
                  testId="insp-mute"
                  label="Mute the clip"
                />
              </div>
            }
          >
            Audio clip
          </SectionTitle>
          <SliderRow
            label="Volume"
            value={clip.volume}
            min={0}
            max={2}
            step={0.05}
            testId="insp-volume"
            display={`${Math.round(clip.volume * 100)}%`}
            onChange={(v) => setProps({ volume: v }, "volume")}
          />
          {clip.kind === "video" && asset && !asset.hasAudio ? (
            <div className="mt-1.5 text-[11px] text-orange-text">This video does not have an audio track.</div>
          ) : (
            <div className="mt-1.5 text-[11px] leading-relaxed text-label-2">
              Volume and mute are applied on export (mixdown to MP4/WebM). The Studio preview does not play audio.
            </div>
          )}
        </div>
      ) : null}

      {/* Transform */}
      {clip.kind !== "audio" ? (
        <div className="panel-soft space-y-3 p-3">
          <SectionTitle
            right={
              hasKf ? (
                <span className="rounded-full border border-orange/30 bg-orange/15 px-2 py-0.5 text-[10px] font-semibold text-orange-text">
                  {sortedKfs.length} keyframe · edited at {local.toFixed(2)}s
                </span>
              ) : null
            }
          >
            Transform {hasKf ? "(keyframe)" : ""}
          </SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-label-2">X Position (px)</span>
              <NumberInput
                value={r1(tr.x)}
                step={5}
                min={-20000}
                max={20000}
                testId="insp-x"
                ariaLabel="X position"
                className="input-sm"
                onCommit={(v) => setTransform({ x: v }, "x")}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-label-2">Y Position (px)</span>
              <NumberInput
                value={r1(tr.y)}
                step={5}
                min={-20000}
                max={20000}
                testId="insp-y"
                ariaLabel="Y position"
                className="input-sm"
                onCommit={(v) => setTransform({ y: v }, "y")}
              />
            </label>
          </div>
          <SliderRow
            label="Skala"
            value={tr.scale}
            min={0.05}
            max={8}
            step={0.01}
            testId="insp-scale"
            display={`${tr.scale.toFixed(2)}×`}
            onChange={(v) => setTransform({ scale: v }, "scale")}
          />
          <SliderRow
            label="Rotasi"
            value={tr.rotation}
            min={-360}
            max={360}
            step={1}
            testId="insp-rotation"
            display={`${Math.round(tr.rotation)}°`}
            onChange={(v) => setTransform({ rotation: v }, "rotation")}
          />
          <SliderRow
            label="Opacity"
            value={tr.opacity}
            min={0}
            max={1}
            step={0.01}
            testId="insp-opacity"
            display={`${Math.round(tr.opacity * 100)}%`}
            onChange={(v) => setTransform({ opacity: v }, "opacity")}
          />
          <div className="text-[11px] leading-relaxed text-label-2">
            Drag the box on the canvas to move, the bottom-right handle to scale, and the top handle to rotate.
            Without keyframes, the value applies to the whole clip.
          </div>
        </div>
      ) : null}

      {/* Keyframes */}
      {clip.kind !== "audio" ? (
        <div className="panel-soft p-3">
          <SectionTitle
            right={
              hasKf ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !px-2 !py-1 text-[11px]"
                  onClick={() => useStudioStore.getState().clearKeyframes(clip.id)}
                  data-testid="insp-clear-keyframes"
                >
                  Delete all
                </button>
              ) : null
            }
          >
            Keyframe transform
          </SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => useStudioStore.getState().addKeyframe(clip.id)}
              data-testid="insp-add-keyframe"
            >
              <Plus className="h-3.5 w-3.5" />
              Add keyframe at playhead
            </button>
            <span className="font-mono text-[11px] text-label-2">local position {local.toFixed(2)}s</span>
          </div>
          {hasKf ? (
            <div className="mt-2.5 space-y-1.5" data-testid="kf-list">
              {sortedKfs.map((kf, i) => (
                <div
                  key={kf.id}
                  className="flex items-center gap-2 rounded-lg border border-separator bg-grouped px-2 py-1.5"
                  data-testid={`kf-row-${i}`}
                >
                  <span className="w-16 flex-none font-mono text-[11px] text-accent-text">{kf.time.toFixed(2)}s</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-label-2">
                    x {kf.x.toFixed(0)} · y {kf.y.toFixed(0)} · {kf.scale.toFixed(2)}× · {kf.rotation.toFixed(0)}° ·{" "}
                    {Math.round(kf.opacity * 100)}%
                  </span>
                  <select
                    className="input input-sm !w-auto !py-0.5 !pl-1.5 !pr-6 !text-[10px]"
                    value={kf.easing}
                    aria-label={`Easing keyframe ${i + 1}`}
                    data-testid={`insp-kf-easing-${i}`}
                    onChange={(e) =>
                      useStudioStore.getState().setKeyframeEasing(clip.id, kf.id, e.target.value as EasingName)
                    }
                  >
                    {EASING_CHOICES.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-label-2 hover:bg-red/20 hover:text-red"
                    aria-label={`Remove keyframe ${i + 1}`}
                    data-testid={`insp-kf-remove-${i}`}
                    onClick={() => useStudioStore.getState().removeKeyframe(clip.id, kf.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <div className="text-[11px] leading-relaxed text-label-2">
                Each keyframe&apos;s easing controls the transition from that keyframe to the next.
              </div>
            </div>
          ) : (
            <div className="mt-2 text-[11px] leading-relaxed text-label-2">
              No keyframes yet. Move the playhead, then change position/scale/rotation/opacity to create a keyframe automatically, or press the button above.
            </div>
          )}
        </div>
      ) : null}

      {/* Enter / exit */}
      <div className="panel-soft p-3">
        <SectionTitle>Inbound & outbound transitions</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Entry animation</span>
            <select
              className="input input-sm"
              value={clip.enter}
              data-testid="insp-enter"
              onChange={(e) => setProps({ enter: e.target.value }, "enter")}
            >
              {ENTER_EXIT.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">The animation comes out</span>
            <select
              className="input input-sm"
              value={clip.exit}
              data-testid="insp-exit"
              onChange={(e) => setProps({ exit: e.target.value }, "exit")}
            >
              {ENTER_EXIT.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <SliderRow
            label="Login duration"
            value={clip.enterDur}
            min={0.05}
            max={3}
            step={0.05}
            testId="insp-enterDur"
            display={`${clip.enterDur.toFixed(2)}s`}
            onChange={(v) => setProps({ enterDur: v }, "enterDur")}
          />
          <SliderRow
            label="Exit duration"
            value={clip.exitDur}
            min={0.05}
            max={3}
            step={0.05}
            testId="insp-exitDur"
            display={`${clip.exitDur.toFixed(2)}s`}
            onChange={(v) => setProps({ exitDur: v }, "exitDur")}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Easing</span>
            <select
              className="input input-sm"
              value={clip.easing}
              data-testid="insp-easing"
              onChange={(e) => setProps({ easing: e.target.value as EasingName }, "easing")}
            >
              {EASING_CHOICES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-label-2">Preset spring</span>
            <select
              className="input input-sm"
              value={clip.spring}
              data-testid="insp-spring"
              onChange={(e) => setProps({ spring: e.target.value }, "spring")}
            >
              {SPRING_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Effects */}
      <div className="panel-soft p-3">
        <SectionTitle>Clip effects</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {STUDIO_CLIP_EFFECTS.map((value) => {
            const label = ALL_EFFECTS.find((e) => e.value === value)?.label ?? value;
            const on = fxList.includes(value);
            return (
              <button
                key={value}
                type="button"
                className="chip"
                aria-pressed={on}
                data-testid={`insp-effect-${value}`}
                onClick={() => useStudioStore.getState().toggleClipEffect(clip.id, value)}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="mt-2 text-[11px] leading-relaxed text-label-2">
          Effects are applied to the clip layer and carry over to every export format.
        </div>
      </div>
    </div>
  );
}
