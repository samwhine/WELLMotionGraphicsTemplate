/**
 * Minimal Canvas 2D recorder for Node unit tests.
 * It records every draw call and style assignment so two renders can be compared
 * call-for-call without a native canvas implementation.
 */

export interface RecordingContext {
  ctx: CanvasRenderingContext2D;
  calls: string[];
}

interface FmtCandidate {
  id?: unknown;
  addColorStop?: unknown;
  canvas?: unknown;
  data?: unknown;
  width?: unknown;
  height?: unknown;
}

function fmt(v: unknown): string {
  if (typeof v === "number") return Number.isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : String(v);
  if (typeof v === "string" || typeof v === "boolean" || v == null) return String(v);
  if (typeof v === "function") return "[fn]";
  const o = v as FmtCandidate;
  if (typeof o.addColorStop === "function") return "[gradient]";
  if (o.canvas) return "[canvas]";
  if (o.data) return "[imagedata]";
  if (typeof o.width === "number" && typeof o.height === "number") {
    return `[canvas ${o.width}x${o.height}]`;
  }
  try {
    return JSON.stringify(v);
  } catch {
    return "[obj]";
  }
}

export function createRecordingContext(canvas: object): RecordingContext {
  const calls: string[] = [];
  const state: Record<string, unknown> = {
    globalAlpha: 1,
    lineWidth: 1,
    globalCompositeOperation: "source-over",
    filter: "none",
    font: "10px sans-serif",
    fillStyle: "#000000",
    strokeStyle: "#000000",
    textAlign: "start",
    textBaseline: "alphabetic",
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    lineCap: "butt",
    lineJoin: "miter",
    miterLimit: 10,
    imageSmoothingEnabled: true,
    letterSpacing: "0px",
  };

  const gradient = () => ({
    addColorStop: (offset: number, color: string) => {
      calls.push(`addColorStop(${fmt(offset)},${fmt(color)})`);
    },
  });

  const methods: Record<string, (...args: unknown[]) => unknown> = {
    save: () => {
      calls.push("save");
    },
    restore: () => {
      calls.push("restore");
    },
    measureText: (text: unknown) => ({ width: String(text).length * 9.5 }),
    createLinearGradient: (...args: unknown[]) => {
      calls.push(`createLinearGradient(${args.map(fmt).join(",")})`);
      return gradient();
    },
    createRadialGradient: (...args: unknown[]) => {
      calls.push(`createRadialGradient(${args.map(fmt).join(",")})`);
      return gradient();
    },
    createConicGradient: (...args: unknown[]) => {
      calls.push(`createConicGradient(${args.map(fmt).join(",")})`);
      return gradient();
    },
    createPattern: (...args: unknown[]) => {
      calls.push(`createPattern(${args.map(fmt).join(",")})`);
      return { kind: "pattern" };
    },
    createImageData: (w: unknown, h: unknown) => ({
      data: new Uint8ClampedArray(Number(w) * Number(h) * 4),
      width: Number(w),
      height: Number(h),
    }),
    getImageData: (_x: unknown, _y: unknown, w: unknown, h: unknown) => ({
      data: new Uint8ClampedArray(Number(w) * Number(h) * 4),
      width: Number(w),
      height: Number(h),
    }),
  };

  const target: Record<string | symbol, unknown> = {};
  const proxy = new Proxy(target, {
    get(_t, prop) {
      if (prop === "canvas") return canvas;
      if (typeof prop !== "string") return undefined;
      if (prop in methods) return methods[prop];
      if (prop in state) return state[prop];
      return (...args: unknown[]) => {
        calls.push(`${prop}(${args.map(fmt).join(",")})`);
        return undefined;
      };
    },
    set(_t, prop, value) {
      if (typeof prop === "string") {
        state[prop] = value;
        calls.push(`${prop}=${fmt(value)}`);
      }
      return true;
    },
    has(_t, prop) {
      return typeof prop === "string";
    },
  });

  return { ctx: proxy as unknown as CanvasRenderingContext2D, calls };
}

let canvasSequence = 0;
const createdCanvases: RecordingCanvas[] = [];

/** All canvases created through the mock `document` since install (scratch layers, photo samples, …). */
export function recordingCanvases(): RecordingCanvas[] {
  return createdCanvases;
}

export class RecordingCanvas {
  readonly id: number;
  width: number;
  height: number;
  calls: string[];
  private readonly ctx: CanvasRenderingContext2D;

  constructor(width = 300, height = 150) {
    this.id = ++canvasSequence;
    this.width = width;
    this.height = height;
    const rec = createRecordingContext(this);
    this.ctx = rec.ctx;
    this.calls = rec.calls;
  }

  getContext(kind: string): CanvasRenderingContext2D | null {
    return kind === "2d" ? this.ctx : null;
  }

  resetCalls(): void {
    this.calls.length = 0;
  }
}

class MockPath2D {
  d: string;
  constructor(d = "") {
    this.d = d;
  }
}

function documentCanvas(): RecordingCanvas {
  const canvas = new RecordingCanvas(300, 150);
  createdCanvases.push(canvas);
  return canvas;
}

/** Installs a tiny `document` + `Path2D` with canvas creation for Node tests. Returns a restore function. */
export function installMockDocument(): () => void {
  const g = globalThis as { document?: unknown; Path2D?: unknown };
  const previousDocument = g.document;
  const previousPath2D = g.Path2D;
  createdCanvases.length = 0;
  canvasSequence = 0;
  g.document = {
    createElement: (tag: string): unknown => {
      if (tag !== "canvas") throw new Error(`Mock document only supports <canvas>, got <${tag}>`);
      return documentCanvas();
    },
    fonts: { ready: Promise.resolve(), check: () => true },
  };
  g.Path2D = MockPath2D;
  return () => {
    g.document = previousDocument;
    g.Path2D = previousPath2D;
  };
}
