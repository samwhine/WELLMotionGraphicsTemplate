import { clamp } from "./easing";
import { decodeAudioFile } from "./export";
import { collectAudioSegments, MAX_TIMELINE_DURATION, timelineDuration, type StudioProject } from "./timeline";

/** Minimal PCM view used by the pure mixer (unit-testable without Web Audio). */
export interface PcmClip {
  start: number;
  offset: number;
  duration: number;
  gain: number;
  channels: Float32Array[];
}

/**
 * Mixes PCM clips into stereo output. Pure and deterministic.
 * - `start`: timeline position in seconds
 * - `offset`: read offset into the source in seconds
 * - `gain`: linear gain (0..2)
 */
export function mixPcm(clips: PcmClip[], total: number, sampleRate: number, channels = 2): Float32Array<ArrayBuffer>[] {
  const length = Math.max(1, Math.ceil(total * sampleRate));
  const out: Float32Array<ArrayBuffer>[] = [];
  for (let c = 0; c < channels; c++) out.push(new Float32Array(length));
  for (const clip of clips) {
    if (clip.channels.length === 0 || clip.duration <= 0 || clip.gain <= 0) continue;
    const startSec = clamp(clip.start, 0, total);
    const endSec = Math.min(total, clip.start + clip.duration);
    const dur = endSec - startSec;
    if (dur <= 0) continue;
    const dstStart = Math.floor(startSec * sampleRate);
    const srcStart = Math.max(0, Math.floor(clip.offset * sampleRate));
    const count = Math.min(Math.floor(dur * sampleRate), length - dstStart);
    if (count <= 0) continue;
    for (let c = 0; c < channels; c++) {
      const src = clip.channels[Math.min(c, clip.channels.length - 1)];
      const dst = out[c];
      for (let i = 0; i < count; i++) {
        const s = srcStart + i;
        if (s >= src.length) break;
        dst[dstStart + i] += src[s] * clip.gain;
      }
    }
  }
  // Soft clip the summed signal so overlapping loud clips never produce hard digital clicks.
  for (const channel of out) {
    for (let i = 0; i < channel.length; i++) {
      const v = channel[i];
      if (v > 1 || v < -1) channel[i] = Math.tanh(v);
    }
  }
  return out;
}

export interface AudioMixSource {
  /** Blob/File for each asset id, or an already decoded buffer. */
  getFile(assetId: string): Blob | null;
}

/** Decodes the needed asset files, then mixes all audible clips of the timeline. */
export async function mixProjectAudio(
  project: StudioProject,
  source: AudioMixSource,
  sampleRate = 48000,
): Promise<AudioBuffer | null> {
  const segments = collectAudioSegments(project);
  if (segments.length === 0) return null;
  const total = Math.min(MAX_TIMELINE_DURATION, timelineDuration(project));
  if (total <= 0) return null;

  const decoded = new Map<string, AudioBuffer | null>();
  const clips: PcmClip[] = [];
  for (const seg of segments) {
    let buf = decoded.get(seg.assetId);
    if (buf === undefined) {
      const file = source.getFile(seg.assetId);
      buf = file ? await decodeAudioFile(file, sampleRate).catch(() => null) : null;
      decoded.set(seg.assetId, buf);
    }
    if (!buf) continue;
    const channels: Float32Array[] = [];
    for (let c = 0; c < buf.numberOfChannels; c++) channels.push(buf.getChannelData(c));
    clips.push({
      start: seg.start,
      offset: seg.offset,
      duration: seg.duration,
      gain: seg.gain,
      channels,
    });
  }
  if (clips.length === 0) return null;
  const mixed = mixPcm(clips, total, sampleRate, 2);
  if (typeof AudioBuffer === "undefined") return null;
  const out = new AudioBuffer({ length: mixed[0].length, numberOfChannels: 2, sampleRate });
  for (let c = 0; c < 2; c++) out.copyToChannel(mixed[c], c);
  return out;
}
