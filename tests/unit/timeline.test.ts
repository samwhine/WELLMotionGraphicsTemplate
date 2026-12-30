import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  MAX_CLIP_DURATION,
  MAX_TIMELINE_DURATION,
  clampClipToTimeline,
  clearTimelineCaches,
  clipEnd,
  clipEnterExit,
  clipTransformAt,
  collectAudioSegments,
  findClip,
  makeClip,
  makeProject,
  makeTrack,
  renderTimelineFrame,
  timelineDuration,
  type Keyframe,
  type StudioClip,
  type StudioProject,
} from "@/engine/timeline";
import { assetStore } from "@/engine/assets";
import { getTemplate } from "@/templates/registry";
import {
  addTrack,
  clipMaxEnd,
  deleteClip,
  duplicateClip,
  moveClip,
  moveTrack,
  normalizeClip,
  pruneEmptyTracks,
  resolveTargetTrack,
  splitClipAt,
  trimClipEnd,
  trimClipStart,
} from "@/state/studioOps";
import { RecordingCanvas, installMockDocument } from "./mockCanvas";

function kf(partial: Partial<Keyframe> & { time: number }): Keyframe {
  return {
    id: `k${partial.time}`,
    time: partial.time,
    x: partial.x ?? 0,
    y: partial.y ?? 0,
    scale: partial.scale ?? 1,
    rotation: partial.rotation ?? 0,
    opacity: partial.opacity ?? 1,
    easing: partial.easing ?? "linear",
  };
}

function projectWithClip(clip: StudioClip, kind: "visual" | "audio" = "visual"): StudioProject {
  const project = makeProject("16:9", 1280, 720, 30);
  const track = kind === "visual" ? project.tracks[0] : project.tracks[1];
  track.clips.push(clip);
  return project;
}

describe("transform klip & keyframe", () => {
  it("tanpa keyframe memakai transform dasar klip", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 3 });
    clip.x = 120;
    clip.y = -40;
    clip.scale = 1.5;
    clip.rotation = 12;
    clip.opacity = 0.8;
    expect(clipTransformAt(clip, 1.2)).toEqual({ x: 120, y: -40, scale: 1.5, rotation: 12, opacity: 0.8 });
  });

  it("interpolasi linear antar keyframe", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    clip.keyframes = [
      kf({ time: 1, x: 100, y: 0, scale: 1, rotation: 0, opacity: 0.5, easing: "linear" }),
      // Sengaja tidak urut waktu.
      kf({ time: 3, x: 300, y: 40, scale: 2, rotation: 90, opacity: 1, easing: "linear" }),
    ];
    const mid = clipTransformAt(clip, 2);
    expect(mid.x).toBeCloseTo(200, 6);
    expect(mid.y).toBeCloseTo(20, 6);
    expect(mid.scale).toBeCloseTo(1.5, 6);
    expect(mid.rotation).toBeCloseTo(45, 6);
    expect(mid.opacity).toBeCloseTo(0.75, 6);
  });

  it("sebelum keyframe pertama dan sesudah terakhir memakai nilai terdekat (clamp)", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    clip.keyframes = [kf({ time: 1, x: 100 }), kf({ time: 2, x: 300 })];
    expect(clipTransformAt(clip, 0).x).toBe(100);
    expect(clipTransformAt(clip, 0.5).x).toBe(100);
    expect(clipTransformAt(clip, 5).x).toBe(300);
    expect(clipTransformAt(clip, 2).x).toBe(300);
  });

  it("easing pada keyframe tujuan mempengaruhi progres", () => {
    const base = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    const a = { ...base, keyframes: [kf({ time: 0, x: 0 }), kf({ time: 1, x: 100, easing: "ease-out" as const })] };
    const b = { ...base, keyframes: [kf({ time: 0, x: 0 }), kf({ time: 1, x: 100, easing: "linear" as const })] };
    expect(clipTransformAt(a, 0.5).x).toBeGreaterThan(clipTransformAt(b, 0.5).x);
    expect(clipTransformAt(a, 0.5).x).toBeCloseTo(87.5, 6);
  });

  it("easing 'spring' pada keyframe memakai kurva ease-out yang halus", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    clip.keyframes = [kf({ time: 0, x: 0 }), kf({ time: 1, x: 100, easing: "spring" })];
    const at25 = clipTransformAt(clip, 0.25).x;
    expect(at25).toBeGreaterThan(25);
    expect(at25).toBeLessThanOrEqual(100);
    expect(clipTransformAt(clip, 1).x).toBe(100);
  });

  it("enter/exit klip: tersembunyi di awal, penuh di tengah, memudar di akhir", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    clip.enter = "fade";
    clip.exit = "fade";
    clip.enterDur = 0.5;
    clip.exitDur = 0.5;
    expect(clipEnterExit(clip, 0, 1280, 720).alpha).toBe(0);
    expect(clipEnterExit(clip, 2, 1280, 720).alpha).toBe(1);
    expect(clipEnterExit(clip, 4, 1280, 720).alpha).toBe(0);
    const midExit = clipEnterExit(clip, 3.75, 1280, 720).alpha;
    expect(midExit).toBeGreaterThan(0);
    expect(midExit).toBeLessThan(1);
  });

  it("slide-up menggeser klip dari bawah lalu kembali ke posisi netral", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4 });
    clip.enter = "slide-up";
    clip.exit = "none";
    clip.enterDur = 0.5;
    clip.easing = "ease-out";
    const early = clipEnterExit(clip, 0.1, 1280, 720);
    const settled = clipEnterExit(clip, 1.5, 1280, 720);
    expect(early.ty).toBeGreaterThan(0);
    expect(settled.ty).toBeCloseTo(0, 5);
  });
});

