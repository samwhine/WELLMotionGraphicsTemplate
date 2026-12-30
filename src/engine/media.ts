import { ALL_FORMATS, BlobSource, CanvasSink, Input } from "mediabunny";
import { AssetStore, assetStore, loadImageFile, newAssetId } from "./assets";
import { imageSize } from "./draw";

export type ImportedKind = "video" | "image" | "audio";

export interface ImportedAsset {
  id: string;
  name: string;
  kind: ImportedKind;
  /** Original file, kept in memory only. */
  file: File;
  /** Object URL for previews / media elements (may be empty for downscaled images). */
  url: string;
  /** Seconds; 0 for still images. */
  duration: number;
  width: number;
  height: number;
  hasAudio: boolean;
  /** Small JPEG data URL used in the Studio media bin. */
  thumbnail: string;
  codec?: string;
}

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv)$/i;
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus)$/i;

export const ACCEPTED_MEDIA =
  ".mp4,.m4v,.mov,.webm,.mkv,video/*,image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,audio/mpeg,audio/wav,audio/mp4,audio/aac,audio/ogg,audio/flac,audio/opus,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus";

function kindOf(file: File): ImportedKind | null {
  const t = file.type.toLowerCase();
  if (t.startsWith("image/") || IMAGE_EXT.test(file.name)) return "image";
  if (t.startsWith("video/") || VIDEO_EXT.test(file.name)) return "video";
  if (t.startsWith("audio/") || AUDIO_EXT.test(file.name)) return "audio";
  return null;
}

/** Quick user-facing reason for files that are obviously not media. */
export function unsupportedReason(file: File): string | null {
  const kind = kindOf(file);
  if (kind) return null;
  const ext = file.name.includes(".") ? file.name.split(".").pop() : "";
  return `Format "${ext ? `.${ext.toLowerCase()}` : file.type || "tanpa ekstensi"}" tidak didukung. Gunakan video MP4/WebM/MOV, gambar PNG/JPG/WebP/GIF/SVG, atau audio MP3/WAV/M4A/OGG.`;
}

async function probeVideo(file: File): Promise<{
  width: number;
  height: number;
  duration: number;
  hasAudio: boolean;
  codec: string | null;
}> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error(`"${file.name}" tidak berisi track video.`);
    const decodable = await track.canDecode().catch(() => false);
    const codec = await track.getCodec().catch(() => null);
    if (!decodable) {
      throw new Error(
        `Codec video${codec ? ` "${codec}"` : ""} pada "${file.name}" tidak didukung browser ini. Coba transcode ke H.264 MP4 atau VP9 WebM.`,
      );
    }
    const [width, height, inputDur] = await Promise.all([
      track.getDisplayWidth().catch(() => 1280),
      track.getDisplayHeight().catch(() => 720),
      input.computeDuration().catch(() => 0),
    ]);
    let duration = Number.isFinite(inputDur) && inputDur > 0 ? inputDur : 0;
    if (duration <= 0) duration = await track.computeDuration().catch(() => 0);
    let hasAudio = false;
    const audio = await input.getPrimaryAudioTrack().catch(() => null);
    if (audio) hasAudio = await audio.canDecode().catch(() => false);
    return {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      duration: Math.max(0, duration),
      hasAudio,
      codec,
    };
  } finally {
    input.dispose();
  }
}

async function probeAudio(file: File): Promise<{ duration: number; codec: string | null }> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new Error(`"${file.name}" tidak berisi track audio.`);
    const decodable = await track.canDecode().catch(() => false);
    const codec = await track.getCodec().catch(() => null);
    if (!decodable) {
      throw new Error(
        `Codec audio${codec ? ` "${codec}"` : ""} pada "${file.name}" tidak didukung browser ini. Coba MP3, WAV, atau M4A (AAC).`,
      );
    }
    const inputDur = await input.computeDuration().catch(() => 0);
    let duration = Number.isFinite(inputDur) && inputDur > 0 ? inputDur : 0;
    if (duration <= 0) duration = await track.computeDuration().catch(() => 0);
    return { duration: Math.max(0, duration), codec };
  } finally {
    input.dispose();
  }
}

/** Decodes one video frame, cover-fitted into width×height, into a fresh canvas. */
export async function decodeVideoFrame(
  file: Blob,
  time: number,
  width: number,
  height: number,
): Promise<HTMLCanvasElement | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode().catch(() => false))) return null;
    const sink = new CanvasSink(track, {
      width: Math.max(2, Math.round(width)),
      height: Math.max(2, Math.round(height)),
      fit: "cover",
      alpha: true,
      poolSize: 1,
    });
    const wrapped = await sink.getCanvas(Math.max(0, time));
    if (!wrapped) return null;
    const copy = document.createElement("canvas");
    copy.width = Math.max(2, Math.round(width));
    copy.height = Math.max(2, Math.round(height));
    const cctx = copy.getContext("2d");
    if (!cctx) return null;
    cctx.drawImage(wrapped.canvas, 0, 0, copy.width, copy.height);
    return copy;
  } catch {
    return null;
  } finally {
    input.dispose();
  }
}

