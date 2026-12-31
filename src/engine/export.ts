import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
} from "mediabunny";
import { strToU8, zipSync } from "fflate";

export type ExportKind = "mp4" | "webm-alpha" | "zip-png" | "png" | "jpg" | "zip-jpg";

export interface ExportCapabilities {
  avc: boolean;
  vp9: boolean;
  aac: boolean;
  opus: boolean;
  mp4: boolean;
  webmAlpha: boolean;
  mp4Audio: boolean;
  webmAudio: boolean;
}

const capCache = new Map<string, ExportCapabilities>();

export async function probeExportCapabilities(width: number, height: number, fps: number): Promise<ExportCapabilities> {
  const key = `${width}x${height}@${fps}`;
  const cached = capCache.get(key);
  if (cached) return cached;
  const hasWebCodecs = typeof VideoEncoder !== "undefined";
  let avc = false;
  let vp9 = false;
  let aac = false;
  let opus = false;
  if (hasWebCodecs) {
    try {
      avc = await canEncodeVideo("avc", { width, height, frameRate: fps, quality: QUALITY_HIGH });
    } catch {
      avc = false;
    }
    try {
      vp9 = await canEncodeVideo("vp9", { width, height, frameRate: fps, quality: QUALITY_HIGH });
    } catch {
      vp9 = false;
    }
    try {
      aac = await canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000, quality: QUALITY_HIGH });
    } catch {
      aac = false;
    }
    try {
      opus = await canEncodeAudio("opus", { numberOfChannels: 2, sampleRate: 48000, quality: QUALITY_HIGH });
    } catch {
      opus = false;
    }
  }
  const caps: ExportCapabilities = {
    avc,
    vp9,
    aac,
    opus,
    mp4: avc,
    webmAlpha: vp9,
    mp4Audio: avc && aac,
    webmAudio: vp9 && opus,
  };
  capCache.set(key, caps);
  return caps;
}

export interface ExportRequest {
  kind: ExportKind;
  width: number;
  height: number;
  fps: number;
  /** Total duration in seconds (video/sequence). */
  duration: number;
  fileName: string;
  /** Renders one full frame into a cleared context. May await async work (video frame decoding). */
  drawFrame(ctx: CanvasRenderingContext2D, t: number, frameIndex: number): void | Promise<void>;
  /** Optional still renderer (defaults to drawFrame at stillTime). */
  drawStill?(ctx: CanvasRenderingContext2D, width: number, height: number): void | Promise<void>;
  stillTime?: number;
  /** Feed carousel: number of slides for ZIP JPG/PNG. */
  slides?: number;
  drawSlide?(ctx: CanvasRenderingContext2D, index: number, width: number, height: number): void | Promise<void>;
  /** Pre-mixed audio for video exports. */
  audio?: AudioBuffer | null;
  onProgress?: (ratio: number, label: string) => void;
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  fileName: string;
  mime: string;
  frames: number;
}

export class ExportCancelledError extends Error {
  constructor() {
    super("Export dibatalkan.");
    this.name = "ExportCancelledError";
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The browser failed to create a file from the canvas."));
      },
      mime,
      quality,
    );
  });
}

function bytesToBlob(bytes: Uint8Array, mime: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  return { canvas, ctx };
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ExportCancelledError();
}