describe("timeline proyek", () => {
  it("makeProject memakai 1 track visual + 1 track audio", () => {
    const p = makeProject("16:9", 1920, 1080, 30);
    expect(p.tracks.map((t) => t.kind)).toEqual(["visual", "audio"]);
    expect(p.width).toBe(1920);
    expect(p.fps).toBe(30);
    expect(p.tracks.every((t) => t.clips.length === 0)).toBe(true);
  });

  it("timelineDuration adalah akhir klip terjauh, dibatasi 3 menit", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    expect(timelineDuration(p)).toBe(0);
    p.tracks[0].clips.push(makeClip({ kind: "text", name: "A", start: 0, duration: 2 }));
    p.tracks[1].clips.push(makeClip({ kind: "audio", name: "B", start: 3, duration: 3, assetId: "asset:1" }));
    expect(timelineDuration(p)).toBe(6);
    expect(clipEnd(p.tracks[1].clips[0])).toBe(6);
    p.tracks[0].clips[0].duration = MAX_TIMELINE_DURATION + 50;
    expect(timelineDuration(p)).toBe(MAX_TIMELINE_DURATION);
  });

  it("findClip menemukan klip beserta track dan indeksnya", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const clip = makeClip({ kind: "text", name: "Cari aku", start: 0, duration: 2 });
    const audio = makeClip({ kind: "audio", name: "Suara", start: 0, duration: 2, assetId: "asset:2" });
    p.tracks[0].clips.push(clip);
    p.tracks[1].clips.push(audio);
    const loc = findClip(p, clip.id);
    expect(loc?.clip.name).toBe("Cari aku");
    expect(loc?.trackIndex).toBe(0);
    expect(loc?.clipIndex).toBe(0);
    expect(findClip(p, audio.id)?.trackIndex).toBe(1);
    expect(findClip(p, "tidak-ada")).toBeNull();
  });

  it("clampClipToTimeline menjaga batas minimal dan maksimal", () => {
    const clip = makeClip({ kind: "video", name: "V", start: -5, duration: 0.01, assetId: "asset:1" });
    clip.trimStart = -3;
    clip.sourceDuration = 10;
    clampClipToTimeline(clip);
    expect(clip.start).toBe(0);
    expect(clip.duration).toBeGreaterThanOrEqual(0.1);
    expect(clip.trimStart).toBe(0);

    const late = makeClip({ kind: "text", name: "T", start: MAX_TIMELINE_DURATION - 0.01, duration: 500 });
    clampClipToTimeline(late);
    expect(late.start).toBeLessThanOrEqual(MAX_TIMELINE_DURATION - 0.1);
    expect(late.start + late.duration).toBeLessThanOrEqual(MAX_TIMELINE_DURATION + 1e-9);
    clampClipToTimeline(late);
    expect(late.duration).toBeLessThanOrEqual(MAX_CLIP_DURATION);
  });
});

