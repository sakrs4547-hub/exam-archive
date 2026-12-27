---
name: exam-data-pipeline
description: Unified academic database schema, tri-link citation model (Exam <-> Lecture <-> Section), SHA-256 verification, and Python ingestion workflow for Excel, PDF, and Word exam/lecture/section files. Activate when parsing source files, designing Supabase tables, or importing/validating archive data.
---
# Exam Archive Data Pipeline

## Unified Relational Schema (Supabase / PostgreSQL)
1. `subjects` — `(id, code, name_ar, term, is_active)`
2. `materials` — Flexible single table for all PDFs/resources:
   - `id`, `subject_id`, `catalog_code` (`EXM-2025-T1`), `type` (`'exam' | 'lecture' | 'section' | 'sheet' | 'answer_key' | 'analysis' | 'summary'`), `title`, `year`, `round` (`'first' | 'second' | 'midterm' | 'sample'`), `page_count`, `storage_key`, `sha256_hash`, `verified_status` (`'verified' | 'linked' | 'draft'`), `published`, `created_at`.
3. `topics` — `(id, subject_id, slug, title, description, prerequisite_topic_id, syllabus_status: 'current' | 'deprecated' | 'low_yield', common_trap, sort_order)`
4. `questions` — `(id, subject_id, exam_material_id, topic_id, question_number, page_number, marks, difficulty, command_word, q_type: 'mcq' | 'theory' | 'trace' | 'design', prompt_text, answer_summary, trap_note, syllabus_valid, family_cluster_id)`
5. `question_sources` — Tri-link citation graph:
   - `(id, question_id, material_id, relation: 'exam_origin' | 'lecture_ref' | 'section_ref' | 'similar_problem', page_number, problem_ref, excerpt, confidence, note)`
6. `changelog` — `(id, subject_id, message, created_at)`

## Analytics Derivation Rules
- **Source Attribution** per question:
  - `both` (Golden Overlap): has both `lecture_ref` and `section_ref`
  - `lecture_only`: only `lecture_ref`
  - `section_only`: only `section_ref`
  - `uncovered`: neither (possible inference or curriculum drift)
- **Section Yield Score**: `(marks from section_only + marks from both) / total marks`.
- **Heatmap Matrix**: Sum of `marks` grouped by `(lecture | section | topic) × year`.
- **Archival Integrity**: Always compute `sha256` on ingested PDFs to prevent duplicate uploads.

## Python Ingestion Toolchain (`/home/antigravity/.venvs/archive-tools/bin/python`)
- `openpyxl` + `pandas`: Read `.xlsx`/`.csv` master analytical sheets and validate columns/weights.
- `pymupdf`: Extract PDF page counts, full text per page, bookmarks, and SHA-256 hashes.
- `pdfplumber`: Extract structured tables from analytical PDFs.
- `python-docx`: Parse `.docx` exam banks or lecture outlines.
- `pypdf`: Inspect/split/verify PDF metadata.

Validate every generated JSON seed against `zod` schemas before importing to the web app or database.
