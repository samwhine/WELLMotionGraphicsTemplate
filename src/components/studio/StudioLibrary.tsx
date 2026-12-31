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
    <span className="flex h-full w-full items-center justify-center bg-fill-2 text-label-2">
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
      useUiStore.getState().showToast(`"${asset.name}" added again at the playhead.`, "success");
      onAdded();
    }
  };

  const remove = (asset: MediaAssetRecord) => {
    const res = useStudioStore.getState().removeAsset(asset.id);
    if (!res.ok) {
      useUiStore.getState().showToast(res.reason ?? "Media cannot be deleted.", "error");
      return;
    }
    useUiStore.getState().showToast(`"${asset.name}" removed from the media bin.`, "info");
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "rounded-2xl border border-dashed p-3 text-center transition",
          dragging ? "border-accent bg-tint" : "border-separator bg-fill-2",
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
          aria-label="Import videos, images or audio"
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
          {importing ? "Mengimpor…" : "Import video/image/audio"}
        </button>
        <div className="mt-2 text-[11px] leading-relaxed text-label-2">
          Or drag &amp; drop files here. Video MP4 (H.264), WebM, MOV, images, audio MP3/WAV/M4A. Files stay in browser memory and new clips are placed at the playhead.
        </div>
      </div>

      {importError ? (
        <div
          className="rounded-xl border border-red/30 bg-red/10 px-3 py-2 text-[11px] leading-relaxed text-red"
          role="alert"
          data-testid="studio-import-error"
        >
          {importError}
        </div>
      ) : null}

      {assets.length === 0 ? (
        <div className="rounded-2xl border border-separator bg-fill-2 p-4 text-center text-xs text-label-2">
          The media bin is empty. Import files to start combining video, images, and audio.
        </div>
      ) : (
        <div className="space-y-2" data-testid="studio-media-list">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="panel-soft flex items-center gap-2.5 p-2"
              data-testid={`media-item-${asset.id}`}
            >
              <div className="h-12 w-[72px] flex-none overflow-hidden rounded-lg border border-separator bg-grouped">
                <AssetThumb asset={asset} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-label" title={asset.name}>
                  {asset.name}
                </div>
                <div className="mt-0.5 truncate text-[10px] text-label-2">
                  {kindLabel(asset.kind)}
                  {asset.kind !== "image" ? ` · ${formatSeconds(asset.duration, 1)}` : ""}
                  {asset.kind === "image" ? ` · ${asset.width}×${asset.height}` : ""}
                  {asset.kind === "video" && asset.width > 0 ? ` · ${asset.width}×${asset.height}` : ""}
                  {asset.codec ? ` · ${asset.codec}` : ""}
                </div>
              </div>
              <button
                type="button"
                className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-separator text-label transition hover:border-accent hover:bg-tint hover:text-accent-text"
                aria-label={`Add ${asset.name} to timeline again`}
                title="Add it again to the timeline at the playhead position"
                data-testid={`media-add-${asset.id}`}
                onClick={() => readd(asset)}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-separator text-label-2 transition hover:border-red hover:bg-red/10 hover:text-red"
                aria-label={`Remove ${asset.name} from the media bin`}
                title="Remove from media bin (clips in the timeline must be deleted first)"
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
      useUiStore.getState().showToast("Text clip added in playhead.", "success");
      onAdded();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="studio-library">
      <div className="grid grid-cols-3 gap-1 border-b border-separator p-2" role="tablist" aria-label="Studio content source">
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
                  ? "border-accent bg-tint text-accent-text"
                  : "border-transparent text-label-2 hover:bg-fill-2 hover:text-label",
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
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-label-2" />
              <input
                type="search"
                className="input input-sm pl-8"
                style={{ paddingLeft: "2rem" }}
                placeholder="Look for templates to add…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search for Studio templates"
                data-testid="studio-template-search"
              />
            </label>
            <div className="flex items-center justify-between text-[11px] text-label-2">
              <span>{matches.length} {matches.length === 1 ? "template" : "templates"}</span>
              <span>Click to add to the playhead</span>
            </div>
            <div className="space-y-1.5">
              {matches.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="panel-soft flex w-full items-center gap-2.5 p-2 text-left transition hover:border-accent hover:bg-tint"
                  onClick={() => addTemplate(tpl.id)}
                  data-testid={`studio-template-${tpl.id}`}
                  data-template-id={tpl.id}
                >
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-accent bg-tint text-accent-text">
                    <Clapperboard className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-label">{tpl.name}</span>
                    <span className="block truncate text-[10px] text-label-2">
                      {tpl.categoryLabel} ·{" "}
                      {tpl.exportKind === "feed" ? "carousel" : formatSeconds(tpl.getDuration(tpl.defaults), 1)}
                    </span>
                  </span>
                  <Plus className="h-3.5 w-3.5 flex-none text-label-2" />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "media" ? <MediaSection onAdded={onAdded} /> : null}

        {tab === "text" ? (
          <div className="space-y-3">
            <div className="panel-soft p-3">
              <div className="text-xs font-semibold text-label">Text clip</div>
              <p className="mt-1 text-[11px] leading-relaxed text-label-2">
                Plain text that can be animated with in/out transitions, keyframes, effects, and color. Once added, edit the content, size, and color in the Inspector tab.
              </p>
              <button type="button" className="btn btn-primary btn-sm mt-3 w-full" onClick={addText} data-testid="studio-add-text">
                <Plus className="h-3.5 w-3.5" />
                Add text at playhead
              </button>
            </div>
            <div className="rounded-2xl border border-separator bg-fill-2 p-3 text-[11px] leading-relaxed text-label-2">
              Tip: add text above video by selecting the topmost visual track (track order in the timeline
              determines the front/back layer).
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