describe("audio timeline", () => {
  it("collectAudioSegments mengambil klip audio & video yang tidak di-mute", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const audio1 = makeClip({ kind: "audio", name: "A1", start: 2, duration: 3, assetId: "asset:a" });
    audio1.volume = 0.5;
    const audioMuted = makeClip({ kind: "audio", name: "A2", start: 0, duration: 1, assetId: "asset:b" });
    audioMuted.muted = true;
    const video = makeClip({ kind: "video", name: "V", start: 1, duration: 4, assetId: "asset:v" });
    video.volume = 3; // di-clamp ke 2
    video.trimStart = 0.5;
    const text = makeClip({ kind: "text", name: "Teks", start: 0, duration: 1 });
    const noAsset = makeClip({ kind: "audio", name: "X", start: 0, duration: 1, assetId: "asset:x" });
    noAsset.assetId = undefined;
    p.tracks[0].clips.push(video, text);
    p.tracks[1].clips.push(audio1, audioMuted, noAsset);

    const segs = collectAudioSegments(p);
    expect(segs.map((s) => s.assetId)).toEqual(["asset:v", "asset:a"]);
    expect(segs[0]).toMatchObject({ start: 1, offset: 0.5, duration: 4, gain: 2, clipId: video.id });
    expect(segs[1]).toMatchObject({ start: 2, offset: 0, duration: 3, gain: 0.5, clipId: audio1.id });
  });

  it("track yang di-mute dan track tersembunyi tidak ikut ter-mix", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    p.tracks[1].clips.push(makeClip({ kind: "audio", name: "A", start: 0, duration: 2, assetId: "asset:a" }));
    expect(collectAudioSegments(p)).toHaveLength(1);
    p.tracks[1].muted = true;
    expect(collectAudioSegments(p)).toHaveLength(0);
    p.tracks[1].muted = false;
    p.tracks[1].hidden = true;
    // Audio track "hidden" di UI berarti disembunyikan dari komposisi visual; audio tetap ikut kecuali di-mute.
    expect(collectAudioSegments(p)).toHaveLength(1);
  });
});

