import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const word = makeClip("dict-word", duration * 0.5, [track("y", 10, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
  const meta = makeClip("dict-meta", duration * 0.4, [track("opacity", 0, 1, "easeOut")], delay + duration * 0.3);
  const def = makeClip("dict-def", duration * 0.5, [track("opacity", 0, 1, "easeOut")], delay + duration * 0.55);
  return { word, meta, def };
}

function DictionaryDefinitionComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-2 overflow-hidden px-16">
      <div ref={bind("dict-word")} style={{ fontFamily: "Georgia, serif", fontSize, fontWeight: 700, color: String(settings.wordColor) }}>
        {String(settings.word)}
      </div>
      <div ref={bind("dict-meta")} className="flex items-center gap-2" style={{ fontSize: fontSize * 0.42, color: String(settings.metaColor) }}>
        <span style={{ fontStyle: "italic" }}>{String(settings.phonetic)}</span>
        <span>·</span>
        <span style={{ fontStyle: "italic" }}>{String(settings.partOfSpeech)}</span>
      </div>
      <div ref={bind("dict-def")} style={{ fontSize: fontSize * 0.5, color: String(settings.defColor), maxWidth: "80%", lineHeight: 1.4 }}>
        {String(settings.definition)}
      </div>
    </div>
  );
}

export const dictionaryDefinitionTemplate: MotionTemplate = {
  id: "dictionary-definition",
  name: "Dictionary Definition",
  category: "editorial",
  description: "A word, its phonetic spelling, part of speech, and definition fade in in sequence — a reference-book look.",
  tags: ["dictionary", "definition", "editorial", "reference", "word"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "word", label: "Word", type: "text", group: "Text", default: "resilience" },
    { key: "phonetic", label: "Phonetic", type: "text", group: "Text", default: "/rɪˈzɪl.jəns/" },
    { key: "partOfSpeech", label: "Part of speech", type: "text", group: "Text", default: "noun" },
    { key: "definition", label: "Definition", type: "text", group: "Text", default: "The capacity to recover quickly from difficulties." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 44, min: 20, max: 90, step: 2 },
    { key: "wordColor", label: "Word color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "metaColor", label: "Meta color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "defColor", label: "Definition color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.5, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { word, meta, def } = buildClips(settings);
    return { clips: [word, meta, def], totalDuration: (def.delay ?? 0) + def.duration + 0.4 };
  },
  Component: DictionaryDefinitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { word, meta, def } = buildClips(settings);
    const wf = sampleClip(word, t);
    const mf = sampleClip(meta, t);
    const df = sampleClip(def, t);
    const fontSize = Number(settings.fontSize);
    const left = size.width * 0.14;
    let y = size.height * 0.35;

    ctx.save();
    ctx.textAlign = "left";
    ctx.globalAlpha = Number(wf.opacity ?? 1);
    ctx.font = `700 ${fontSize}px Georgia, serif`;
    ctx.fillStyle = String(settings.wordColor);
    ctx.fillText(String(settings.word), left, y + Number(wf.y ?? 0));

    y += fontSize * 0.7;
    ctx.globalAlpha = Number(mf.opacity ?? 1);
    ctx.font = `italic 400 ${fontSize * 0.42}px Georgia, serif`;
    ctx.fillStyle = String(settings.metaColor);
    ctx.fillText(`${String(settings.phonetic)} · ${String(settings.partOfSpeech)}`, left, y);

    y += fontSize * 0.7;
    ctx.globalAlpha = Number(df.opacity ?? 1);
    ctx.font = `400 ${fontSize * 0.5}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.defColor);
    ctx.fillText(String(settings.definition), left, y, size.width * 0.72);
    ctx.restore();
  },
};
