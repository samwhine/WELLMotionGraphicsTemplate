import { ALL_FORMATS, AudioBufferSink, BlobSource, CanvasSink, Input } from "mediabunny";

export interface MediaProbe {
  duration: number;
  width: number;
  height: number;
  videoCodec: string | null;
  audioCodec: string | null;
  hasAudio: boolean;
  /** Peak absolute sample value across the decoded audio, or null if undecodable. */
  audioPeak: number | null;
  audioChannels: number;
  audioSampleRate: number;
  audioDuration: number;
  frameTime: number | null;
  frameWidth: number;
  frameHeight: number;
}

export interface InspectResult {
  probe: MediaProbe;
  frame: HTMLCanvasElement | null;
}

export interface InspectOptions {
  /** If set, decodes a frame at this time (clamped into the media) for verification/preview. */
  frameTime?: number | null;
  frameWidth?: number;
  frameHeight?: number;
}

/** Reads metadata, an optional preview frame and audio peak from an exported (or imported) media blob. */
export async function inspectMediaBlob(blob: Blob, opts: InspectOptions = {}): Promise<InspectResult> {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  const probe: MediaProbe = {
    duration: 0,
    width: 0,
    height: 0,
    videoCodec: null,
    audioCodec: null,
    hasAudio: false,
    audioPeak: null,
    audioChannels: 0,
    audioSampleRate: 0,
    audioDuration: 0,
    frameTime: null,
    frameWidth: 0,
    frameHeight: 0,
  };
  let frame: HTMLCanvasElement | null = null;
  try {
    const video = await input.getPrimaryVideoTrack().catch(() => null);
    const audio = await input.getPrimaryAudioTrack().catch(() => null);

    if (video) {
      probe.videoCodec = await video.getCodec().catch(() => null);
      probe.width = await video.getDisplayWidth().catch(() => 0);
      probe.height = await video.getDisplayHeight().catch(() => 0);
    }
    if (audio) {
      probe.hasAudio = true;
      probe.audioCodec = await audio.getCodec().catch(() => null);
      probe.audioChannels = await audio.getNumberOfChannels().catch(() => 0);
      probe.audioSampleRate = await audio.getSampleRate().catch(() => 0);
      probe.audioDuration = await audio.computeDuration().catch(() => 0);
      const decodable = await audio.canDecode().catch(() => false);
      if (decodable) {
        try {
          const sink = new AudioBufferSink(audio);
          let peak = 0;
          for await (const wrapped of sink.buffers()) {
            const buf = wrapped.buffer;
            for (let ch = 0; ch < buf.numberOfChannels; ch++) {
              const data = buf.getChannelData(ch);
              for (let i = 0; i < data.length; i++) {
                const v = Math.abs(data[i]);
                if (v > peak) peak = v;
              }
            }
          }
          probe.audioPeak = peak;
        } catch {
          probe.audioPeak = null;
        }
      }
    }

    const dur = await input.computeDuration().catch(() => 0);
    probe.duration = Number.isFinite(dur) && dur > 0 ? dur : Math.max(probe.audioDuration, 0);

    if (video && opts.frameTime != null) {
      const fw = Math.max(2, Math.round(opts.frameWidth ?? Math.min(probe.width || 480, 480)));
      const fh = Math.max(2, Math.round(opts.frameHeight ?? (probe.width > 0 ? (fw * probe.height) / probe.width : fw * 0.5625)));
      const canDecode = await video.canDecode().catch(() => false);
      if (canDecode) {
        try {
          const sink = new CanvasSink(video, { width: fw, height: fh, fit: "contain", alpha: true, poolSize: 1 });
          const t = Math.max(0, Math.min(opts.frameTime, Math.max(0, probe.duration - 0.001)));
          const wrapped = await sink.getCanvas(t);
          if (wrapped) {
            const copy = document.createElement("canvas");
            copy.width = fw;
            copy.height = fh;
            const cctx = copy.getContext("2d");
            if (cctx) {
              cctx.drawImage(wrapped.canvas, 0, 0, fw, fh);
              frame = copy;
              probe.frameTime = t;
              probe.frameWidth = fw;
              probe.frameHeight = fh;
            }
          }
        } catch {
          frame = null;
        }
      }
    }
  } finally {
    input.dispose();
  }
  return { probe, frame };
}