describe("operasi klip Studio", () => {
  it("moveClip menggeser klip dalam batas timeline dan menolak track terkunci", () => {
    const clip = makeClip({ kind: "text", name: "T", start: 1, duration: 2 });
    const p = projectWithClip(clip);
    expect(moveClip(p, clip.id, 5.5)).toBe(true);
    expect(clip.start).toBe(5.5);
    expect(moveClip(p, clip.id, -3)).toBe(true);
    expect(clip.start).toBe(0);
    expect(moveClip(p, clip.id, 999)).toBe(true);
    expect(clip.start).toBe(MAX_TIMELINE_DURATION - 2);
    p.tracks[0].locked = true;
    expect(moveClip(p, clip.id, 10)).toBe(false);
    expect(clip.start).toBe(MAX_TIMELINE_DURATION - 2);
    expect(moveClip(p, "tidak-ada", 1)).toBe(false);
  });

  it("trimClipEnd memanjangkan hingga sumber habis, tidak melebihi durasi sumber", () => {
    const clip = makeClip({ kind: "video", name: "V", start: 2, duration: 3, assetId: "asset:1" });
    clip.sourceDuration = 5;
    clip.trimStart = 1;
    const p = projectWithClip(clip);
    expect(clipMaxEnd(clip)).toBe(6);
    expect(trimClipEnd(p, clip.id, 10)).toBe(true);
    expect(clipEnd(clip)).toBe(6);
    expect(trimClipEnd(p, clip.id, 0)).toBe(true);
    expect(clip.duration).toBeCloseTo(0.1, 6);
    expect(trimClipEnd(p, clip.id, 3.25)).toBe(true);
    expect(clipEnd(clip)).toBeCloseTo(3.25, 6);
  });

  it("trimClipStart memangkas kepala klip sumber dan menggeser trimStart", () => {
    const clip = makeClip({ kind: "video", name: "V", start: 2, duration: 4, assetId: "asset:1" });
    clip.sourceDuration = 10;
    clip.trimStart = 1;
    const p = projectWithClip(clip);
    expect(trimClipStart(p, clip.id, 3)).toBe(true);
    expect(clip.start).toBe(3);
    expect(clip.trimStart).toBe(2);
    expect(clip.duration).toBe(3);
    expect(clipEnd(clip)).toBe(6);
    // Tidak bisa memangkas melewati akhir klip.
    expect(trimClipStart(p, clip.id, 99)).toBe(true);
    expect(clipEnd(clip)).toBe(6);
    expect(clip.duration).toBeGreaterThanOrEqual(0.1);
  });

  it("trimClipStart tidak memangkas sebelum awal sumber tersedia", () => {
    const clip = makeClip({ kind: "template", name: "T", start: 2, duration: 3, templateId: "quote-card" });
    clip.sourceDuration = 5;
    clip.trimStart = 0.5;
    const p = projectWithClip(clip);
    trimClipStart(p, clip.id, 0);
    expect(clip.start).toBe(1.5);
    expect(clip.trimStart).toBe(0);
  });

  it("splitClipAt membagi klip dan membagi keyframe pada titik potong", () => {
    const clip = makeClip({ kind: "video", name: "V", start: 1, duration: 6, assetId: "asset:1" });
    clip.sourceDuration = 6;
    clip.keyframes = [kf({ time: 1, x: 10 }), kf({ time: 4, x: 40 })];
    const p = projectWithClip(clip);
    const rightId = splitClipAt(p, clip.id, 4);
    expect(rightId).not.toBeNull();
    if (!rightId) return;
    const right = findClip(p, rightId)?.clip;
    expect(right).toBeDefined();
    expect(clip.start).toBe(1);
    expect(clip.duration).toBe(3);
    expect(right?.start).toBe(4);
    expect(right?.duration).toBe(3);
    expect(right?.trimStart).toBe(3);
    expect(right?.sourceDuration).toBe(6);
    expect(clip.keyframes.map((k) => k.time)).toEqual([1]);
    expect(right?.keyframes.map((k) => k.time)).toEqual([1]);
    expect(right?.keyframes[0].x).toBe(40);
    expect(right?.keyframes[0].id).not.toBe(clip.keyframes[0].id);
    // Klip kanan berada tepat setelah klip kiri di track yang sama.
    expect(p.tracks[0].clips.indexOf(right as StudioClip)).toBe(1);
  });

  it("splitClipAt menolak titik potong terlalu dekat ujung atau track terkunci", () => {
    const clip = makeClip({ kind: "text", name: "T", start: 0, duration: 2 });
    const p = projectWithClip(clip);
    expect(splitClipAt(p, clip.id, 0.05)).toBeNull();
    expect(splitClipAt(p, clip.id, -1)).toBeNull();
    expect(splitClipAt(p, clip.id, 1.95)).toBeNull();
    expect(splitClipAt(p, clip.id, 5)).toBeNull();
    p.tracks[0].locked = true;
    expect(splitClipAt(p, clip.id, 1)).toBeNull();
    expect(p.tracks[0].clips).toHaveLength(1);
  });

  it("splitClipAt pada klip teks non-sumber tetap berfungsi", () => {
    const clip = makeClip({ kind: "text", name: "Teks", start: 0, duration: 4, text: "Halo" });
    clip.keyframes = [kf({ time: 0, x: 0 }), kf({ time: 3, x: 30 })];
    const p = projectWithClip(clip);
    const rightId = splitClipAt(p, clip.id, 1);
    const right = rightId ? findClip(p, rightId)?.clip : undefined;
    expect(right?.text).toBe("Halo");
    expect(right?.duration).toBe(3);
    expect(right?.keyframes.map((k) => k.time)).toEqual([2]);
    expect(clip.keyframes.map((k) => k.time)).toEqual([0]);
  });

  it("duplicateClip menaruh salinan tepat setelah klip asal dengan id baru", () => {
    const clip = makeClip({ kind: "text", name: "T", start: 1, duration: 2, text: "Asli" });
    clip.keyframes = [kf({ time: 0.5, x: 5 })];
    const p = projectWithClip(clip);
    const copyId = duplicateClip(p, clip.id);
    expect(copyId).not.toBeNull();
    const copy = copyId ? findClip(p, copyId)?.clip : undefined;
    expect(copy?.start).toBe(3);
    expect(copy?.duration).toBe(2);
    expect(copy?.id).not.toBe(clip.id);
    expect(copy?.keyframes[0].id).not.toBe(clip.keyframes[0].id);
    expect(copy?.keyframes[0].time).toBe(0.5);
    expect(p.tracks[0].clips).toHaveLength(2);
    // Mengubah salinan tidak mengubah aslinya.
    if (copy) copy.keyframes[0].x = 99;
    expect(clip.keyframes[0].x).toBe(5);
  });

  it("deleteClip menghapus klip kecuali di track terkunci", () => {
    const clip = makeClip({ kind: "text", name: "T", start: 0, duration: 1 });
    const p = projectWithClip(clip);
    p.tracks[0].locked = true;
    expect(deleteClip(p, clip.id)).toBe(false);
    p.tracks[0].locked = false;
    expect(deleteClip(p, clip.id)).toBe(true);
    expect(p.tracks[0].clips).toHaveLength(0);
    expect(deleteClip(p, clip.id)).toBe(false);
  });

  it("normalizeClip membatasi volume, skala, opacity, dan durasi", () => {
    const clip = makeClip({ kind: "video", name: "V", start: 0, duration: 999, assetId: "asset:1" });
    clip.sourceDuration = 4;
    clip.trimStart = 3.95;
    clip.volume = 9;
    clip.scale = 0;
    clip.opacity = 5;
    clip.enterDur = 0;
    clip.exitDur = 99;
    clip.keyframes = [kf({ time: 50, x: 1 })];
    normalizeClip(clip);
    expect(clip.volume).toBe(2);
    expect(clip.scale).toBe(0.05);
    expect(clip.opacity).toBe(1);
    expect(clip.enterDur).toBe(0.05);
    expect(clip.exitDur).toBe(5);
    expect(clip.duration).toBeLessThanOrEqual(0.1 + 1e-9);
    expect(clip.keyframes[0].time).toBeLessThanOrEqual(clip.duration);
    expect(clip.start + clip.duration).toBeLessThanOrEqual(MAX_TIMELINE_DURATION);
  });
});

