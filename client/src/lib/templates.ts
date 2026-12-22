export type TemplateKind =
  | "text"
  | "social"
  | "chat"
  | "notification"
  | "ui"
  | "logo"
  | "image"
  | "background"
  | "data";

export type MotionTemplate = {
  id: string;
  name: string;
  description: string;
  category: string;
  kind: TemplateKind;
  tags: string[];
  accent: string;
  accent2: string;
  duration: number;
  fps: number;
  aspect: "9:16" | "1:1" | "4:5" | "16:9" | "4:3";
  personality: string;
  featured?: boolean;
};

const text = [
  ["smooth-text-reveal", "Smooth Text Reveal", "Editorial type enters with a soft lift and a precise settle.", "#d9f99d", "#22c55e", "Smooth", true],
  ["kinetic-split-text", "Kinetic Split Text", "Split lines, offset timing, and a confident editorial snap.", "#fda4af", "#fb7185", "Snappy", true],
  ["blur-scale", "Blur + Scale", "A cinematic focus pull for headlines and launch moments.", "#c4b5fd", "#8b5cf6", "Cinematic", true],
  ["elastic-text", "Elastic Text", "Playful type with a restrained, physical overshoot.", "#fde68a", "#f59e0b", "Playful", false],
  ["text-scramble", "Text Scramble", "Tech-forward character resolve with seeded determinism.", "#67e8f9", "#06b6d4", "Tech", false],
  ["mask-reveal", "Mask Reveal", "A clean directional wipe for logos, labels, and titles.", "#bae6fd", "#38bdf8", "Editorial", false],
  ["word-cascade", "Word Cascade", "Words land in sequence with a subtle baseline drift.", "#fecdd3", "#f43f5e", "Smooth", false],
  ["character-wave", "Character Wave", "A rhythmic character wave for expressive short copy.", "#bbf7d0", "#10b981", "Playful", false],
  ["text-stretch", "Text Stretch", "A typographic stretch-and-squeeze with a sharp release.", "#ddd6fe", "#7c3aed", "Aggressive", false],
  ["editorial-title", "Editorial Title", "A magazine-grade title card with measured tracking motion.", "#fef3c7", "#d97706", "Cinematic", true],
  ["headline-slide", "Headline Slide", "Premium headline with parallax slide and soft accent glow.", "#ffffff", "#d9f99d", "Cinematic", true],
  ["lower-third", "Lower Third", "Broadcast-style lower third for interviews and video overlays.", "#0ea5e9", "#3b82f6", "Smooth", false],
  ["apple-title", "Apple Title", "Clean minimal title with soft fade and precise tracking.", "#f8fafc", "#cbd5e1", "Smooth", false],
];
const social = [
  ["instagram-mention", "Instagram Mention", "A polished creator mention overlay for vertical content.", "#fbcfe8", "#ec4899", "Smooth", true],
  ["instagram-follow", "Instagram Follow", "A friendly follow notification with a tactile pop.", "#ddd6fe", "#a855f7", "Playful", false],
  ["tiktok-comment", "TikTok Comment", "A quick comment card with kinetic micro-interactions.", "#a5f3fc", "#0891b2", "Snappy", false],
  ["youtube-subscribe", "YouTube Subscribe", "A crisp subscribe CTA that lands with broadcast energy.", "#fecaca", "#ef4444", "Snappy", true],
  ["x-post", "X Post", "A minimal social post card with a confident reveal.", "#d1d5db", "#111827", "Editorial", false],
  ["instagram-story", "Instagram Story", "A story UI vignette with a cinematic portrait frame.", "#fed7aa", "#f97316", "Cinematic", false],
];
const chat = [
  ["imessage", "iMessage", "An airy message sequence with bubbles and typing rhythm.", "#bfdbfe", "#2563eb", "Smooth", true],
  ["whatsapp", "WhatsApp", "A warm chat moment with a familiar, friendly cadence.", "#bbf7d0", "#16a34a", "Playful", false],
  ["instagram-dm", "Instagram DM", "A direct-message reveal with a soft glass shell.", "#fbcfe8", "#db2777", "Editorial", false],
  ["discord-chat", "Discord Chat", "A compact community chat scene with playful timing.", "#c7d2fe", "#5865f2", "Playful", false],
  ["generic-chat", "Generic Chat", "A brand-neutral conversation template for any campaign.", "#e0e7ff", "#4f46e5", "Smooth", false],
  ["messages-group", "Messages Group", "iOS-style group chat with multiple participants and avatars.", "#e0e7ff", "#6366f1", "Cinematic", false],
  ["typing-indicator", "Typing Indicator", "Animated typing dots with soft pulse and fade.", "#c4b5fd", "#8b5cf6", "Smooth", false],
  ["voice-message", "Voice Message", "Audio waveform with playhead scrubbing and timestamp.", "#fde68a", "#eab308", "Tech", false],
];
const notification = [
  ["ios-notification", "iOS Notification", "A glass notification with a polished drop-and-settle.", "#e0e7ff", "#6366f1", "Cinematic", true],
  ["android-notification", "Android Notification", "A bold compact notification with an elastic entrance.", "#bbf7d0", "#22c55e", "Elastic", false],
  ["payment-notification", "Payment Notification", "A confident payment confirmation with a soft glow.", "#fde68a", "#eab308", "Smooth", false],
  ["message-notification", "Message Notification", "A universal new-message card with a quick response.", "#bae6fd", "#0ea5e9", "Snappy", false],
  ["control-center", "Control Center", "Apple-style control center toggle with haptic feedback feel.", "#c4b5fd", "#8b5cf6", "Cinematic", false],
  ["faceid", "Face ID Unlock", "Premium Face ID scanning ring with pulsing glow.", "#bbf7d0", "#10b981", "Tech", false],
  ["airdrop", "AirDrop", "Sleek AirDrop send/receive animation with radial expansion.", "#fbcfe8", "#ec4899", "Smooth", false],
  ["siri-wave", "Siri Waveform", "Voice assistant waveform with fluid equalizer motion.", "#bae6fd", "#3b82f6", "Playful", false],
];
const ui = [
  ["toggle", "Toggle", "A clean state change with a spring-loaded thumb.", "#bbf7d0", "#10b981", "Snappy", false],
  ["button-click", "Button Click", "A tactile button interaction for product demos.", "#fed7aa", "#f97316", "Snappy", false],
  ["search-bar", "Search Bar", "Search, focus, and result states in one tight composition.", "#c7d2fe", "#6366f1", "Tech", false],
  ["loading", "Loading", "A calm loading loop for transitions and waiting states.", "#bae6fd", "#0284c7", "Cinematic", false],
  ["progress", "Progress", "A precision progress indicator that fills with intent.", "#fecdd3", "#e11d48", "Tech", false],
  ["slider", "Slider", "Precise value scrubber with tactile thumb movement.", "#e0e7ff", "#6366f1", "Snappy", false],
  ["switch", "Switch", "iOS-style on/off switch with spring physics.", "#c4b5fd", "#8b5cf6", "Playful", false],
  ["stepper", "Stepper", "Increment/decrement counter with haptic feedback feel.", "#bbf7d0", "#10b981", "Cinematic", false],
  ["segmented", "Segmented Control", "Tab-style selector with smooth glide transition.", "#fbcfe8", "#ec4899", "Smooth", false],
];
const logo = [
  ["logo-reveal", "Logo Reveal", "A premium logo entrance built around the supplied WELL mark.", "#d9f99d", "#84cc16", "Cinematic", true],
  ["logo-morph", "Logo Morph", "A fluid logo transition with a luminous center of gravity.", "#a5f3fc", "#0891b2", "Elastic", false],
  ["logo-bounce", "Logo Bounce", "A confident logo bounce with an editorial finish.", "#fde68a", "#f59e0b", "Playful", false],
  ["logo-mask", "Logo Mask", "A directional mask reveal for a crisp brand lockup.", "#ddd6fe", "#7c3aed", "Editorial", false],
];
const image = [
  ["photo-reveal", "Photo Reveal", "A local image reveal with a soft crop and highlight.", "#bfdbfe", "#3b82f6", "Cinematic", true],
  ["parallax", "Parallax", "A layered image stage with subtle depth and drift.", "#c4b5fd", "#8b5cf6", "Cinematic", false],
  ["photo-stack", "Photo Stack", "A stacked photo composition for a tactile gallery feel.", "#fecdd3", "#fb7185", "Playful", false],
  ["bento-gallery", "Bento Gallery", "A modular gallery reveal for product and portfolio stories.", "#bbf7d0", "#22c55e", "Editorial", false],
];
const background = [
  ["liquid-gradient", "Liquid Gradient", "A fluid, color-rich background with organic movement.", "#c4b5fd", "#06b6d4", "Cinematic", true],
  ["aurora", "Aurora", "A soft northern-light field for a calm, premium atmosphere.", "#a7f3d0", "#14b8a6", "Cinematic", true],
  ["moving-lines", "Moving Lines", "Precision lines sweep through a dark technical field.", "#bae6fd", "#3b82f6", "Tech", false],
  ["particle-field", "Particle Field", "A seeded constellation for depth, data, and atmosphere.", "#e0e7ff", "#818cf8", "Tech", false],
  ["noise-gradient", "Noise Gradient", "A grain-led gradient with a distinctly analog finish.", "#fed7aa", "#f97316", "Editorial", false],
  ["morphing-blobs", "Morphing Blobs", "Soft geometry morphs slowly behind the foreground.", "#fbcfe8", "#ec4899", "Playful", false],
  ["kaleidoscope", "Kaleidoscope", "A rhythmic geometric background for bold short-form edits.", "#fde68a", "#ef4444", "Aggressive", false],
];
const data = [
  ["counter", "Counter", "An animated number for milestones, launches, and metrics.", "#d9f99d", "#65a30d", "Snappy", true],
  ["progress-ring", "Progress Ring", "A clean ring animation for goals and completion states.", "#bae6fd", "#2563eb", "Smooth", false],
  ["animated-chart", "Animated Chart", "A compact chart draw-on for data-rich storytelling.", "#bbf7d0", "#16a34a", "Tech", false],
  ["stats-card", "Stats Card", "A refined stat card with layered metric reveals.", "#ddd6fe", "#7c3aed", "Editorial", false],
  ["dashboard-reveal", "Dashboard Reveal", "A multi-layer dashboard scene that assembles in sequence.", "#fed7aa", "#ea580c", "Cinematic", false],
];

