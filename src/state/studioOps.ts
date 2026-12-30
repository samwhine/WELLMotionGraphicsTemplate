import { clamp } from "../engine/easing";
import {
  MAX_CLIP_DURATION,
  MAX_TIMELINE_DURATION,
  clipEnd,
  findClip,
  makeTrack,
  newClipId,
  type Keyframe,
  type StudioClip,
  type StudioProject,
  type StudioTrack,
  type TrackKind,
} from "../engine/timeline";

export const MIN_CLIP_DURATION = 0.1;

let kfCounter = 0;
export function newKeyframeId(): string {
  kfCounter += 1;
  return `k${Date.now().toString(36)}${kfCounter.toString(36)}`;
}

/** Video/audio/template clips have a finite source that can be trimmed from its head. */
export function isTrimmableSource(clip: StudioClip): boolean {
  return clip.kind === "template" || clip.kind === "video" || clip.kind === "audio";
}

/** Latest timeline position this clip may reach (source length + timeline limit). */
export function clipMaxEnd(clip: StudioClip): number {
  let maxEnd = MAX_TIMELINE_DURATION;
  if (isTrimmableSource(clip) && clip.sourceDuration != null) {
    maxEnd = Math.min(maxEnd, clip.start + Math.max(MIN_CLIP_DURATION, clip.sourceDuration - clip.trimStart));
  }
  return maxEnd;
}

/** Keeps a clip valid: non-negative, within the 3-minute timeline and its source bounds. */
export function normalizeClip(clip: StudioClip): void {
  clip.start = clamp(clip.start, 0, MAX_TIMELINE_DURATION - MIN_CLIP_DURATION);
  clip.trimStart = Math.max(0, clip.trimStart);
  if (!isTrimmableSource(clip)) clip.trimStart = 0;
  if (isTrimmableSource(clip) && clip.sourceDuration != null) {
    clip.trimStart = clamp(clip.trimStart, 0, Math.max(0, clip.sourceDuration - MIN_CLIP_DURATION));
  }
  clip.volume = clamp(clip.volume, 0, 2);
  clip.scale = clamp(clip.scale, 0.05, 8);
  clip.opacity = clamp(clip.opacity, 0, 1);
  clip.enterDur = clamp(clip.enterDur, 0.05, 5);
  clip.exitDur = clamp(clip.exitDur, 0.05, 5);
  clip.duration = clamp(clip.duration, MIN_CLIP_DURATION, MAX_CLIP_DURATION);
  const maxDur = Math.min(
    MAX_TIMELINE_DURATION - clip.start,
    isTrimmableSource(clip) && clip.sourceDuration != null
      ? Math.max(MIN_CLIP_DURATION, clip.sourceDuration - clip.trimStart)
      : MAX_CLIP_DURATION,
  );
  clip.duration = clamp(clip.duration, MIN_CLIP_DURATION, Math.max(MIN_CLIP_DURATION, maxDur));
  if (clip.keyframes.length > 0) {
    for (const kf of clip.keyframes) kf.time = clamp(kf.time, 0, clip.duration);
  }
}

export function moveClip(project: StudioProject, clipId: string, newStart: number): boolean {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return false;
  const maxStart = Math.max(0, MAX_TIMELINE_DURATION - loc.clip.duration);
  loc.clip.start = clamp(newStart, 0, maxStart);
  return true;
}

export function trimClipStart(project: StudioProject, clipId: string, newStart: number): boolean {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return false;
  const clip = loc.clip;
  const earliest = isTrimmableSource(clip) ? Math.max(0, clip.start - clip.trimStart) : 0;
  const latest = clipEnd(clip) - MIN_CLIP_DURATION;
  const ns = clamp(newStart, earliest, Math.max(earliest, latest));
  const delta = ns - clip.start;
  if (isTrimmableSource(clip)) clip.trimStart = Math.max(0, clip.trimStart + delta);
  clip.start = ns;
  clip.duration = Math.max(MIN_CLIP_DURATION, clip.duration - delta);
  if (isTrimmableSource(clip)) {
    // Head trim shortens how much source is available for the remaining clip.
    clip.sourceDuration = clip.trimStart + clip.duration;
  }
  normalizeClip(clip);
  return true;
}

export function trimClipEnd(project: StudioProject, clipId: string, newEnd: number): boolean {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return false;
  const clip = loc.clip;
  const maxEnd = clipMaxEnd(clip);
  const nsEnd = clamp(newEnd, clip.start + MIN_CLIP_DURATION, maxEnd);
  clip.duration = Math.max(MIN_CLIP_DURATION, nsEnd - clip.start);
  return true;
}

function cloneKeyframe(kf: Keyframe, time: number): Keyframe {
  return { ...kf, id: newKeyframeId(), time };
}

