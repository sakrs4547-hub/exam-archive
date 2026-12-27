---
name: exam-archive-design
description: Design system, Arabic RTL typography, semantic source color tokens, Framer Motion choreography, and UI architecture for the university exam/lecture/section archival and analytical platform. Activate when building, restyling, or reviewing any screen, chart, animation, or PDF viewer UI.
---
# Exam Archive Design System

## Core Direction
Blend **Digital Research Archive** credibility with **Modern Data Observatory** precision. Never produce flat, generic templates or cheap neon-on-black/purple gradients.

## Dual Theme Tokens
Support switching cleanly between:
1. **Analytical Navy & Brass (Dark)**: Deep midnight navy surfaces (`#08101c` / `#0f1b2d` / `#14233a`), burnished archival brass accent (`#e5ae48`), hairline cool-slate borders, high-contrast ivory ink (`#eef4fb`).
2. **Archival Ivory & Royal Ink (Light)**: Warm paper base (`#f4efe6` / `#fdfaf3`), royal navy primary (`#1b3b6f`), subtle brass/slate rules, deep ink (`#162235`).

## Semantic Source Color Coding (Mandatory Consistency)
Use identical semantic hues across cards, badges, heatmaps, charts, and PDF citation highlights:
- **Lectures (المحاضرات)**: Sapphire / Cyan (`#38bdf8` dark / `#0b6fa4` light)
- **Sections & Sheets (السكاشن)**: Warm Amber (`#f59e0b` dark / `#b86b00` light)
- **Golden Overlap (محاضرة + سكشن) / Verified**: Emerald (`#10b981` dark / `#0d7a57` light)
- **Exams / High-Yield Priority / Traps**: Coral Crimson (`#fb7185` dark / `#b83246` light)
- **Uncovered / Deprecated Syllabus**: Muted Slate

## Arabic RTL & Typography
- Always set `<html lang="ar" dir="rtl">`.
- Primary typeface: `IBM Plex Sans Arabic` (fallback `Cairo`, `Tajawal`, `Segoe UI`, sans-serif).
- Monospace catalog codes & hashes: `JetBrains Mono` / `ui-monospace` with `dir="ltr"` and `unicode-bidi: embed`.
- Always apply `font-variant-numeric: tabular-nums` on marks, years, percentages, page numbers, and KPI counters.
- Minimum readable font size: `12px`.

## Motion Choreography (`framer-motion`)
- Use crisp physics (`ease: [0.22, 1, 0.36, 1]` or tuned springs, duration `0.25s–0.5s`) — never sluggish or bouncy.
- Stagger card entrances lightly (`0.04s` step).
- Animate shared-element active tab indicator (`layoutId`), smooth modal/drawer slide-ins, number count-ups on hero KPIs, and animated chart reveals.
- Respect `prefers-reduced-motion`.

## Key Screen Patterns
- **Overview**: Editorial hero + central search + verified ring seal + sparkline KPIs + interactive **crosshair Heatmap** `(Lectures | Sections | Topics) × Years`.
- **Archive Explorer**: Dossier cards with colored source spine, catalog code (`EXM-2025-T1`, `LEC-04`, `SEC-03`), SHA-256 hash, status seal, Cards/Table toggle (`@tanstack/react-table`).
- **Split-Screen Evidence Viewer**: Right pane shows analysis, traps, tri-link citation chips, and anonymous issue report; left pane embeds `pdfjs-dist` jumping directly to the cited page.
- **Exam-Night Mode (80/20)**: High-focus toggle surfacing top topics, circular progress ring persisted in `localStorage` (no login).
- **Mobile-first**: Scrollable tab strip or bottom nav, stacked cards, bottom-sheet viewer toggling cleanly between Details and PDF.