function makeRows(rows: Array<Array<string | boolean>>, category: string, kind: TemplateKind): MotionTemplate[] {
  return rows.map((row, index) => {
    const [id, name, description, accent, accent2, personality, featured] = row as [string, string, string, string, string, string, boolean];
    return {
    id,
    name,
    description,
    category,
    kind,
    tags: [category, personality.toLowerCase(), "client-side"],
    accent,
    accent2,
    duration: kind === "background" ? 8 : kind === "data" ? 4 : 3.4 + (index % 3) * 0.35,
    fps: 30,
    aspect: kind === "social" || kind === "chat" || kind === "notification" ? "9:16" : "16:9",
    personality,
    featured,
    };
  });
}

export const templates: MotionTemplate[] = [
  ...makeRows(text, "Typography", "text"),
  ...makeRows(social, "Social", "social"),
  ...makeRows(chat, "Chat", "chat"),
  ...makeRows(notification, "Notifications", "notification"),
  ...makeRows(ui, "UI", "ui"),
  ...makeRows(logo, "Logo", "logo"),
  ...makeRows(image, "Image", "image"),
  ...makeRows(background, "Backgrounds", "background"),
  ...makeRows(data, "Data", "data"),
];

export const getTemplate = (id: string) => templates.find((template) => template.id === id) ?? templates[0];
export const categories = ["All", ...Array.from(new Set(templates.map((template) => template.category)))];
export const featuredTemplates = templates.filter((template) => template.featured);
