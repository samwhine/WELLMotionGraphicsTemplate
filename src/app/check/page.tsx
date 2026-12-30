"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Button, Glass, SegmentedControl, Slider, Switch } from "glisse";
import { ArrowLeft, CheckCircle2, Clapperboard, Download, Film, Music2, Sparkles, Type, XCircle } from "lucide-react";
import { probeExportCapabilities, type ExportCapabilities } from "@/engine/export";
import { drawPlatformIcon, PLATFORMS, type PlatformId } from "@/engine/icons";
import { useFontsReady } from "@/lib/hooks";
import { TEMPLATES, validateRegistry } from "@/templates/registry";

interface FontStatus {
  label: string;
  family: string;
  ok: boolean;
}

function PlatformStrip({ fontsReady }: { fontsReady: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ids = Object.keys(PLATFORMS) as PlatformId[];

  useEffect(() => {
    if (!fontsReady) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const cells = ids.length;
    const cell = W / cells;
    ids.forEach((id, i) => {
      const cx = cell * i + cell / 2;
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.beginPath();
      ctx.roundRect(cell * i + 6, 10, cell - 12, H - 46, 18);
      ctx.fill();
      drawPlatformIcon(ctx, id, cx, H / 2 - 12, 38, "#ffffff");
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "500 12px 'Inter Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(PLATFORMS[id].title, cx, H - 16);
    });
  }, [fontsReady, ids]);

  return (
    <canvas
      ref={ref}
      width={880}
      height={110}
      className="block w-full max-w-full rounded-xl border border-white/10 bg-black/30"
      data-testid="check-platforms"
      aria-label="Logo platform dari simple-icons"
    />
  );
}

function CheckCard({
  title,
  ok,
  testId,
  children,
}: {
  title: string;
  ok?: boolean;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-4" data-testid={testId} data-ok={ok === undefined ? undefined : ok ? "true" : "false"}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {ok === undefined ? null : ok ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> siap
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
            <XCircle className="h-3.5 w-3.5" /> belum
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

export default function CheckPage() {
  const fontsReady = useFontsReady();
  const [fonts, setFonts] = useState<FontStatus[]>([
    { label: "Inter Variable", family: "'Inter Variable'", ok: false },
    { label: "Noto Color Emoji", family: "'Noto Color Emoji'", ok: false },
  ]);
  const [caps, setCaps] = useState<ExportCapabilities | null>(null);
  const [capError, setCapError] = useState<string | null>(null);
  const [segment, setSegment] = useState("glass");
  const [toggle, setToggle] = useState(true);
  const [slide, setSlide] = useState(64);
  const registryErrors = validateRegistry();
  const registryOk = registryErrors.length === 0;

  useEffect(() => {
    const families: [string, string][] = [
      ["Inter Variable", "'Inter Variable'"],
      ["Noto Color Emoji", "'Noto Color Emoji'"],
    ];
    const check = () => {
      setFonts(
        families.map(([label, family]) => ({
          label,
          family,
          ok: typeof document !== "undefined" && document.fonts.check(`16px ${family}`),
        })),
      );
    };
    check();
    void document.fonts.ready.then(check);
  }, []);

  useEffect(() => {
    let alive = true;
    probeExportCapabilities(1920, 1080, 30)
      .then((c) => {
        if (alive) setCaps(c);
      })
      .catch((err: unknown) => {
        if (alive) setCapError(err instanceof Error ? err.message : "Gagal memeriksa encoder.");
      });
    return () => {
      alive = false;
    };
  }, []);

  const fontsOk = fonts.every((f) => f.ok);
  const barrierCount = caps ? [caps.avc, caps.vp9, caps.aac, caps.opus].filter(Boolean).length : 0;

  return (
    <div className="min-h-screen" data-testid="check-page">
      <header className="sticky top-0 z-20 border-b border-white/8 bg-[#08090d]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="btn btn-ghost btn-sm" data-testid="check-back">
            <ArrowLeft className="h-4 w-4" />
            Galeri
          </Link>
          <Image
            src="/well-logo.png"
            alt="WELL Motion"
            width={1051}
            height={266}
            className="h-5 w-auto flex-none sm:h-7"
            data-testid="check-logo"
          />
          <h1 className="min-w-0 text-[13px] font-bold leading-tight sm:text-base">Pemeriksaan browser &amp; library</h1>
          <span className="ml-auto hidden text-[11px] text-white/40 sm:inline">/check · lokal, tanpa unggahan</span>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1200px] gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <CheckCard title="Font (fontsource)" ok={fontsOk} testId="check-fonts">
          <div className="grid gap-2">
            {fonts.map((f) => (
              <div
                key={f.label}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2"
                data-testid={`check-font-${f.label.toLowerCase().replace(/\s+/g, "-")}`}
                data-ok={f.ok ? "true" : "false"}
              >
                <span style={{ fontFamily: f.family }} className="text-base font-semibold">
                  {f.label} — Halo 123 👋
                </span>
                {f.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                ) : (
                  <XCircle className="h-4 w-4 text-amber-300" />
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-white/40">
            Teks di canvas tetap memakai Inter Variable + Noto Color Emoji setelah font selesai dimuat.
          </p>
        </CheckCard>

        <CheckCard title="simple-icons (logo platform)" ok={fontsReady} testId="check-simple-icons">
          <PlatformStrip fontsReady={fontsReady} />
          <p className="mt-2 text-[11px] leading-relaxed text-white/40">
            {Object.keys(PLATFORMS).length} merek resmi digambar dari path SVG simple-icons (24×24 viewBox).
          </p>
        </CheckCard>

        <CheckCard title="Ikon Lucide" testId="check-lucide">
          <div className="flex flex-wrap gap-2" data-testid="check-lucide-row">
            {[Sparkles, Film, Clapperboard, Download, Music2, Type].map((Icon, i) => (
              <span
                key={i}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-sky-200"
              >
                <Icon className="h-5 w-5" />
              </span>
            ))}
          </div>
        </CheckCard>

        <CheckCard title="Glisse (Liquid Glass)" testId="check-glisse">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500/35 via-indigo-500/25 to-fuchsia-500/25 p-4">
            <Glass variant="regular" interactive className="flex flex-wrap items-center gap-2 rounded-2xl p-3">
              <Button variant="filled" size="sm" data-testid="glisse-btn-filled">
                Simpan
              </Button>
              <Button variant="glass" size="sm" data-testid="glisse-btn-glass">
                Batal
              </Button>
              <Button variant="glass" size="sm" destructive data-testid="glisse-btn-destructive">
                Hapus
              </Button>
              <Button variant="glass" size="sm" loading data-testid="glisse-btn-loading">
                Memuat
              </Button>
            </Glass>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <SegmentedControl
                items={[
                  { value: "glass", label: "Glass" },
                  { value: "solid", label: "Solid" },
                  { value: "gradient", label: "Gradient" },
                ]}
                value={segment}
                onValueChange={(v) => setSegment(v ?? "glass")}
                size="sm"
              />
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
                <span className="text-xs text-white/70">Aktif</span>
                <Switch checked={toggle} onCheckedChange={setToggle} aria-label="Contoh switch Glisse" />
              </div>
              <div className="flex min-w-[150px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
                <Slider
                  min={0}
                  max={100}
                  step={1}
                  value={slide}
                  onValueChange={(v) => setSlide(Array.isArray(v) ? Number(v[0]) : v)}
                  aria-label="Contoh slider Glisse"
                />
                <span className="w-8 text-right font-mono text-xs text-white/70">{slide}</span>
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-white/40">
            Segmen: {segment} · switch: {toggle ? "nyala" : "mati"} · slider: {slide}
          </p>
        </CheckCard>

        <CheckCard title="Motion (animasi UI)" testId="check-motion">
          <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-2xl border border-white/8 bg-black/25">
            <motion.div
              data-testid="check-motion-box"
              className="flex items-center gap-2 rounded-xl border border-sky-300/40 bg-sky-400/20 px-4 py-2 text-xs font-semibold text-sky-100"
              initial={{ opacity: 0, y: 14, scale: 0.9 }}
              animate={{ opacity: [0, 1, 1, 0], y: [14, 0, 0, -10], scale: [0.9, 1, 1, 0.96] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles className="h-4 w-4" />
              Motion aktif
            </motion.div>
          </div>
        </CheckCard>

        <CheckCard
          title="Encoder WebCodecs (Mediabunny)"
          ok={caps ? caps.mp4 || caps.webmAlpha : undefined}
          testId="check-caps"
        >
          {capError ? (
            <div className="text-sm text-red-200">{capError}</div>
          ) : caps ? (
            <div className="space-y-1.5 font-mono text-xs" data-testid="check-caps-list">
              {(
                [
                  ["avc", "H.264 video (MP4)", caps.avc],
                  ["vp9", "VP9 video (WebM alpha)", caps.vp9],
                  ["aac", "AAC audio (MP4)", caps.aac],
                  ["opus", "Opus audio (WebM)", caps.opus],
                  ["mp4", "Export MP4", caps.mp4],
                  ["webm-alpha", "Export WebM transparan", caps.webmAlpha],
                  ["mp4Audio", "MP4 + audio", caps.mp4Audio],
                  ["webmAudio", "WebM + audio", caps.webmAudio],
                ] as const
              ).map(([key, label, ok]) => (
                <div key={key} className="flex items-center justify-between gap-2" data-testid={`cap-${key}`} data-ok={ok ? "true" : "false"}>
                  <span className="text-white/65">{label}</span>
                  <span className={ok ? "text-emerald-300" : "text-amber-300"}>{ok ? "didukung" : "tidak tersedia"}</span>
                </div>
              ))}
              <p className="pt-1 font-sans text-[11px] leading-relaxed text-white/40">
                {barrierCount}/4 encoder dasar tersedia di browser ini. ZIP PNG sequence, PNG, dan JPG selalu tersedia
                tanpa WebCodecs.
              </p>
            </div>
          ) : (
            <div className="text-xs text-white/45">Memeriksa encoder video &amp; audio…</div>
          )}
        </CheckCard>

        <CheckCard title="Registry template" ok={registryOk} testId="check-registry">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono">{TEMPLATES.length} template</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono">
              {new Set(TEMPLATES.map((t) => t.category)).size} kategori
            </span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono">
              {TEMPLATES.filter((t) => t.exportKind === "feed").length} feed
            </span>
          </div>
          {registryOk ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Semua schema default &amp; id unik valid.
            </p>
          ) : (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-red-200" data-testid="check-registry-problems">
              {registryErrors.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </CheckCard>
      </main>
    </div>
  );
}
