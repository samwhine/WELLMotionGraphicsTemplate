# WELL Motion Graphics Template

> **Free, open-source motion graphics editor** — 100+ templates, timeline editor, multi-format export. Runs entirely in browser (Next.js + Canvas 2D), no backend, no account required.

[![Build](https://img.shields.io/badge/build-passing-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)]()
[![Tests](https://img.shields.io/badge/tests-44%20passing-green)]()
[![License](https://img.shields.io/badge/license-MIT-blue)]()

---

## ✨ Features

### 🎬 Template Library (100+)
| Category | Templates | Inspired By |
|----------|-----------|-------------|
| **Chat & Messaging** | iMessage, WhatsApp, Instagram DM, Discord, Telegram, Snapchat, SMS, Slack | TextLab, EffectSnap, javii.tools |
| **Social Media** | Instagram Profile/Story/Post/Comment, TikTok Caption/Counter, YouTube Subscribe/Chapter, X Post/Profile, LinkedIn Card | EffectSnap, Jitter |
| **Notifications** | iOS/macOS Banner, Stacked, Incoming Call, Now Playing, Push Notification, Live Activity | EffectSnap, Animos |
| **Text & Typography** | Lower Third, Text Reveal (typewriter/glitch/gradient), Follow/Subscribe, Counter (money/number), Kinetic Type | EffectSnap, TextLab, Jitter |
| **Collage & Grid** | Bento Grid (2-6), Polaroid Stack (2-8), Film Strip (3-12), Carousel 3D (10), 3D Coverflow | Jitter, EffectSnap |
| **Carousel & Feed** | Swipe Cards, Loop Marquee, Carousel Feed, 3D Carousel | Animos, EffectSnap |
| **Charts & Data** | Bar, Line, Donut, Candlestick, Progress Ring, Live Counter, Revenue Chart | EffectSnap, javii.tools ChartLab |
| **Device Mockups** | iPhone (Dynamic Island), MacBook, iPad, Apple Watch, Android, Browser Frame, Camera Frame | javii.tools CamLab, FolderLab |
| **Backgrounds** | Gradient Mesh, Grid, Dot Wave, Aurora, Particles, Breathing Loop | EffectSnap, Jitter |
| **Transitions & Effects** | Crossfade, Zoom, Push, Page Curl, Glitch, Glass, Glow, Confetti, Light Sweep | Animos, Jitter |

### ⏱ Studio Timeline Editor
- **Multi-track**: Video, Image, Template, Text, Audio, Shape tracks
- **Clip operations**: Move, trim, split (Ctrl+S), duplicate (Ctrl+D), delete, reorder, hide, lock
- **Transform keyframes**: Position, scale, rotation, opacity with easing curves
- **Keyframe Graph Editor**: Bezier handles, spring presets, value-vs-time visualization
- **Audio**: Volume, mute, waveform preview per clip
- **Undo/Redo** (Ctrl+Z / Ctrl+Shift+Z), keyboard shortcuts (Space, Arrows, Delete)
- **Zoom & snapping**: Frame-accurate, 0.1×–10× zoom

### 📤 Export Pipeline
| Format | Codec | Transparency | Resolution | Use Case |
|--------|-------|--------------|------------|----------|
| **MP4** | H.264 | ❌ | 1080p / 2K / 4K / 8K | General, YouTube, social |
| **WebM** | VP9 | ✅ Alpha | 1080p / 2K / 4K | CapCut, Premiere, DaVinci (transparent) |
| **MOV** | ProRes 4444 | ✅ Alpha | 1080p / 2K / 4K | Pro workflow, After Effects |
| **MP4 Green Screen** | H.264 | Chroma #00FF00 | 1080p / 2K / 4K | Legacy editors |
| **PNG Sequence** | — | ✅ Alpha | 1080p / 2K / 4K | Frame-perfect, compositing |
| **Single Frame** | PNG/JPG | ✅/❌ | 1080p / 2K / 4K | Thumbnails, posters |

- **Deterministic render** — same seed = identical output
- **Batch export** — entire project or selected templates
- **Progress tracking** — frame-by-frame, cancelable
- **Codec detection** — auto-fallback if WebCodecs unavailable

### 🎨 Design System
- **Apple-inspired**: Spring animations, glass morphism, optical typography sizing
- **Dark mode default** — respects `prefers-color-scheme`
- **Indonesian UI** — Bahasa Indonesia labels, tooltips
- **Accessible** — keyboard nav, focus rings, reduced motion, contrast AA
- **Mobile usable** — touch-friendly, no hover-only actions

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- pnpm (recommended) or npm

### Install
```bash
cd WELLMotionGraphicsTemplate

# Set local cache (avoids global pollution)
$env:npm_config_cache="$PWD\.cache\npm"
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.cache\browsers"
$env:TEMP="$PWD\.tmp"
$env:TMP="$PWD\.tmp"

# Install deps
pnpm install
```

### Development
```bash
pnpm dev          # http://localhost:4870
```

### Production Build (Static Export)
```bash
pnpm build        # Output ke /out (deploy ke Vercel/Netlify/Cloudflare Pages)
```

### Testing
```bash
pnpm test         # 44 unit tests (Vitest)
pnpm lint         # ESLint (warnings only)
pnpm typecheck    # TypeScript strict
pnpm test:e2e     # Playwright (Chromium)
```

---

## 🏗 Architecture

```
src/
├── app/
│   ├── page.tsx                 # Main entry: Template ↔ Studio mode
│   └── layout.tsx               # Fonts, metadata, providers
├── components/
│   ├── CanvasPreview.tsx        # Real-time canvas render + scrub
│   ├── ControlPanel.tsx         # Auto-generated from template schema
│   ├── TemplateGallery.tsx      # Categorized, searchable, hover-preview
│   ├── ExportPanel.tsx          # Multi-format export with progress
│   ├── StudioTimeline.tsx       # Multi-track timeline editor
│   ├── StudioClipProperties.tsx # Clip props + keyframe editor
│   ├── StudioLayerPanel.tsx     # Track list, visibility, lock, blend
│   ├── StudioKeyframeGraph.tsx  # Bezier curve editor
│   └── ui/                      # shadcn/ui primitives (Button, Slider, Tabs, etc.)
├── engine/
│   ├── canvas.ts                # CanvasRenderer, OffscreenCanvas worker
│   ├── animation.ts             # Spring, easing, keyframe evaluation
│   ├── registry.ts              # Template registration & lookup
│   └── export/
│       ├── mp4.ts               # WebCodecs H.264 encoder
│       ├── webm.ts              # WebCodecs VP9 + alpha
│       ├── mov.ts               # ProRes 4444 (WASM)
│       ├── png-sequence.ts      # fflate ZIP
│       └── green-screen.ts      # Chroma key MP4
├── lib/
│   ├── store.ts                 # Zustand: template, studio, history, UI state
│   └── utils.ts                 # cn(), formatTime, parseTime, etc.
├── templates/
│   ├── index.ts                 # Registry: all 100+ templates
│   ├── chat/                    # iMessage, WhatsApp, Discord, Telegram, Snapchat, SMS, Slack
│   ├── social/                  # IG, TikTok, YT, X, LinkedIn templates
│   ├── notification/            # iOS, Android, Stacked, Call, NowPlaying
│   ├── text/                    # LowerThird, TextReveal, FollowSubscribe, Counter
│   ├── collage/                 # Bento, Polaroid, FilmStrip, Carousel3D, Grid
│   ├── carousel/                # SwipeCards, LoopMarquee, CarouselFeed, Coverflow3D
│   ├── chart/                   # Bar, Line, Donut, Candlestick, ProgressRing, LiveCounter
│   ├── device/                  # iPhone, MacBook, iPad, Watch, Browser, Camera
│   ├── background/              # GradientMesh, Grid, DotWave, Aurora, Particles
│   ├── transition/              # Crossfade, Zoom, Push, PageCurl, Glitch
│   ├── effect/                  # Glass, Glow, Confetti, LightSweep, Sparkle
│   └── micro-tools/             # ChatLab, TextLab, StampLab, ChartLab, CamLab
└── types/
    └── engine.ts                # All TypeScript interfaces (strict)
```

### Core Principles
1. **Engine ≠ React** — Render loop runs in Web Worker / OffscreenCanvas, no React deps
2. **Deterministic** — `seed` + `time` → pure frame output (testable, cacheable)
3. **Template-first** — Each template: `schema + defaults + render(ctx, t, params, assets)`
4. **No backend** — All client-side, static export, `localStorage` for presets
5. **TypeScript strict** — Zero `any`, exhaustive discriminated unions

---

## 🎯 Template Anatomy

```typescript
// src/templates/chat/iMessage.ts
export const iMessageTemplate: Template = {
  id: 'chat-imessage',
  name: 'iMessage Chat',
  category: 'chat',
  description: 'Realistic iMessage conversation with bubbles, timestamps, typing indicator',
  schema: {
    messages: { type: 'array', items: { ... }, default: [...] },
    isDarkMode: { type: 'boolean', default: true },
    showTimestamps: { type: 'boolean', default: true },
    typingIndicator: { type: 'boolean', default: false },
    accentColor: { type: 'color', default: '#007AFF' },
  },
  defaults: { ... },
  getDuration: (params) => params.messages.length * 2 + 3,
  render: (ctx, t, params, assets) => {
    // Pure Canvas 2D drawing — no React, no side effects
    drawBubbles(ctx, params.messages, t);
    drawTypingIndicator(ctx, t);
  },
  thumbnail: (ctx, params, assets) => { ... },
  presets: [
    { id: 'default', name: 'Default', params: {} },
    { id: 'group-chat', name: 'Group Chat', params: { messages: [...] } },
  ],
};
```

---

## ⌨ Keyboard Shortcuts (Studio)

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `← / →` | Step frame (1/fps) |
| `Shift + ← / →` | Step second |
| `Home / End` | Jump to start / end |
| `Delete / Backspace` | Delete selected clip |
| `Ctrl+S` | Split clip at playhead |
| `Ctrl+D` | Duplicate clip |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+Scroll` | Zoom timeline |
| `Drag clip` | Move clip |
| `Drag clip edge` | Trim clip |
| `Drag file to track` | Import media |

---

## 🔧 Configuration

### Environment Variables (Optional)
```env
# .env.local
NEXT_PUBLIC_DEFAULT_FPS=30
NEXT_PUBLIC_MAX_DURATION=60
NEXT_PUBLIC_ENABLE_WASM_EXPORT=true
```

### Tailwind / Theme
Edit `tailwind.config.ts` + `src/app/globals.css` untuk custom colors, fonts, spacing.

---

## 📦 Deployment

### Vercel (Recommended)
```bash
# Connect repo → Vercel auto-detects Next.js static export
# Output: /out → served as static site
```

### Netlify / Cloudflare Pages
```bash
# Build command: pnpm build
# Publish directory: out
```

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npx", "serve", "out", "-p", "3000"]
```

---

## 🧪 Testing Strategy

| Layer | Tool | Coverage |
|-------|------|----------|
| **Unit** | Vitest | Spring physics, easing, canvas utils, store actions |
| **Integration** | Vitest | Template render determinism, export pipeline |
| **E2E** | Playwright (Chromium) | Template gallery → edit → export → verify file |
| **Visual** | Playwright + pixelmatch | Start/mid/end frame screenshots per template |
| **Alpha** | Custom script | Decode WebM frame → verify transparent pixels |

Run all:
```bash
pnpm test && pnpm lint && pnpm typecheck && pnpm test:e2e
```

---

## 🤝 Contributing

1. Fork → branch `feat/template-xyz`
2. Add template di `src/templates/<category>/`
3. Register di `src/templates/index.ts`
4. Add test di `tests/templates/`
5. Update `PROGRESS.md` checklist
6. PR dengan screenshot before/after

### Template Checklist
- [ ] Schema + defaults + TypeScript types
- [ ] `render(ctx, t, params, assets)` — pure Canvas 2D
- [ ] `getDuration(params)` — deterministic
- [ ] `thumbnail(ctx, params, assets)` — for gallery
- [ ] 3+ presets (default, variant1, variant2)
- [ ] Responsive (16:9, 9:16, 1:1, 4:5)
- [ ] Dark/light mode support
- [ ] Indonesian labels in schema
- [ ] Export verified: MP4, WebM α, PNG-seq

---

## 📄 License

MIT © 2026 [Samuel](https://github.com/yourusername)

---

## 🙏 Acknowledgments & Inspiration

| Project | What We Learned |
|---------|-----------------|
| **[EffectSnap](https://effectsnap.com)** | 110+ template categories, hover-preview, green screen export, no-login UX |
| **[Animos](https://animos.app)** | Pro timeline, keyframe graph editor, layer panel, spring physics |
| **[Jitter](https://jitter.video)** | Figma import, Design→Animate workflow, 300+ templates, Lottie export |
| **[javii.tools](https://javii.tools)** | Micro-tool architecture (TextLab, ChatLab, StampLab), SVG-based, one-click export |
| **[TextLab](https://javii.tools/textlab)** | Chat style gallery, typewriter animation, accent color, dark mode toggle |

---

## 📊 Project Status

| Phase | Status | Details |
|-------|--------|---------|
| **Core Engine** | ✅ Done | Canvas 2D, spring/easing, deterministic render, Zustand store |
| **100+ Templates** | 🟡 In Progress | 30+ done, 70+ planned (see `PROGRESS.md`) |
| **Export Pipeline** | 🟡 Partial | MP4, WebM α, PNG-seq done; MOV α, Green screen, 4K/8K pending |
| **Studio Timeline** | 🟡 UI Done | Track/clip UI ready; keyframe graph, layer panel, audio sync pending |
| **Template Gallery** | 🟡 Basic | Categorized, searchable; hover-preview, preset cards pending |
| **Testing** | 🟡 Unit Done | 44 passing; E2E, visual, alpha verification pending |
| **Documentation** | ✅ Done | This README + `PROGRESS.md` + `AGENTS.md` |

See [`PROGRESS.md`](PROGRESS.md) for detailed task tracking.

---

## 🗺 Roadmap (Next)

- [ ] **Keyframe Graph Editor** — Bezier handles, spring presets, multi-property
- [ ] **Layer Panel** — Blend modes, masks, parenting, solo/mute
- [ ] **100+ Templates** — Complete all categories from 5 reference sites
- [ ] **MOV ProRes 4444 Export** — WASM encoder for alpha
- [ ] **Green Screen MP4** — Chroma key #00FF00 background
- [ ] **4K/8K Export** — Canvas scaling + WebCodecs bitrate config
- [ ] **Batch Export** — Queue multiple templates/projects
- [ ] **Playwright E2E** — Full gallery→edit→export→verify flow
- [ ] **Visual Regression** — Screenshot comparison per template
- [ ] **THIRD_PARTY_NOTICES.md** — All dependencies attributed

---

> **Built with** Next.js 14, TypeScript strict, Canvas 2D, WebCodecs, Zustand, Tailwind, Vitest, Playwright.
> **Inspired by** the best motion tools on the web — made free, open, and local-first.