async function encodeVideo(req: ExportRequest, webm: boolean): Promise<ExportResult> {
  const { width, height, fps, duration, audio } = req;
  const { canvas, ctx } = makeCanvas(width, height);
  const caps = await probeExportCapabilities(width, height, fps);
  if (webm && !caps.vp9) {
    throw new Error("This browser does not provide a VP9 encoder (WebCodecs), so transparent WebM cannot be created. Use the latest Chrome/Edge or export a ZIP PNG.");
  }
  if (!webm && !caps.avc) {
    throw new Error("This browser does not provide an H.264 encoder (WebCodecs), so MP4 cannot be created. Use the latest Chrome/Edge or export WebM/ZIP PNG.");
  }
  const audioCodec = audio ? (webm ? (caps.opus ? "opus" : null) : caps.aac ? "aac" : null) : null;

  const target = new BufferTarget();
  const output = new Output({
    format: webm ? new WebMOutputFormat() : new Mp4OutputFormat(),
    target,
  });
  const videoSource = new CanvasSource(canvas, {
    codec: webm ? "vp9" : "avc",
    quality: QUALITY_HIGH,
    keyFrameInterval: 2,
    alpha: webm ? "keep" : "discard",
  });
  output.addVideoTrack(videoSource, { frameRate: fps });
  let audioSource: AudioBufferSource | null = null;
  if (audio && audioCodec) {
    audioSource = new AudioBufferSource({ codec: audioCodec, quality: QUALITY_HIGH });
    output.addAudioTrack(audioSource);
  }

  await output.start();
  const totalFrames = Math.max(1, Math.round(duration * fps));
  let completed = false;
  try {
    for (let i = 0; i < totalFrames; i++) {
      throwIfAborted(req.signal);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);
      await req.drawFrame(ctx, i / fps, i);
      await Promise.resolve();
      await videoSource.add(i / fps, 1 / fps);
      req.onProgress?.(((i + 1) / totalFrames) * 0.95, `Frame ${i + 1}/${totalFrames}`);
    }
    videoSource.close();
    if (audioSource && audio) {
      await audioSource.add(audio);
      audioSource.close();
    }
    throwIfAborted(req.signal);
    await output.finalize();
    completed = true;
  } finally {
    if (!completed) {
      try {
        await output.cancel();
      } catch {
        // Output may already be finalized/canceled.
      }
    }
  }
  const buffer = target.buffer;
  if (!buffer) throw new Error("The encoder produced no data.");
  const mime = webm ? "video/webm" : "video/mp4";
  req.onProgress?.(1, "Done");
  return {
    blob: new Blob([buffer], { type: mime }),
    fileName: req.fileName,
    mime,
    frames: totalFrames,
  };
}

async function renderFrameBlob(
  req: ExportRequest,
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  t: number,
  index: number,
  mime: "image/png" | "image/jpeg",
  quality?: number,
): Promise<Uint8Array> {
  const { width, height } = req;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, width, height);
  if (mime === "image/jpeg") {
    // JPEG has no alpha channel; paint an opaque neutral base first.
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);
  }
  await req.drawFrame(ctx, t, index);
  const blob = await canvasToBlob(canvas, mime, quality);
  return new Uint8Array(await blob.arrayBuffer());
}

async function encodeSequence(req: ExportRequest, jpeg: boolean): Promise<ExportResult> {
  const { width, height, fps, duration } = req;
  const { canvas, ctx } = makeCanvas(width, height);
  const totalFrames = Math.max(1, Math.round(duration * fps));
  const pad = String(totalFrames).length;
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  const mime = jpeg ? "image/jpeg" : "image/png";
  for (let i = 0; i < totalFrames; i++) {
    throwIfAborted(req.signal);
    const bytes = await renderFrameBlob(req, ctx, canvas, i / fps, i, mime, jpeg ? 0.92 : undefined);
    files[`frame_${String(i + 1).padStart(pad, "0")}.${jpeg ? "jpg" : "png"}`] = [bytes, { level: 0 }];
    req.onProgress?.(((i + 1) / totalFrames) * 0.9, `Frame ${i + 1}/${totalFrames}`);
  }
  throwIfAborted(req.signal);
  req.onProgress?.(0.95, "Menyusun ZIP");
  const zipped = zipSync(files, { level: 0 });
  req.onProgress?.(1, "Done");
  return {
    blob: bytesToBlob(zipped, "application/zip"),
    fileName: req.fileName,
    mime: "application/zip",
    frames: totalFrames,
  };
}

