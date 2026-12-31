"use client";

import { useMemo } from "react";
import { SlidersHorizontal, Type } from "lucide-react";
import { FONT_CATEGORIES, FONT_OPTIONS, fontCssStack, fontOption } from "@/engine/fonts";
import { isFieldVisible, RATIOS, type ParamField, type Params, type TemplateDef } from "@/engine/types";
import { useUiStore } from "@/state/uiStore";
import { FieldControl } from "./FieldControl";

interface ControlPanelProps {
  template: TemplateDef;
  params: Params;
  onChange: (key: string, value: unknown) => void;
  fontId: string;
  onFontChange: (fontId: string) => void;
}

interface Group {
  name: string;
  fields: ParamField[];
}

function buildGroups(template: TemplateDef, values: Params): Group[] {
  const groups: Group[] = [];
  const index = new Map<string, Group>();
  for (const field of template.schema) {
    if (!isFieldVisible(field, values)) continue;
    const name = field.group ?? "Umum";
    let g = index.get(name);
    if (!g) {
      g = { name, fields: [] };
      index.set(name, g);
      groups.push(g);
    }
    g.fields.push(field);
  }
  return groups;
}

const GROUP_ORDER = ["Content", "Style", "Motion", "Transform", "Format"];

function sortGroups(groups: Group[]): Group[] {
  return [...groups].sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a.name);
    const ib = GROUP_ORDER.indexOf(b.name);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

export function ControlPanel({ template, params, onChange, fontId, onFontChange }: ControlPanelProps) {
  const groups = useMemo(
    () => sortGroups(buildGroups(template, { ...template.defaults, ...params })),
    [template, params],
  );
  const showError = (message: string) => useUiStore.getState().showToast(message, "error");
  const activeFont = fontOption(fontId);
  const previewFont = activeFont?.family ?? "Inter Variable";

  return (
    <aside
      className="panel flex min-h-0 flex-col overflow-hidden lg:sticky lg:top-[72px]"
      data-testid="control-panel"
      aria-label="Template control panel"
    >
      <div className="flex items-center justify-between gap-2 border-b border-separator px-4 py-3">
        <div className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em] text-label">
          <SlidersHorizontal className="h-4 w-4 text-accent-text" />
          Template controls
        </div>
        <span className="text-[12px] text-label-2">{template.schema.length} parameters</span>
      </div>
      <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto bg-grouped p-3.5 lg:max-h-[calc(100vh-160px)]">
        <section data-testid="font-picker-section" aria-label="Global font">
          <h3 className="mb-1.5 flex items-center gap-1.5 px-1.5 text-[12px] font-medium uppercase tracking-[0.04em] text-label-2">
            <Type className="h-3.5 w-3.5" />
            Global font
          </h3>
          <div className="rounded-[16px] border border-separator bg-panel p-3.5">
            <select
              className="input w-full"
              aria-label="Global font for all template text"
              data-testid="font-picker"
              value={fontId}
              onChange={(e) => onFontChange(e.target.value)}
            >
              <option value="">Follow the template</option>
              {FONT_CATEGORIES.map((category) => (
                <optgroup key={category} label={category}>
                  {FONT_OPTIONS.filter((f) => f.category === category).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p
              className="mt-2.5 truncate text-[20px] text-label"
              style={{ fontFamily: fontCssStack(fontId) }}
              data-testid="font-preview"
              data-font-family={previewFont}
            >
              Sample text 123
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-label-2">
              {activeFont
                ? `Active font: ${activeFont.label}. Applies to preview and export.`
                : "Follow templates: each template's built-in typography is used for preview and export."}
            </p>
          </div>
        </section>
        {groups.map((group) => (
          <section key={group.name} data-testid={`group-${group.name.toLowerCase()}`}>
            <h3 className="mb-1.5 px-1.5 text-[12px] font-medium uppercase tracking-[0.04em] text-label-2">{group.name}</h3>
            <div className="grid gap-3.5 rounded-[16px] border border-separator bg-panel p-3.5">
              {group.fields.map((field) => {
                const isRatio = field.key === "ratio";
                const restricted = isRatio && template.ratios && template.ratios.length > 0;
                const optionsOverride = restricted
                  ? template.ratios!.map((r) => ({ value: r, label: RATIOS[r]?.label ?? r }))
                  : undefined;
                const value = params[field.key] ?? template.defaults[field.key];
                return (
                  <FieldControl
                    key={field.key}
                    field={field}
                    value={value}
                    defaultValue={template.defaults[field.key]}
                    onChange={(v) => onChange(field.key, v)}
                    testId={`field-${field.key}`}
                    onError={showError}
                    optionsOverride={optionsOverride}
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