/**
 * Validates and imports a user file fully in memory. Rejects unsupported
 * formats/codecs with an Indonesian reason instead of failing silently.
 */
export async function importMediaFile(file: File, store: AssetStore = assetStore): Promise<ImportedAsset> {
  const kind = kindOf(file);
  if (!kind) throw new Error(unsupportedReason(file) ?? "Format file tidak didukung.");
  if (file.size === 0) throw new Error(`"${file.name}" kosong (0 byte).`);

  if (kind === "image") {
    let loaded: { image: CanvasImageSource; url: string };
    try {
      loaded = await loadImageFile(file);
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : `Gagal membaca gambar "${file.name}".`);
    }
    const id = newAssetId();
    store.putImage(id, loaded.image as HTMLImageElement | HTMLCanvasElement, loaded.url || undefined);
    const size = imageSize(loaded.image) ?? { w: 1280, h: 720 };
    return {
      id,
      name: file.name,
      kind,
      file,
      url: loaded.url,
      duration: 0,
      width: size.w,
      height: size.h,
      hasAudio: false,
      thumbnail: loaded.url,
    };
  }

  if (kind === "video") {
    let info: Awaited<ReturnType<typeof probeVideo>>;
    try {
      info = await probeVideo(file);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("Codec")) throw err;
      throw new Error(err instanceof Error ? err.message : `Gagal membaca video "${file.name}".`);
    }
    const url = URL.createObjectURL(file);
    let thumbnail = "";
    try {
      const frame = await decodeVideoFrame(file, 0, 320, 180);
      if (frame) thumbnail = frame.toDataURL("image/jpeg", 0.72);
    } catch {
      thumbnail = "";
    }
    return {
      id: newAssetId(),
      name: file.name,
      kind,
      file,
      url,
      duration: info.duration,
      width: info.width,
      height: info.height,
      hasAudio: info.hasAudio,
      thumbnail,
      codec: info.codec ?? undefined,
    };
  }

  let info: Awaited<ReturnType<typeof probeAudio>>;
  try {
    info = await probeAudio(file);
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Codec")) throw err;
    throw new Error(err instanceof Error ? err.message : `Gagal membaca audio "${file.name}".`);
  }
  return {
    id: newAssetId(),
    name: file.name,
    kind: "audio",
    file,
    url: URL.createObjectURL(file),
    duration: info.duration,
    width: 0,
    height: 0,
    hasAudio: true,
    thumbnail: "",
    codec: info.codec ?? undefined,
  };
}

export interface FrameRequest {
  key: string;
  file: Blob;
  time: number;
}

/**
 * Batch-decodes video frames for timeline clips. Returns a map keyed by
 * `request.key` with fresh canvases (safe to keep after the input is disposed).
 */
export async function decodeVideoFrames(
  requests: FrameRequest[],
  width: number,
  height: number,
): Promise<Map<string, HTMLCanvasElement>> {
  const out = new Map<string, HTMLCanvasElement>();
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  const groups = new Map<Blob, FrameRequest[]>();
  for (const req of requests) {
    const list = groups.get(req.file);
    if (list) list.push(req);
    else groups.set(req.file, [req]);
  }
  for (const [file, list] of groups) {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode().catch(() => false))) continue;
      const sink = new CanvasSink(track, { width: w, height: h, fit: "cover", alpha: true, poolSize: 1 });
      const sorted = [...list].sort((a, b) => a.time - b.time);
      for (const req of sorted) {
        try {
          const wrapped = await sink.getCanvas(Math.max(0, req.time));
          if (!wrapped) continue;
          const copy = document.createElement("canvas");
          copy.width = w;
          copy.height = h;
          copy.getContext("2d")?.drawImage(wrapped.canvas, 0, 0, w, h);
          out.set(req.key, copy);
        } catch {
          // A single undecodable timestamp is skipped; the clip simply shows no frame there.
        }
      }
    } catch {
      // Unreadable file: leave frames empty.
    } finally {
      input.dispose();
    }
  }
  return out;
}

/** Revokes URLs owned by an imported asset (images also leave the asset store). */
export function releaseImportedAsset(asset: ImportedAsset, store: AssetStore = assetStore): void {
  if (asset.kind === "image") store.remove(asset.id);
  if (asset.url && asset.url.startsWith("blob:")) URL.revokeObjectURL(asset.url);
}