async function encodeSlides(req: ExportRequest, jpeg: boolean): Promise<ExportResult> {
  const { width, height } = req;
  const { canvas, ctx } = makeCanvas(width, height);
  const count = Math.max(1, req.slides ?? 1);
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  const mime = jpeg ? "image/jpeg" : "image/png";
  for (let i = 0; i < count; i++) {
    throwIfAborted(req.signal);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    if (jpeg) {
      ctx.fillStyle = "#0a0b10";
      ctx.fillRect(0, 0, width, height);
    }
    if (req.drawSlide) await req.drawSlide(ctx, i, width, height);
    else await req.drawFrame(ctx, i, i);
    const blob = await canvasToBlob(canvas, mime, jpeg ? 0.92 : undefined);
    files[`slide_${String(i + 1).padStart(2, "0")}.${jpeg ? "jpg" : "png"}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
    req.onProgress?.((i + 1) / count, `Slide ${i + 1}/${count}`);
  }
  throwIfAborted(req.signal);
  const zipped = zipSync(files, { level: 0 });
  return {
    blob: bytesToBlob(zipped, "application/zip"),
    fileName: req.fileName,
    mime: "application/zip",
    frames: count,
  };
}

async function encodeStill(req: ExportRequest, jpeg: boolean): Promise<ExportResult> {
  const { width, height } = req;
  const { canvas, ctx } = makeCanvas(width, height);
  if (jpeg) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);
  }
  if (req.drawStill) await req.drawStill(ctx, width, height);
  else await req.drawFrame(ctx, req.stillTime ?? 0, 0);
  const blob = await canvasToBlob(canvas, jpeg ? "image/jpeg" : "image/png", jpeg ? 0.92 : undefined);
  req.onProgress?.(1, "Done");
  return { blob, fileName: req.fileName, mime: jpeg ? "image/jpeg" : "image/png", frames: 1 };
}

export async function runExport(req: ExportRequest): Promise<ExportResult> {
  throwIfAborted(req.signal);
  switch (req.kind) {
    case "mp4":
      return encodeVideo(req, false);
    case "webm-alpha":
      return encodeVideo(req, true);
    case "zip-png":
      // Feed carousel: one static PNG per slide (drawSlide), otherwise a frame sequence.
      return req.slides != null && req.drawSlide ? encodeSlides(req, false) : encodeSequence(req, false);
    case "zip-jpg":
      return req.slides != null && req.drawSlide ? encodeSlides(req, true) : encodeSequence(req, true);
    case "png":
      return encodeStill(req, false);
    case "jpg":
      return encodeStill(req, true);
  }
}

/* --------------------------------- audio helpers --------------------------------- */

/** Decodes an imported audio/video file into an AudioBuffer via Mediabunny (frame-accurate, no upload). */
export async function decodeAudioFile(file: Blob, sampleRate = 48000): Promise<AudioBuffer | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack();
  if (!track) return null;
  const decodable = await track.canDecode();
  if (!decodable) return null;
  const sink = new AudioBufferSink(track);
  const chunks: { buffer: AudioBuffer; timestamp: number }[] = [];
  let end = 0;
  for await (const wrapped of sink.buffers()) {
    chunks.push({ buffer: wrapped.buffer, timestamp: wrapped.timestamp });
    end = Math.max(end, wrapped.timestamp + wrapped.buffer.duration);
  }
  if (chunks.length === 0) return null;
  const channels = Math.max(1, chunks[0].buffer.numberOfChannels);
  const length = Math.max(1, Math.ceil(end * sampleRate));
  const mixed = new AudioBuffer({ length, numberOfChannels: channels, sampleRate });
  for (const chunk of chunks) {
    const start = Math.max(0, Math.floor(chunk.timestamp * sampleRate));
    for (let ch = 0; ch < channels; ch++) {
      const src = chunk.buffer.getChannelData(Math.min(ch, chunk.buffer.numberOfChannels - 1));
      const dst = mixed.getChannelData(ch);
      const n = Math.min(src.length, length - start);
      if (n <= 0) continue;
      // Resample linear if the source sample rate differs from the mix rate.
      const ratio = chunk.buffer.sampleRate / sampleRate;
      if (Math.abs(ratio - 1) < 1e-6) {
        for (let i = 0; i < n; i++) dst[start + i] += src[i];
      } else {
        for (let i = 0; i < n; i++) {
          const pos = i * ratio;
          const i0 = Math.floor(pos);
          const frac = pos - i0;
          const a = src[Math.min(src.length - 1, i0)];
          const b = src[Math.min(src.length - 1, i0 + 1)];
          dst[start + i] += a + (b - a) * frac;
        }
      }
    }
  }
  return mixed;
}

/** Decodes an audio file with the Web Audio API as a fallback path. */
export async function decodeAudioWithWebAudio(file: Blob, sampleRate = 48000): Promise<AudioBuffer | null> {
  try {
    const ctx = new OfflineAudioContext(2, sampleRate, sampleRate);
    const data = await file.arrayBuffer();
    return await ctx.decodeAudioData(data);
  } catch {
    return null;
  }
}

/** Sequential helper to mix clips (with gain/mute) into one timeline-length AudioBuffer. */
export function makeSilentBuffer(duration: number, sampleRate = 48000, channels = 2): AudioBuffer {
  const length = Math.max(1, Math.ceil(duration * sampleRate));
  return new AudioBuffer({ length, numberOfChannels: channels, sampleRate });
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export { strToU8 };