/** Splits a clip at timeline time t. Returns the new right-hand clip id, or null. */
export function splitClipAt(project: StudioProject, clipId: string, t: number): string | null {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return null;
  const clip = loc.clip;
  const end = clipEnd(clip);
  const eps = 0.02;
  if (t <= clip.start + MIN_CLIP_DURATION + eps || t >= end - MIN_CLIP_DURATION - eps) return null;
  const offset = t - clip.start;

  let right: StudioClip;
  if (isTrimmableSource(clip)) {
    const totalSource = clip.sourceDuration ?? clip.trimStart + clip.duration;
    right = {
      ...clip,
      id: newClipId(),
      start: t,
      duration: clip.duration - offset,
      trimStart: clip.trimStart + offset,
      sourceDuration: totalSource,
      keyframes: clip.keyframes.filter((k) => k.time > offset).map((k) => cloneKeyframe(k, k.time - offset)),
    };
    clip.sourceDuration = totalSource;
    clip.keyframes = clip.keyframes.filter((k) => k.time <= offset);
  } else {
    right = {
      ...clip,
      id: newClipId(),
      start: t,
      duration: clip.duration - offset,
      trimStart: 0,
      sourceDuration: undefined,
      keyframes: clip.keyframes.filter((k) => k.time > offset).map((k) => cloneKeyframe(k, k.time - offset)),
    };
    clip.keyframes = clip.keyframes.filter((k) => k.time <= offset);
  }
  clip.duration = offset;
  normalizeClip(clip);
  normalizeClip(right);
  if (right.duration < MIN_CLIP_DURATION) return null;
  loc.track.clips.splice(loc.clipIndex + 1, 0, right);
  return right.id;
}

/** Duplicates a clip right after itself (or as close as the 3-minute limit allows). */
export function duplicateClip(project: StudioProject, clipId: string): string | null {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return null;
  const src = loc.clip;
  const copy: StudioClip = {
    ...structuredClone(src),
    id: newClipId(),
    keyframes: src.keyframes.map((k) => ({ ...k, id: newKeyframeId() })),
  };
  const maxStart = Math.max(0, MAX_TIMELINE_DURATION - copy.duration);
  copy.start = clamp(src.start + src.duration, 0, maxStart);
  loc.track.clips.splice(loc.clipIndex + 1, 0, copy);
  return copy.id;
}

export function deleteClip(project: StudioProject, clipId: string): boolean {
  const loc = findClip(project, clipId);
  if (!loc || loc.track.locked) return false;
  loc.track.clips.splice(loc.clipIndex, 1);
  return true;
}

/** Moves a track one step up (-1, toward index 0 = topmost layer) or down (+1). Returns its new index. */
export function moveTrack(project: StudioProject, trackIndex: number, dir: -1 | 1): number {
  const target = trackIndex + dir;
  if (trackIndex < 0 || trackIndex >= project.tracks.length) return trackIndex;
  if (target < 0 || target >= project.tracks.length) return trackIndex;
  const tracks = project.tracks;
  const tmp = tracks[target];
  tracks[target] = tracks[trackIndex];
  tracks[trackIndex] = tmp;
  return target;
}

/** Adds a new track: visual tracks go on top (index 0), audio tracks to the bottom. */
export function addTrack(project: StudioProject, kind: TrackKind): { track: StudioTrack; index: number } {
  const count = project.tracks.filter((t) => t.kind === kind).length + 1;
  const track = makeTrack(kind, count);
  if (kind === "visual") {
    project.tracks.unshift(track);
    return { track, index: 0 };
  }
  project.tracks.push(track);
  return { track, index: project.tracks.length - 1 };
}

/**
 * Finds a writable track for a new clip. Uses the preferred track when compatible,
 * otherwise the first unlocked compatible track, otherwise creates a new one.
 */
export function resolveTargetTrack(
  project: StudioProject,
  kind: "visual" | "audio",
  preferredIndex: number | null,
): { track: StudioTrack; index: number; created: boolean } {
  if (preferredIndex != null && preferredIndex >= 0 && preferredIndex < project.tracks.length) {
    const t = project.tracks[preferredIndex];
    if (t.kind === kind && !t.locked) return { track: t, index: preferredIndex, created: false };
  }
  const existingIndex = project.tracks.findIndex((t) => t.kind === kind && !t.locked);
  if (existingIndex >= 0) return { track: project.tracks[existingIndex], index: existingIndex, created: false };
  const { track, index } = addTrack(project, kind);
  return { track, index, created: true };
}

/** Removes empty tracks except the last visual and last audio track. */
export function pruneEmptyTracks(project: StudioProject): void {
  const keepVisual = project.tracks.findLastIndex((t) => t.kind === "visual");
  const keepAudio = project.tracks.findLastIndex((t) => t.kind === "audio");
  project.tracks = project.tracks.filter((t, i) => {
    if (t.clips.length > 0) return true;
    if (t.kind === "visual") return i === keepVisual;
    return i === keepAudio;
  });
}
