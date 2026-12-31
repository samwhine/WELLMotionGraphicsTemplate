"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button as GlisseButton } from "glisse";
import { Clapperboard, Search, ShieldCheck, X } from "lucide-react";
import { getTemplate, listCategories } from "@/templates/registry";
import { templateGroups, templateMatches } from "@/lib/template-utils";
import { openTemplateRoute } from "@/lib/navigation";
import { formatSeconds } from "@/lib/utils";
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
    openTemplateRoute(id);
  };

  const total = groups.reduce((sum, g) => sum + g.count, 0);
  const categories = listCategories();
  const activeLabel = categories.find((c) => c.id === category)?.label;

  return (
    <div className="min-h-screen bg-grouped" data-testid="gallery-view">
      <header className="glass-bar sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-7">
          <Link href="/" className="flex shrink-0 items-center rounded-lg" data-testid="brand-logo">
            <Image src="/well-logo.png" alt="WELL Motion" width={1051} height={266} priority className="h-6 w-auto sm:h-7" />
          </Link>
          <nav className="flex items-center gap-1.5" aria-label="Navigasi utama">
            <Link href="/check" className="btn btn-plain btn-sm" data-testid="nav-check">
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Cek browser</span>
              <span className="sm:hidden">Cek</span>
            </Link>
            <Link href="/studio" className="btn btn-ghost btn-sm" data-testid="nav-studio">
              <Clapperboard className="h-4 w-4" />
              Studio
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-20 pt-5 sm:px-7 sm:pt-7">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <div>
            <h1 className="text-[34px] font-bold leading-tight tracking-[-0.025em] text-label sm:text-[40px]">Template</h1>
            <p className="mt-1 text-[15px] text-label-2">
              {total} template · {categories.length} kategori · semua diproses di browser
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <label className="relative block max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-label-3" />
            <input
              type="search"
              className="input search-field h-10 rounded-xl pl-9 pr-10 text-[15px]"
              style={{ paddingLeft: "2.25rem", paddingRight: "2.5rem" }}
              placeholder="Cari template, kategori, atau kata kunci"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari template"
              data-testid="gallery-search"
            />
            {query ? (
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-label-2 hover:bg-fill-2 hover:text-label"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </label>
          <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap" role="tablist" aria-label="Filter kategori">
              <button
                type="button"
                role="tab"
                aria-selected={category === "all"}
                className="chip"
                onClick={() => setCategory("all")}
                data-testid="gallery-cat-all"
              >
                Semua <span className="text-[11px] opacity-70">{total}</span>
              </button>
              {categories.map((c) => {
                const count = groups.find((g) => g.category === c.id)?.count ?? 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={category === c.id}
                    className="chip"
                    onClick={() => setCategory(c.id)}
                    data-testid={`gallery-cat-${c.id}`}
                  >
                    {c.label} <span className="text-[11px] opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-label">
            {query.trim() ? (
              <>Hasil untuk &ldquo;{query.trim()}&rdquo;</>
            ) : category === "all" ? (
              "Semua template"
            ) : (
              (activeLabel ?? "Template")
            )}
          </h2>
          <span className="text-[13px] tabular-nums text-label-2" data-testid="gallery-count">
            {matches.length} template
          </span>
        </div>

        {matches.length === 0 ? (
          <div className="panel mt-3 p-10 text-center" data-testid="gallery-empty">
            <div className="text-[17px] font-semibold text-label">Tidak ada template yang cocok</div>
            <p className="mx-auto mt-1.5 max-w-md text-[14px] leading-relaxed text-label-2">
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
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" data-testid="gallery-grid">
            {matches.map((tpl) => {
              const dur = tpl.getDuration(tpl.defaults);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => open(tpl.id)}
                  data-testid={`template-card-${tpl.id}`}
                  data-category={tpl.category}
                  className="group panel overflow-hidden p-2 text-left transition duration-200 hover:-translate-y-0.5 hover:border-label-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-grouped">
                    <TemplateThumb template={tpl} width={360} fit="contain" />
                    <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                      {tpl.categoryLabel}
                    </span>
                    {tpl.exportKind === "feed" ? (
                      <span className="absolute right-2 top-2 rounded-full bg-green px-2 py-0.5 text-[10px] font-semibold text-white">
                        Feed · ZIP gambar
                      </span>
                    ) : null}
                  </div>
                  <div className="px-1.5 pb-1 pt-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[16px] font-semibold leading-snug tracking-[-0.01em] text-label">{tpl.name}</h3>
                      <span className="mt-0.5 flex-none text-[12px] tabular-nums text-label-2">
                        {tpl.exportKind === "feed" ? "statis" : formatSeconds(dur, 1)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 min-h-[2.6em] text-[13px] leading-relaxed text-label-2">{tpl.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-label-2">
                      {(tpl.ratios ?? ["16:9", "9:16", "1:1", "4:5"]).map((r) => (
                        <span key={r} className="rounded-md bg-fill-2 px-1.5 py-0.5 font-medium">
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

        <footer className="mt-12 border-t border-separator pt-5 text-[12px] leading-relaxed text-label-2">
          Semua render, preset, dan export berjalan lokal di browser memakai Canvas 2D + WebCodecs. Tidak ada akun,
          unggahan, atau penyimpanan permanen — muat ulang halaman berarti mulai dari awal.
        </footer>
      </main>
    </div>
  );
}
