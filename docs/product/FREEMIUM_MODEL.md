# Lumacut — Freemium Model

Status: **hypotheses, 2026-12-14.** All prices and credit numbers need validation with real cost data from M10–M11 and user research. Nothing here is implemented.

## 1. Principles
1. **Core editing is free.** Every manual editing tool, every export format, no watermark on 720p.
2. **AI costs money, so AI uses credits.** Credits make cost visible and protect margins.
3. **Your work is yours.** On every tier, including after a downgrade or cancellation, the user can open, edit and export their projects and download their originals. Limits apply to *new* AI usage and storage growth, never to access.
4. **No surprise charges.** Every AI action shows its credit cost before it runs. Overages are opt-in.

## 2. Tiers (hypotheses)

| | Free | Creator, $9/mo | Pro Creator, $19/mo | Team, $39+/mo |
|---|---|---|---|---|
| Manual editing and templates | All | All | All | All |
| Export | 720p, no watermark; 1080p with a small watermark | 1080p60 | 1080p60, server export priority | Same as Pro |
| Storage | 5 GB | 50 GB | 200 GB | 500 GB pooled |
| AI credits / month | 50 | 600 | 1,600 | 1,600 per seat, pooled |
| Creative DNA profiles | 1 | 3 | Unlimited | Shared team profiles |
| Content Factory variants | 1 variant per project | 4 | Unlimited plus batch | Same as Pro |
| Semantic search | Text search only | Full | Full | Full |
| Version history | 7 days | 30 days | 1 year | 1 year |
| Client review links | — | — | Yes | Yes |

Annual billing gets about 2 months free. Top-up packs are available on paid tiers.

## 3. Credit costs (derive from measured cost; numbers are placeholders)

**Formula:** `credits = ceil(provider_cost_usd × markup / credit_value_usd)`, with `credit_value_usd ≈ $0.01` and markup ≈ 3–4×. This covers infrastructure, failed runs and free-tier subsidy.

| Operation | Driver | Placeholder |
|---|---|---|
| Transcription | per audio minute | 1 credit/min |
| Ask / Creative Director plan | per request (context + output tokens) | 2–5 credits |
| Auto-edit | per source minute plus plan | 3 credits/min + 5 |
| Reframe (subject tracking) | per video minute | 2 credits/min |
| Background removal (image) | per image | 2 |
| Semantic indexing | per asset minute | included (amortised), capped by storage |
| Quality check (deterministic) | — | free |
| Quality check (model suggestions) | per run | 3 |

Deterministic features stay free: silence removal from an existing transcript, QC checks, DNA application. This reinforces "AI does the repetitive work" and keeps costs low.

## 4. Cost controls
- **AI gateway enforcement** (`services/ai`, see AI_ARCHITECTURE §6):
  - estimate, then **hold**, then **settle** (debit actual) or **release** (on failure);
  - per-user and global daily spend caps;
  - a kill switch per provider and model.
- **Caching:**
  - analysis is computed once per asset (keyed by content hash) and reused across projects and variants;
  - plan prompts use provider prompt caching where available.
- **Routing:** a cheaper model by default and a stronger model on retry or for Pro tiers, configurable per tool.
- **Abuse:** rate limits per user and IP; free-tier AI requires a verified email (the M1 gap "no email verification" must close first).

## 5. Payment integration (provider to be approved)
- Hosted checkout and customer portal from the provider (Stripe suggested; Paddle or Lemon Squeezy act as merchant of record, which simplifies global VAT, an important consideration for a global market).
- **Webhooks:** `subscription.created/updated/deleted`, `invoice.paid/failed`, `checkout.completed`, each mapped to entitlement updates and ledger grants, idempotent by event id.
- A `billing` module inside `services/api`; no separate service.

## 6. Data model (new tables)
- **`plans`:** id, name, price, interval, entitlements JSONB.
- **`subscriptions`:** user_id, plan_id, provider, provider_ref, status, period_start, period_end.
- **`credit_ledger`** (append-only): id, user_id, delta, reason (`grant|purchase|debit|refund|hold|release|expire`), ai_run_id?, idempotency_key UNIQUE, created_at. The balance is a view or materialised sum, with a cached balance column updated in the same transaction.
- **`usage_storage`:** user_id, bytes. Updated by the asset pipeline and enforced on upload creation (`POST /api/uploads` already returns 413 for size limits; extend it to quota).

## 7. Open questions (need approval or research)
1. Payment provider: merchant of record (tax simplicity) versus Stripe (flexibility).
2. Whether Free includes 1080p (watermarked) or 720p only.
3. Whether unused credits roll over (proposed: no roll-over on subscription credits; purchased top-ups last 12 months).
4. Regional pricing (PPP) for the global market.
5. Team tier timing. Proposed: after B1, since collaboration is deferred and Team at launch would only be pooled billing.