describe("operasi track Studio", () => {
  it("moveTrack menukar posisi track visual dan audio sesuai arah", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const { track: v2 } = addTrack(p, "visual");
    expect(p.tracks.map((t) => t.kind)).toEqual(["visual", "visual", "audio"]);
    expect(p.tracks[0].id).toBe(v2.id);
    expect(moveTrack(p, 0, 1)).toBe(1);
    expect(p.tracks[1].id).toBe(v2.id);
    expect(moveTrack(p, 0, -1)).toBe(0);
    expect(moveTrack(p, 0, 1)).toBe(1);
  });

  it("addTrack menaruh track audio baru di bagian bawah", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const { track, index } = addTrack(p, "audio");
    expect(index).toBe(p.tracks.length - 1);
    expect(track.kind).toBe("audio");
    expect(p.tracks[index].id).toBe(track.id);
  });

  it("resolveTargetTrack memilih track yang kompatibel atau membuat baru", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const preferred = resolveTargetTrack(p, "visual", 0);
    expect(preferred.index).toBe(0);
    expect(preferred.created).toBe(false);
    p.tracks[0].locked = true;
    const fallback = resolveTargetTrack(p, "visual", 0);
    expect(fallback.track.kind).toBe("visual");
    expect(fallback.track.locked).toBe(false);
    expect(fallback.created).toBe(true);
    expect(p.tracks).toHaveLength(3);
    const audio = resolveTargetTrack(p, "audio", 0);
    expect(audio.track.kind).toBe("audio");
    expect(audio.index).toBe(2);
  });

  it("pruneEmptyTracks menyisakan minimal satu track visual dan satu track audio", () => {
    const p = makeProject("16:9", 1280, 720, 30);
    const emptyVisual = makeTrack("visual", 2);
    p.tracks.unshift(emptyVisual);
    addTrack(p, "audio");
    p.tracks[1].clips.push(makeClip({ kind: "text", name: "T", start: 0, duration: 1 }));
    pruneEmptyTracks(p);
    expect(p.tracks.filter((t) => t.kind === "visual")).toHaveLength(1);
    expect(p.tracks.filter((t) => t.kind === "audio")).toHaveLength(1);
    expect(p.tracks[0].clips).toHaveLength(1);
  });
});

