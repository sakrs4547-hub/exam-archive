---
name: exam-admin-telemetry
description: Privacy-first anonymous student analytics, Beacon event tracking, zero-result search intelligence, anonymous issue reporting, and private /admin security architecture (zero login for students, locked owner-only admin). Activate when implementing tracking APIs, Supabase RLS policies, or /admin dashboards.
---
# Zero-Login Student Analytics & Private Admin Ops

## Access Model
- **Students**: Zero friction — no login, no email, no registration. Read published archive data freely (`RLS: SELECT WHERE published = true`).
- **Admin (Owner Only)**: `/admin` protected by Supabase Auth locked to owner email/role claim. Disable public signups in Supabase project settings.

## Anonymous Telemetry Contract (`POST /api/track`)
- Generate random anonymous `visitor_id` (`localStorage`) and rolling `session_id` (`sessionStorage`, 30-min idle reset).
- Send events via `navigator.sendBeacon('/api/track', blob)` so tracking never blocks navigation or PDF rendering.
- Respect an admin exclusion flag (`localStorage.getItem('is_admin_device') === '1'` or HTTP-only cookie) so owner browsing never pollutes batch metrics.
- Validate payloads with `zod` and store only:
  - `event_type`: `'page_view' | 'file_open' | 'file_download' | 'heatmap_click' | 'search' | 'search_zero' | 'mode_exam_night' | 'compare_years' | 'citation_jump' | 'issue_report'`
  - `entity_type`: `'material' | 'topic' | 'question' | 'tab' | 'tool'`
  - `entity_id`, `meta` (JSONB: e.g. `{ query, result_count, page }`), `device` (`'mobile' | 'desktop'`), `visitor_id`, `session_id`, `created_at`.
- Never store names, emails, or raw IP addresses.

## High-Value Admin Views
1. **Live Batch Pulse**: Unique anonymous visitors, returning ratio, active sessions, average reading duration.
2. **Exam-Night Hourly Peak**: Aggregated SQL view by hour/day showing cram spikes.
3. **Content Demand**: Most opened vs downloaded Exams, Lectures, and Sections.
4. **Search Intelligence**: Top queries + **Zero-Result Searches** (missing archive content!).
5. **Anonymous Issue Reports**: One-click `POST /api/report` linked automatically to `(material_id, question_id, page_number)` with status workflow (`new | reviewing | resolved`).
6. **CSV/JSON Export**: Download filtered telemetry and archive backups anytime.

## Bandwidth Pro-Tip (Exam Night Scale)
- Store PDF binaries in **Cloudflare R2** (zero egress fees) instead of egress-metered storage so batch PDF downloads on exam night stay free and fast.
