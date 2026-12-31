"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Check, Palette } from "lucide-react";
import { getTemplate, templatePath, TEMPLATES, listCategories } from "@/templates/registry";
import { TemplateThumb } from "./Thumbs";

const FEATURED_IDS = [
  "ios-call-banner",
  "ios-chat",
  "ios-control-center",
  "ios-music-player",
  "wa-chat",
  "x-post-card",
  "masonry",
  "photo-strip",
  "match-cut-news",
  "polaroid",
];
const FEATURED = FEATURED_IDS.map((id) => getTemplate(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

const FEATURES = [
  {
    title: "Ready to use templates",
    desc: "Chat, notifications, photo collages, charts, titles, tutorials, and iOS UI. Everything can be edited immediately without starting from scratch.",
  },
  {
    title: "Edit all parameters",
    desc: "Text, color, font, duration, entry/exit animation, even photo position, complete with undo/redo and reset.",
  },
  {
    title: "Sharp exports",
    desc: "MP4, transparent WebM, PNG sequence, or JPG. The live carousel feed is a ZIP of images ready to upload.",
  },
  {
    title: "Studio timeline",
    desc: "Combine video, audio, images, text, and templates in one multi-track timeline with keyframes.",
  },
  {
    title: "19 local fonts",
    desc: "Offline font choices that can be installed globally to all templates, or follow the default typography for each template.",
  },
  {
    title: "100% local",
    desc: "No accounts, uploads, analytics, or permanent storage. All rendering and export in the browser.",
  },
];

/** Old bookmarked links: /?template=<id> → /template/<id>/ (or the gallery for unknown ids). */
function LegacyRedirect() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const legacy = url.searchParams.get("template");
    if (legacy === null) return;
    const tpl = getTemplate(legacy);
    window.location.replace(tpl ? templatePath(legacy) : "/templates/");
  }, []);
  return null;
}

