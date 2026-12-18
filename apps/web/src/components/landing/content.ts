import { EFFECTS, TRANSITIONS } from "@lumacut/effects";
import { BUILTIN_LUTS } from "@lumacut/engine/color";
import { MOTION_PRESETS } from "@lumacut/ops";
import { TEMPLATES } from "@lumacut/templates";

/** What the product has today, counted from the product itself (never typed by hand). */
export const COUNTS = {
  templates: TEMPLATES.length,
  effects: EFFECTS.length,
  transitions: TRANSITIONS.length,
  looks: BUILTIN_LUTS.length,
  presets: MOTION_PRESETS.length,
};

export const SECTIONS = [
  { id: "features", label: "Features" },
  { id: "templates", label: "Templates" },
  { id: "effects", label: "Effects" },
  { id: "how", label: "How it works" },
  { id: "vision", label: "Vision" },
  { id: "faq", label: "FAQ" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const TOOLS = [
  {
    id: "video",
    label: "Video",
    icon: "video",
    title: "A real timeline, not a toy",
    text: "Cut and arrange on as many tracks as you need, with the trimming tools editors expect.",
    points: [
      "Multi-track timeline with razor, ripple, roll, slip and slide",
      `${String(TRANSITIONS.length)} transitions and ${String(EFFECTS.length)} effects, each with its own controls`,
      "Speed changes that keep the pitch, and a full audio mixer",
      "Captions from your text, timed and styled",
    ],
  },
  {
    id: "motion",
    label: "Motion",
    icon: "keyframe",
    title: "Animate anything with keyframes",
    text: "Every property that has a number can move. Shape the timing in the graph editor.",
    points: [
      "One keyframe control on every property, with a graph editor for easing",
      `${String(MOTION_PRESETS.length)} motion presets that become editable keyframes`,
      "Shapes, a pen tool, masks and track mattes",
      "Animated text, word by word or letter by letter",
    ],
  },
  {
    id: "photo",
    label: "Photo",
    icon: "image",
    title: "Photo editing in the same project",
    text: "Layers, brushes and selections, drawn by the same engine that renders your video.",
    points: [
      "Layers with blend modes, opacity, groups and masks",
      "Brush, eraser, marquee and lasso selections, crop and canvas resize",
      `${String(BUILTIN_LUTS.length)} looks and every video effect, as removable filters`,
      "Export PNG, JPEG or WebP at full size",
    ],
  },
] as const;

export const STEPS = [
  {
    icon: "upload",
    title: "Import",
    text: "Drop in videos, photos and music, or start from a template. Files upload in the background and land on the timeline when ready.",
  },
  {
    icon: "split",
    title: "Edit",
    text: "Cut, animate, grade and caption. Simple mode keeps it to the essentials; Pro shows every control. Switch whenever you like.",
  },
  {
    icon: "download",
    title: "Export",
    text: "Render in the browser for short pieces or on the server for long ones: MP4, WebM, GIF or MP3, and PNG, JPEG or WebP for photos.",
  },
] as const;

export const FEATURES = [
  {
    icon: "graph",
    title: "Keyframes and graph editor",
    text: "Linear, hold and bezier easing, edited as curves.",
  },
  {
    icon: "lut",
    title: "Colour grading and scopes",
    text: "Wheels, curves, HSL, .cube LUTs, with waveform and vectorscope.",
  },
  {
    icon: "audio",
    title: "Audio mixer",
    text: "Levels, pan, EQ, compressor, reverb and loudness metering.",
  },
  {
    icon: "text",
    title: "Text and captions",
    text: "Styled titles, animated text and word-timed captions.",
  },
  {
    icon: "shape",
    title: "Shapes and masks",
    text: "Vector shapes, a pen tool, feathered and painted masks.",
  },
  {
    icon: "command",
    title: "Command palette",
    text: "Every feature is one search away, and has a shortcut.",
  },
  {
    icon: "sliders",
    title: "Simple and Pro modes",
    text: "Big buttons when you want speed, full panels when you want control.",
  },
  {
    icon: "clock",
    title: "Autosave and history",
    text: "Projects save as you work, with undo history and saved versions.",
  },
] as const;

/** Where a capability stands: honest labels on everything the page shows. */
export type Status = "now" | "building" | "planned";
export const STATUS_LABEL: Record<Status, string> = {
  now: "Available now",
  building: "In development",
  planned: "Planned",
};

/** The five pillars of the product strategy (docs/product/PRODUCT_STRATEGY.md). None is built yet. */
export const PILLARS = [
  {
    id: "director",
    icon: "command",
    status: "building",
    title: "Creative Director AI",
    promise: "Tell it what you want, see the edit, approve it, undo it.",
    points: [
      "Understands your whole project: timeline, clips, text, effects and transcript",
      "Answers questions and proposes edits as a step-by-step plan",
      "Uses the same tools you do, so every change stays editable",
    ],
  },
  {
    id: "dna",
    icon: "lut",
    status: "planned",
    title: "Creative DNA",
    promise: "Your look, captions and rhythm, applied everywhere in one click.",
    points: [
      "Save palettes, fonts, logo, look, caption style and cut pace as a profile",
      "Apply a profile to any project, and keep one per client",
      "The AI follows your active profile when it edits",
    ],
  },
  {
    id: "platforms",
    icon: "layers",
    status: "planned",
    title: "One project, every platform",
    promise: "Edit once; get connected 16:9, 9:16, 1:1 and 4:5 versions.",
    points: [
      "Reframes to follow the speaker and keeps captions in safe areas",
      "Fixes in the master flow to every version",
      "Your manual tweaks in a version are never overwritten",
    ],
  },
  {
    id: "check",
    icon: "check",
    status: "planned",
    title: "Project check",
    promise: "Catch the mistakes before your audience does.",
    points: [
      "Gaps, loudness, captions over faces, missing media, black frames",
      "Every finding jumps to the spot and offers a fix",
      "A quick check before export, never a blocker",
    ],
  },
  {
    id: "library",
    icon: "search",
    status: "planned",
    title: "Smart library",
    promise: "Find the moment, not the file.",
    points: [
      "Search what is said: “where I talk about pricing”",
      "Search what is seen: “laptop on a desk”, “walking on a beach”",
      "Results come with timestamps, ready to drop on the timeline",
    ],
  },
] as const satisfies readonly {
  id: string;
  icon: string;
  status: Status;
  title: string;
  promise: string;
  points: readonly string[];
}[];

/** How the AI will work with you (docs/architecture/AI_ARCHITECTURE.md §1). */
export const AI_FLOW = [
  { icon: "command", title: "Ask", text: "Say what you want in plain words." },
  { icon: "list", title: "Plan", text: "It answers with the steps it would take." },
  { icon: "eye", title: "Preview", text: "See the result before anything changes." },
  { icon: "check", title: "Approve", text: "Keep the steps you like, drop the rest." },
  { icon: "undo", title: "Undo", text: "The whole change is one undo away." },
] as const;

/** The roadmap, in order, without dates (docs/roadmap/MASTER_ROADMAP.md). */
export const ROADMAP = [
  {
    when: "Now",
    status: "now",
    items: [
      "Video, motion and photo editor",
      "20 templates, 40 effects, 20 looks",
      "Export to video, GIF, audio and images",
    ],
  },
  {
    when: "Next",
    status: "building",
    items: [
      "AI media understanding: transcripts, shots, silences",
      "Creative Director: ask, preview, approve",
      "Auto-captions and silence removal",
    ],
  },
  {
    when: "Then",
    status: "planned",
    items: [
      "Auto-edit: long recording to short reel",
      "Creative DNA profiles",
      "Free plan plus paid AI credits",
    ],
  },
  {
    when: "Later",
    status: "planned",
    items: ["One project, every platform", "Project check", "Smart library and review links"],
  },
] as const satisfies readonly { when: string; status: Status; items: readonly string[] }[];

export const FAQ = [
  {
    q: "Do I need to install anything?",
    a: "No. Lumacut runs in the browser. Create an account and start a project.",
  },
  {
    q: "Which browsers work?",
    a: "The latest Chrome or Edge on a computer. The editor needs WebCodecs and WebGL 2, which other browsers don't fully support yet.",
  },
  {
    q: "What can I import and export?",
    a: "Import video, audio and images. Export video as MP4 or WebM, animations as GIF, sound as MP3, and photos as PNG, JPEG or WebP. Video goes up to 1080p at 60 frames per second.",
  },
  {
    q: "Where are my files kept?",
    a: "Files you import are uploaded to your library on the server this site runs on, and projects save automatically while you edit.",
  },
  {
    q: "What does it cost?",
    a: "Lumacut is free while it's in beta. Paid plans with AI credits will come later, and your projects always stay yours: you can open and export them on any plan.",
  },
  {
    q: "Does it have AI editing?",
    a: "Not yet. The Creative Director AI is in development; everything marked “Available now” on this page works today, without AI.",
  },
  {
    q: "Will the AI change my project without asking?",
    a: "No. Every AI change will be shown as a preview first, applied only when you approve it, and undone in one step. It edits with the same tools you use, so you can adjust anything afterwards.",
  },
  {
    q: "What is Creative DNA?",
    a: "A planned feature: a saved profile of your style (colours, fonts, logo, look, captions and editing pace) that you can apply to any project, and that the AI follows.",
  },
] as const;
