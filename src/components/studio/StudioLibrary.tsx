"use client";

import { useMemo, useRef, useState } from "react";
import {
  Clapperboard,
  FileAudio,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { ACCEPTED_MEDIA, importMediaFile, unsupportedReason, type ImportedKind } from "@/engine/media";
import { useStudioStore, type MediaAssetRecord } from "@/state/studioStore";
import { useUiStore } from "@/state/uiStore";
import { TEMPLATES } from "@/templates/registry";
import { templateMatches } from "@/lib/template-utils";
import { cn, formatSeconds } from "@/lib/utils";

type LibraryTab = "templates" | "media" | "text";

function kindLabel(kind: ImportedKind): string {
  if (kind === "video") return "Video";
  if (kind === "audio") return "Audio";
  return "Gambar";
}

function AssetThumb({ asset }: { asset: MediaAssetRecord }) {
  if (asset.thumbnail) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={asset.thumbnail}
        alt=""
        className="h-full w-full object-cover"
        draggable={false}
      />
    );
  }
  const Icon = asset.kind === "audio" ? FileAudio : asset.kind === "video" ? FileVideo : ImageIcon;
  return (
    <span className="flex h-full w-full items-center justify-center bg-white/5 text-white/50">
      <Icon className="h-4 w-4" />
    </span>
  );
}

