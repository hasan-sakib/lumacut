# Lumacut — Competitive Differentiation

Status: proposal, 2026-12-14.

> **Re-check before external use.** These competitor notes reflect public product knowledge as of the author's knowledge date (mid-2026) and were not re-verified against current releases. Every competitor ships AI features now, so "they don't have AI" is never our argument. Our argument is about **workflow shape**.

## 1. Landscape by workflow

| Product | Core user | Workflow shape | Where AI sits | Strengths we shouldn't fight head-on |
|---|---|---|---|---|
| **Adobe Premiere Pro** | Professional editors | Desktop NLE, deep timeline, Adobe ecosystem (After Effects, Photoshop) | Point tools inside a pro workflow (text-based editing, enhance speech, generative extend) | Depth, plugin ecosystem, industry standard, Creative Cloud bundle |
| **DaVinci Resolve** | Pros, colourists | Desktop all-in-one (edit, colour, Fusion, Fairlight), generous free tier | Neural-engine tools (masks, transcription, voice isolation) | Colour pipeline, free tier, performance, hardware panels |
| **CapCut** | Short-form creators | Mobile and web, template-first, trends | One-tap effects, auto-captions, templates, TikTok integration | Speed for 9:16, trend templates, a huge free user base |
| **Canva** | Non-designers, marketers | Design-first, brand kits, many formats | Magic tools across design types | Brand kits, multi-format design, collaboration, distribution |
| **Descript** | Podcasters, talking-head creators | Edit video by editing the transcript | Transcript editing, filler removal, voice tools, an AI co-editor | Text-first editing UX, audio quality tools |
| **Runway** | AI-forward creators | Generative-first (text/image → video) with editing tools | Generation is the product | Generative model quality and speed |

## 2. Where creators feel friction today (our opportunity space)
1. **AI that doesn't know the project.** Most AI features act on one clip or one prompt. They don't see the whole timeline, the brand, or what was already tried.
2. **Generated or baked results.** Outputs are often flattened or hard to adjust afterwards, which breaks creative control.
3. **Many formats means many copies.** Making 16:9, 9:16, 1:1 and 4:5 usually means duplicating projects, and fixes stop propagating.
4. **Identity lives in people's heads.** Brand kits cover colours, fonts and logos, but rarely editing rhythm, caption behaviour, motion style or loudness.
5. **Pro depth and beginner speed rarely coexist.** Pro tools overwhelm beginners, and template tools hit a ceiling.

## 3. Lumacut's defensible wedges

| Wedge | What it means | Why it's hard to copy | Evidence in the codebase |
|---|---|---|---|
| **1. Project-aware AI on a typed action surface** | The AI plans with the same ~180 typed actions a human uses. Every plan is validated, previewed and applied as one undoable batch. | Competitors would have to retrofit a complete, typed, AI-exposable command layer across a mature app. Ours exists by design. | `packages/actions/src/registry.ts` (`ToolDescription` JSON Schema export), `packages/ops` inverse ops |
| **2. One engine, three media types** | Video, motion and photo are all compositions, so AI, DNA and variants work the same everywhere, and preview equals export. | It's architectural: separate renderers can't share AI plans or styles. | `packages/engine`, CLAUDE.md rule 4 |
| **3. Connected variants** | One master, linked platform variants with override tracking: fixes propagate, manual tweaks survive. | Needs a project model with multiple compositions and nesting plus per-property overrides. Ours has the first two. | `packages/schema` compositions and nested `composition` clips |
| **4. Creative DNA beyond a brand kit** | Profiles include rhythm (cut pace), caption behaviour, motion presets, looks and loudness, and apply through actions. | Needs every one of those properties to be data with an action. We have the data. | LUTs, text styles, motion presets, loudness targets, templates |
| **5. Pro depth with Simple mode on the same project** | Beginners and pros edit the same document; AI bridges them. | Already built (M9). | Simple/Pro modes, Action Registry discoverability |

## 4. Where we should not compete
- **Generative video quality (Runway):** integrate partners later as asset generators, if at all.
- **Colour grading depth (Resolve)** and **ecosystem breadth (Adobe):** be good enough, not a rival.
- **Trend template volume (CapCut):** focus on brand-consistent, reusable creator identity instead of trend churn.
- **Team design collaboration at scale (Canva):** lightweight client review only, later.

## 5. Positioning by persona
- **Solo creator, short-form:** "Your channel's look and captions, every platform, from one edit."
- **Talking-head / podcaster:** "Transcript-aware cuts, silence removal and captions, and every change stays editable." This is close to Descript, so the differentiation is the full motion/photo engine plus variants.
- **Freelancer:** "One DNA profile per client, consistent deliverables in every aspect ratio, client review links (later)."

## 6. Risks to the positioning
- If M4–M9 quality is poor, wedge 1 doesn't matter. Trust is earned on the editor first.
- Browser-only (Chrome/Edge, WebCodecs) limits reach. Be explicit in onboarding.
- Variants with override tracking are novel and complex. Ship a narrow v1 (reframe + caption reposition) before general layout adaptation.
- AI costs can erode margins. Credits must be metered from the first AI feature (`FREEMIUM_MODEL.md`).