describe("renderTimelineFrame", () => {
  let restore: () => void;
  beforeAll(() => {
    restore = installMockDocument();
  });
  afterAll(() => {
    restore();
  });

  function render(project: StudioProject, t: number, forceTransparent = false): string[] {
    clearTimelineCaches();
    const canvas = new RecordingCanvas(1280, 720);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("mock ctx tidak tersedia");
    renderTimelineFrame(ctx, { project, assets: assetStore, getTemplate, forceTransparent }, t, 1280, 720);
    return [...canvas.calls];
  }

  function buildProject(): StudioProject {
    const p = makeProject("16:9", 1280, 720, 30);
    const tpl = getTemplate("lower-third");
    if (!tpl) throw new Error("lower-third tidak ada");
    const tplClip = makeClip({
      kind: "template",
      name: "Lower third",
      start: 0,
      duration: 3,
      templateId: "lower-third",
      params: { ...tpl.defaults },
    });
    tplClip.enter = "none";
    tplClip.exit = "none";
    const text = makeClip({ kind: "text", name: "Teks", start: 0.5, duration: 2, text: "Halo Studio" });
    text.enter = "fade";
    text.exit = "fade";
    text.enterDur = 0.2;
    text.exitDur = 0.2;
    const audio = makeClip({ kind: "audio", name: "Audio", start: 0, duration: 3, assetId: "asset:tidak-ada" });
    p.tracks[0].clips.push(tplClip);
    p.tracks[0].clips.push(text);
    p.tracks[1].clips.push(audio);
    return p;
  }

  it("deterministik pada dua pemanggilan berturut-turut", () => {
    const p = buildProject();
    const a = render(p, 1.2);
    const b = render(p, 1.2);
    expect(a.length).toBeGreaterThan(20);
    expect(a).toEqual(b);
  });

  it("menggambar background proyek dan menghormati forceTransparent", () => {
    const p = buildProject();
    p.bg = "#123456";
    clearTimelineCaches();
    const canvas = new RecordingCanvas(1280, 720);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("mock ctx tidak tersedia");
    renderTimelineFrame(ctx, { project: p, assets: assetStore, getTemplate }, 1.2, 1280, 720);
    expect(canvas.calls.join("|")).toContain("fillStyle=#123456");
    clearTimelineCaches();
    const canvas2 = new RecordingCanvas(1280, 720);
    const ctx2 = canvas2.getContext("2d");
    if (!ctx2) throw new Error("mock ctx tidak tersedia");
    renderTimelineFrame(ctx2, { project: p, assets: assetStore, getTemplate, forceTransparent: true }, 1.2, 1280, 720);
    expect(canvas2.calls.join("|")).not.toContain("fillStyle=#123456");
    p.bg = "transparent";
    const transparentBg = render(p, 1.2);
    expect(canvas2.calls).toEqual(transparentBg);
  });

  it("klip di luar rentang waktu dan track tersembunyi tidak digambar", () => {
    const p = buildProject();
    const before = render(p, 0.2);
    const during = render(p, 1.2);
    const after = render(p, 3.5);
    expect(during.length).toBeGreaterThan(before.length);
    expect(after).not.toEqual(during);
    p.tracks[0].hidden = true;
    const hidden = render(p, 1.2);
    expect(hidden).not.toEqual(during);
    expect(hidden.length).toBeLessThan(during.length);
  });

  it("transform klip (posisi & skala) mempengaruhi hasil komposisi", () => {
    const p = buildProject();
    const base = render(p, 1.2);
    const text = p.tracks[0].clips.find((c) => c.kind === "text");
    if (!text) throw new Error("klip teks tidak ada");
    text.x = 240;
    text.y = -120;
    text.scale = 1.6;
    text.opacity = 0.7;
    const moved = render(p, 1.2);
    expect(moved).not.toEqual(base);
    expect(moved.join("|")).toContain("translate(");
  });
});
