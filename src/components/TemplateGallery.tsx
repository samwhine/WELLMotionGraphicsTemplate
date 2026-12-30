"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button as GlisseButton } from "glisse";
import { Clapperboard, Film, Search, X } from "lucide-react";
import { getTemplate, listCategories } from "@/templates/registry";
import { templateGroups, templateMatches } from "@/lib/template-utils";
import { useEditorStore } from "@/state/editorStore";
import { cn, formatSeconds } from "@/lib/utils";
import { TemplateThumb } from "./Thumbs";

export function TemplateGallery() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const groups = useMemo(() => templateGroups(), []);
  const matches = useMemo(() => {
    return groups
      .filter((g) => category === "all" || g.category === category)
      .flatMap((g) => g.items.filter((t) => templateMatches(t, query)));
  }, [groups, category, query]);

  const open = (id: string) => {
    const tpl = getTemplate(id);
    if (!tpl) return;
    useEditorStore.getState().open(id);
  };

  const total = groups.reduce((sum, g) => sum + g.count, 0);

  return (
    <div className="min-h-screen" data-testid="gallery-view">
      <header className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 pb-2 pt-5 sm:px-7">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex shrink-0 items-center rounded-lg" data-testid="brand-logo">
            <Image src="/well-logo.png" alt="WELL Motion" width={1051} height={266} priority className="h-7 w-auto sm:h-8" />
          </Link>
          <span className="hidden text-[11px] text-white/45 sm:inline">Motion graphics template</span>
        </div>
        <nav className="flex items-center gap-1.5" aria-label="Navigasi utama">
          <Link href="/check" className="btn btn-ghost btn-sm" data-testid="nav-check">
            Cek browser
          </Link>
          <Link href="/studio" className="btn btn-ghost btn-sm" data-testid="nav-studio">
            <Clapperboard className="h-3.5 w-3.5" />
            Studio
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1480px] px-4 pb-16 pt-4 sm:px-7">
        <section className="relative overflow-hidden rounded-[28px] border border-white/8 bg-gradient-to-br from-white/[0.055] via-white/[0.02] to-transparent p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="relative max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-sky-100/85">
              <Film className="h-3.5 w-3.5" />
              {total} template · 10 kategori · 100% di browser
            </div>
            <h1 className="text-balance text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              Motion graphics rapi, <span className="bg-gradient-to-r from-sky-300 via-white to-indigo-200 bg-clip-text text-transparent">tanpa aplikasi berat.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
              Pilih template, ganti teks, foto, dan warna, lalu ekspor MP4, WebM transparan, atau PNG sequence. Butuh
              lebih? Bawa hasil editan ke Studio timeline untuk digabung dengan video dan audio.
            </p>
          </div>

          <div className="relative mt-7 flex flex-col gap-3">
            <label className="relative block max-w-xl">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
              <input
                type="search"
                className="input h-11 rounded-2xl pl-10 pr-10"
                style={{ paddingLeft: "2.5rem", paddingRight: "2.5rem", borderRadius: "1rem" }}
                placeholder="Cari template, kategori, atau kata kunci…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari template"
                data-testid="gallery-search"
              />
              {query ? (
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/45 hover:bg-white/10 hover:text-white"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </label>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter kategori">
              <button
                type="button"
                role="tab"
                aria-selected={category === "all"}
                className={cn("chip", category === "all" && "!border-sky-300/60 !bg-sky-400/20 !text-sky-100")}
                onClick={() => setCategory("all")}
                data-testid="gallery-cat-all"
              >
                Semua <span className="font-mono text-[10px] opacity-60">{total}</span>
              </button>
              {listCategories().map((c) => {
                const count = groups.find((g) => g.category === c.id)?.count ?? 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={category === c.id}
                    className={cn("chip", category === c.id && "!border-sky-300/60 !bg-sky-400/20 !text-sky-100")}
                    onClick={() => setCategory(c.id)}
                    data-testid={`gallery-cat-${c.id}`}
                  >
                    {c.label} <span className="font-mono text-[10px] opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="mt-6 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white/75">
            {query.trim() ? (
              <>
                Hasil untuk <span className="text-white">“{query.trim()}”</span>
              </>
            ) : category === "all" ? (
              "Semua template"
            ) : (
              (listCategories().find((c) => c.id === category)?.label ?? "Template")
            )}
          </h2>
          <span className="font-mono text-xs text-white/40" data-testid="gallery-count">
            {matches.length} template
          </span>
        </div>

        {matches.length === 0 ? (
          <div className="panel mt-4 p-10 text-center" data-testid="gallery-empty">
            <div className="text-base font-semibold">Tidak ada template yang cocok</div>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/50">
              Coba kata kunci lain seperti &ldquo;chat&rdquo;, &ldquo;kolase&rdquo;, &ldquo;chart&rdquo;, atau hapus filter kategori.
            </p>
            <GlisseButton
              variant="filled"
              size="md"
              className="mt-5"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Tampilkan semua template
            </GlisseButton>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="gallery-grid">
            {matches.map((tpl) => {
              const dur = tpl.exportKind === "feed" ? tpl.getDuration(tpl.defaults) : tpl.getDuration(tpl.defaults);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => open(tpl.id)}
                  data-testid={`template-card-${tpl.id}`}
                  data-category={tpl.category}
                  className="group panel overflow-hidden p-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-sky-300/35 hover:shadow-[0_28px_70px_-30px_rgba(10,132,255,0.55)] focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/8 bg-[#0a0c12]">
                    <TemplateThumb template={tpl} width={360} fit="contain" />
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-white/12 bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/75 backdrop-blur">
                      {tpl.categoryLabel}
                    </span>
                    {tpl.exportKind === "feed" ? (
                      <span className="absolute right-2.5 top-2.5 rounded-full border border-emerald-300/30 bg-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-50 backdrop-blur">
                        Feed · ZIP gambar
                      </span>
                    ) : null}
                  </div>
                  <div className="px-1.5 pb-1 pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-bold tracking-tight text-white group-hover:text-sky-100">{tpl.name}</h3>
                      <span className="mt-0.5 flex-none font-mono text-[11px] text-white/40">
                        {tpl.exportKind === "feed" ? "statis" : formatSeconds(dur, 1).replace(" dtk", " dtk")}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 min-h-[2.4em] text-xs leading-relaxed text-white/50">{tpl.description}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] text-white/40">
                      {(tpl.ratios ?? ["16:9", "9:16", "1:1", "4:5"]).map((r) => (
                        <span key={r} className="rounded-md border border-white/8 bg-white/[0.03] px-1.5 py-0.5 font-mono">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <footer className="mt-12 border-t border-white/8 pt-6 text-xs leading-relaxed text-white/40">
          Semua render, preset, dan export berjalan lokal di browser memakai Canvas 2D + WebCodecs. Tidak ada akun,
          unggahan, atau penyimpanan permanen — muat ulang halaman berarti mulai dari awal.
        </footer>
      </main>
    </div>
  );
}
