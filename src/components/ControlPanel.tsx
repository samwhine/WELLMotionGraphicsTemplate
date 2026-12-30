"use client";

import { useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";
import { RATIOS, type ParamField, type Params, type TemplateDef } from "@/engine/types";
import { useUiStore } from "@/state/uiStore";
import { FieldControl } from "./FieldControl";

interface ControlPanelProps {
  template: TemplateDef;
  params: Params;
  onChange: (key: string, value: unknown) => void;
}

interface Group {
  name: string;
  fields: ParamField[];
}

function buildGroups(template: TemplateDef): Group[] {
  const groups: Group[] = [];
  const index = new Map<string, Group>();
  for (const field of template.schema) {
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

const GROUP_ORDER = ["Konten", "Gaya", "Gerak", "Transform", "Format"];

function sortGroups(groups: Group[]): Group[] {
  return [...groups].sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a.name);
    const ib = GROUP_ORDER.indexOf(b.name);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

export function ControlPanel({ template, params, onChange }: ControlPanelProps) {
  const groups = useMemo(() => sortGroups(buildGroups(template)), [template]);
  const showError = (message: string) => useUiStore.getState().showToast(message, "error");

  return (
    <aside className="panel flex min-h-0 flex-col overflow-hidden" data-testid="control-panel" aria-label="Panel kontrol template">
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-sky-300" />
          Kontrol template
        </div>
        <span className="text-[11px] text-white/40">{template.schema.length} parameter</span>
      </div>
      <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5 lg:max-h-[calc(100vh-170px)]">
        {groups.map((group) => (
          <section key={group.name} className="panel-soft p-3.5" data-testid={`group-${group.name.toLowerCase()}`}>
            <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{group.name}</h3>
            <div className="grid gap-3.5">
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