export function LandingPage() {
  const total = TEMPLATES.length;
  const categories = listCategories().length;

  return (
    <div className="min-h-screen bg-grouped" data-testid="landing-view">
      <LegacyRedirect />
      <header className="glass-bar sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-2.5 sm:px-7">
          <Link href="/" className="flex shrink-0 items-center rounded-lg" data-testid="landing-logo">
            <Image src="/well-logo.png" alt="WELL Motion" width={1051} height={266} priority className="h-6 w-auto sm:h-7" />
          </Link>
          <nav className="flex items-center gap-1.5" aria-label="Navigasi utama">
            <Link href="/templates/" className="btn btn-plain btn-sm" data-testid="landing-nav-templates">
              Gallery
            </Link>
            <span className="hidden sm:inline-flex">
              <Link href="/studio" className="btn btn-plain btn-sm" data-testid="landing-nav-studio">
                Studio
              </Link>
            </span>
            <span className="hidden sm:inline-flex">
              <Link href="/check" className="btn btn-plain btn-sm">
                Browser check
              </Link>
            </span>
            <Link href="/templates/" className="btn btn-primary btn-sm" data-testid="landing-cta">
              Browse templates
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section>
          <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pb-12 pt-10 sm:px-7 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
            <div>
              <h1 className="text-[40px] font-bold leading-[1.05] tracking-[-0.03em] text-label sm:text-[58px]">
                Motion graphics,
                <span className="text-accent">ready to use</span>.
              </h1>
              <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-label-2 sm:text-[19px]">
                {total} templates across {categories} categories. Pick one, make it yours, export.
                Everything runs in your browser: no heavy apps, no file uploads.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link href="/templates/" className="btn btn-primary h-11 px-5 text-[15px]" data-testid="landing-hero-cta">
                  Browse {total} templates
                </Link>
                <Link href="/studio" className="btn btn-ghost h-11 px-5 text-[15px]" data-testid="landing-hero-studio">
                  <Palette className="h-4 w-4" />
                  Open Studio
                </Link>
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-label-2">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green-text" /> Free
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green-text" /> No account
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green-text" /> No uploads
                </li>
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[560px]">
              <div className="panel relative z-10 overflow-hidden rounded-[26px] p-2">
                {FEATURED[0] ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-grouped">
                    <TemplateThumb template={FEATURED[0]} width={720} fit="cover" />
                  </div>
                ) : null}
              </div>
              <div className="panel absolute -bottom-6 -left-3 z-20 hidden w-[42%] overflow-hidden rounded-[18px] p-1.5 shadow-[var(--shadow-float)] sm:block">
                {FEATURED[1] ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-grouped">
                    <TemplateThumb template={FEATURED[1]} width={360} fit="cover" />
                  </div>
                ) : null}
              </div>
              <div className="panel absolute -right-2 -top-5 z-20 hidden w-[36%] overflow-hidden rounded-[18px] p-1.5 shadow-[var(--shadow-float)] sm:block">
                {FEATURED[2] ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-grouped">
                    <TemplateThumb template={FEATURED[2]} width={320} fit="cover" />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* Showcase first: show the product before talking about it */}
        <section className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-7 sm:pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[28px] font-bold tracking-[-0.02em] text-label sm:text-[34px]">Template highlights</h2>
              <p className="mt-2 text-[16px] text-label-2">
                {total} templates in {categories} categories, from iOS screens to collages, charts, and title cards.
              </p>
            </div>
            <Link href="/templates/" className="btn btn-ghost btn-sm">
              View all templates
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {FEATURED.map((tpl) => (
              <Link
                key={tpl.id}
                href={templatePath(tpl.id)}
                className="panel group overflow-hidden p-1.5 transition duration-200 hover:-translate-y-0.5 hover:border-label-3"
                data-testid={`landing-card-${tpl.id}`}
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-grouped">
                  <TemplateThumb template={tpl} width={320} fit="cover" />
                </div>
                <div className="px-1.5 pb-1 pt-2">
                  <div className="truncate text-[14px] font-semibold text-label">{tpl.name}</div>
                  <div className="truncate text-[12px] text-label-2">{tpl.categoryLabel}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Features: one lead card plus a compact list, so hierarchy reads at a glance */}
        <section className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-7 sm:pt-20">
          <div className="max-w-2xl">
            <h2 className="text-[28px] font-bold tracking-[-0.02em] text-label sm:text-[34px]">Everything you need for content</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-label-2 sm:text-[17px]">
              Templates, an editor, a timeline, and export, all in one browser tab.
            </p>
          </div>
          <div className="mt-6 grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr]">
            {FEATURES.map((f, i) => {
              const lead = i === 0;
              return (
                <div
                  key={f.title}
                  className={
                    lead
                      ? "panel flex flex-col justify-end p-6 lg:row-span-2"
                      : "panel flex flex-col justify-center p-4"
                  }
                >
                  <h3 className={lead ? "text-[24px] font-semibold tracking-[-0.02em] text-label" : "text-[15px] font-semibold text-label"}>
                    {f.title}
                  </h3>
                  <p className={lead ? "mt-2 max-w-md text-[15px] leading-relaxed text-label-2" : "mt-1 text-[13px] leading-relaxed text-label-2"}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1240px] px-4 pt-14 pb-16 sm:px-7 sm:pt-20">
          <div className="panel flex flex-wrap items-center justify-between gap-5 p-7 sm:p-10">
            <div className="max-w-xl">
              <h2 className="text-[26px] font-bold tracking-[-0.02em] text-label sm:text-[32px]">Pick a template and export today</h2>
              <p className="mt-2 text-[16px] leading-relaxed text-label-2">
                Open the gallery, pick a template, and export in minutes. All in this browser.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/templates/" className="btn btn-primary h-11 px-5 text-[15px]">
                Browse the gallery
              </Link>
              <Link href="/studio" className="btn btn-ghost h-11 px-5 text-[15px]">
                <Palette className="h-4 w-4" />
                Studio
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-separator">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-[13px] text-label-2 sm:px-7">
          <span>WELL Motion: all rendering and export runs locally in the browser.</span>
          <nav className="flex items-center gap-4" aria-label="Tautan footer">
            <Link href="/templates/" className="hover:text-label">
              Gallery
            </Link>
            <Link href="/studio" className="hover:text-label">
              Studio
            </Link>
            <Link href="/check" className="hover:text-label">
              Browser check
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