function MediaSection({ onAdded }: { onAdded: () => void }) {
  const assets = useStudioStore((s) => s.assets);
  const importing = useStudioStore((s) => s.importing);
  const importError = useStudioStore((s) => s.importError);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const importFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const store = useStudioStore.getState();
    store.setImportState(true, null);
    let added = 0;
    const errors: string[] = [];
    for (const file of files) {
      const quick = unsupportedReason(file);
      if (quick) {
        errors.push(quick);
        continue;
      }
      try {
        const imported = await importMediaFile(file);
        useStudioStore.getState().addMediaAsset({ ...imported });
        added += 1;
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Gagal mengimpor "${file.name}".`);
      }
    }
    if (errors.length > 0) {
      useStudioStore.getState().setImportState(false, errors[0]);
      useUiStore.getState().showToast(errors[0], "error");
    } else {
      useStudioStore.getState().setImportState(false, null);
    }
    if (added > 0) {
      useUiStore
        .getState()
        .showToast(
          added === 1 ? "1 media diimpor ke timeline." : `${added} media diimpor ke timeline.`,
          "success",
        );
      onAdded();
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const readd = (asset: MediaAssetRecord) => {
    const id = useStudioStore.getState().addMediaAsset({ ...asset });
    if (id) {
      useUiStore.getState().showToast(`"${asset.name}" ditambahkan lagi di playhead.`, "success");
      onAdded();
    }
  };

  const remove = (asset: MediaAssetRecord) => {
    const res = useStudioStore.getState().removeAsset(asset.id);
    if (!res.ok) {
      useUiStore.getState().showToast(res.reason ?? "Media tidak bisa dihapus.", "error");
      return;
    }
    useUiStore.getState().showToast(`"${asset.name}" dihapus dari bin media.`, "info");
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "rounded-2xl border border-dashed p-3 text-center transition",
          dragging ? "border-sky-300/70 bg-sky-400/10" : "border-white/12 bg-white/[0.02]",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          void importFiles(Array.from(e.dataTransfer.files));
        }}
        data-testid="studio-dropzone"
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_MEDIA}
          className="sr-only"
          aria-label="Impor video, gambar, atau audio"
          data-testid="studio-import-input"
          onChange={(e) => void importFiles(Array.from(e.target.files ?? []))}
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={importing}
          onClick={() => inputRef.current?.click()}
          data-testid="studio-import-btn"
        >
          {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {importing ? "Mengimpor…" : "Impor video / gambar / audio"}
        </button>
        <div className="mt-2 text-[11px] leading-relaxed text-white/40">
          Atau seret &amp; lepas file ke sini. Video MP4 (H.264), WebM, MOV, gambar, audio MP3/WAV/M4A. File tetap di
          memori browser dan klip baru ditaruh di posisi playhead.
        </div>
      </div>

      {importError ? (
        <div
          className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px] leading-relaxed text-red-100"
          role="alert"
          data-testid="studio-import-error"
        >
          {importError}
        </div>
      ) : null}

      {assets.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 text-center text-xs text-white/40">
          Bin media kosong. Impor file untuk mulai menggabungkan video, gambar, dan audio.
        </div>
      ) : (
        <div className="space-y-2" data-testid="studio-media-list">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="panel-soft flex items-center gap-2.5 p-2"
              data-testid={`media-item-${asset.id}`}
            >
              <div className="h-12 w-[72px] flex-none overflow-hidden rounded-lg border border-white/10 bg-black/30">
                <AssetThumb asset={asset} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-white/85" title={asset.name}>
                  {asset.name}
                </div>
                <div className="mt-0.5 truncate text-[10px] text-white/45">
                  {kindLabel(asset.kind)}
                  {asset.kind !== "image" ? ` · ${formatSeconds(asset.duration, 1)}` : ""}
                  {asset.kind === "image" ? ` · ${asset.width}×${asset.height}` : ""}
                  {asset.kind === "video" && asset.width > 0 ? ` · ${asset.width}×${asset.height}` : ""}
                  {asset.codec ? ` · ${asset.codec}` : ""}
                </div>
              </div>
              <button
                type="button"
                className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-white/10 text-white/60 transition hover:border-sky-300/40 hover:bg-sky-400/15 hover:text-sky-100"
                aria-label={`Tambah lagi ${asset.name} ke timeline`}
                title="Tambah lagi ke timeline di posisi playhead"
                data-testid={`media-add-${asset.id}`}
                onClick={() => readd(asset)}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-white/10 text-white/50 transition hover:border-red-400/40 hover:bg-red-400/15 hover:text-red-200"
                aria-label={`Hapus ${asset.name} dari bin media`}
                title="Hapus dari bin media (klip di timeline harus dihapus dulu)"
                data-testid={`media-remove-${asset.id}`}
                onClick={() => remove(asset)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudioLibrary({ onAdded }: { onAdded: () => void }) {
  const [tab, setTab] = useState<LibraryTab>("templates");
  const [query, setQuery] = useState("");
  const matches = useMemo(() => TEMPLATES.filter((t) => templateMatches(t, query)), [query]);

  const addTemplate = (id: string) => {
    useStudioStore.getState().addTemplate(id);
    onAdded();
  };

  const addText = () => {
    const id = useStudioStore.getState().addTextClip();
    if (id) {
      useUiStore.getState().showToast("Klip teks ditambahkan di playhead.", "success");
      onAdded();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="studio-library">
      <div className="grid grid-cols-3 gap-1 border-b border-white/8 p-2" role="tablist" aria-label="Sumber konten Studio">
        {(
          [
            { id: "templates", label: "Template", icon: Clapperboard },
            { id: "media", label: "Media", icon: Upload },
            { id: "text", label: "Teks", icon: Type },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition",
                active
                  ? "border-sky-300/40 bg-sky-400/15 text-sky-100"
                  : "border-transparent text-white/50 hover:bg-white/5 hover:text-white/80",
              )}
              onClick={() => setTab(item.id)}
              data-testid={`studio-lib-${item.id}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3">
        {tab === "templates" ? (
          <div className="space-y-2.5">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
              <input
                type="search"
                className="input input-sm pl-8"
                style={{ paddingLeft: "2rem" }}
                placeholder="Cari template untuk ditambahkan…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari template Studio"
                data-testid="studio-template-search"
              />
            </label>
            <div className="flex items-center justify-between text-[11px] text-white/40">
              <span>{matches.length} template</span>
              <span>Klik untuk menambah di playhead</span>
            </div>
            <div className="space-y-1.5">
              {matches.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="panel-soft flex w-full items-center gap-2.5 p-2 text-left transition hover:border-sky-300/40 hover:bg-sky-400/10"
                  onClick={() => addTemplate(tpl.id)}
                  data-testid={`studio-template-${tpl.id}`}
                  data-template-id={tpl.id}
                >
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-sky-300/20 bg-sky-400/10 text-sky-200">
                    <Clapperboard className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-white/85">{tpl.name}</span>
                    <span className="block truncate text-[10px] text-white/40">
                      {tpl.categoryLabel} ·{" "}
                      {tpl.exportKind === "feed" ? "carousel" : formatSeconds(tpl.getDuration(tpl.defaults), 1)}
                    </span>
                  </span>
                  <Plus className="h-3.5 w-3.5 flex-none text-white/35" />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "media" ? <MediaSection onAdded={onAdded} /> : null}

        {tab === "text" ? (
          <div className="space-y-3">
            <div className="panel-soft p-3">
              <div className="text-xs font-semibold text-white/85">Klip teks</div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/45">
                Teks polos yang bisa dianimasikan dengan transisi masuk/keluar, keyframe, effect, dan warna. Setelah
                ditambahkan, ubah isi, ukuran, dan warna di tab Inspector.
              </p>
              <button type="button" className="btn btn-primary btn-sm mt-3 w-full" onClick={addText} data-testid="studio-add-text">
                <Plus className="h-3.5 w-3.5" />
                Tambah teks di playhead
              </button>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-white/40">
              Tips: tambah teks di atas video dengan memilih track visual paling atas (urutan track di timeline
              menentukan lapisan depan/belakang).
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
