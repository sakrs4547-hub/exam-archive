-- =====================================================================
-- المَرصَد الأكاديمي — Supabase / PostgreSQL Schema
-- Zero-login read access for students · Owner-only /admin writes
-- =====================================================================

-- 1. Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  old_code TEXT,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  group_name TEXT NOT NULL CHECK (group_name IN ('physics','math','mechanics','drawing','humanities')),
  term TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0
);

-- 2. Materials (Exams, Lectures, Sections, Sheets, Answer Keys, Analysis)
CREATE TABLE IF NOT EXISTS public.materials (
  id TEXT PRIMARY KEY,
  subject_id TEXT REFERENCES public.subjects(id) ON DELETE SET NULL,
  catalog_code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('exam','lecture','section','sheet','answer_key','analysis','summary')),
  title TEXT NOT NULL,
  original_name TEXT,
  year INT NOT NULL,
  round TEXT NOT NULL DEFAULT 'first' CHECK (round IN ('first','second','midterm','sample')),
  page_count INT,
  size_bytes BIGINT DEFAULT 0,
  storage_key TEXT,
  drive_id TEXT,
  sha256_hash TEXT,
  verified_status TEXT NOT NULL DEFAULT 'linked' CHECK (verified_status IN ('verified','linked','draft')),
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Topics
CREATE TABLE IF NOT EXISTS public.topics (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  prerequisite_topic_id TEXT REFERENCES public.topics(id) ON DELETE SET NULL,
  syllabus_status TEXT NOT NULL DEFAULT 'current' CHECK (syllabus_status IN ('current','deprecated','low_yield','new_2026','returned_2019')),
  common_trap TEXT,
  appearance_count INT NOT NULL DEFAULT 0,
  out_of_exams INT NOT NULL DEFAULT 1,
  analysis_page INT,
  sort_order INT NOT NULL DEFAULT 0
);

-- 4. Questions
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_material_id TEXT REFERENCES public.materials(id) ON DELETE SET NULL,
  topic_id TEXT REFERENCES public.topics(id) ON DELETE SET NULL,
  question_number TEXT,
  page_number INT,
  marks NUMERIC(5,2),
  difficulty TEXT,
  command_word TEXT,
  q_type TEXT CHECK (q_type IN ('mcq','theory','trace','design','drawing','problem')),
  prompt_text TEXT NOT NULL,
  answer_summary TEXT,
  trap_note TEXT,
  syllabus_valid BOOLEAN NOT NULL DEFAULT true,
  family_cluster_id TEXT
);

-- 5. Tri-Link Citation Graph (Exam <-> Lecture <-> Section)
CREATE TABLE IF NOT EXISTS public.question_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  relation TEXT NOT NULL CHECK (relation IN ('exam_origin','lecture_ref','section_ref','similar_problem')),
  page_number INT,
  problem_ref TEXT,
  excerpt TEXT,
  confidence NUMERIC(3,2) DEFAULT 1.00,
  note TEXT
);

-- 6. Changelog
CREATE TABLE IF NOT EXISTS public.changelog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT REFERENCES public.subjects(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Anonymous Telemetry Events (NO PII, NO IPs, NO emails)
CREATE TABLE IF NOT EXISTS public.telemetry_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'page_view','file_open','file_download','heatmap_click','search','search_zero',
    'mode_exam_night','compare_years','citation_jump','issue_report','subject_filter'
  )),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('material','topic','question','tab','tool','subject')),
  entity_id TEXT NOT NULL,
  meta JSONB DEFAULT '{}'::jsonb,
  device TEXT NOT NULL CHECK (device IN ('mobile','desktop')),
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_telemetry_created_at ON public.telemetry_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_type ON public.telemetry_events (event_type);

-- 8. Anonymous Issue Reports
CREATE TABLE IF NOT EXISTS public.issue_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id TEXT,
  subject_id TEXT,
  page_number INT,
  category TEXT NOT NULL CHECK (category IN ('broken_link','wrong_data','missing_file','typo','other')),
  note TEXT NOT NULL,
  visitor_id TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================================
-- Row Level Security (RLS)
-- =====================================================================
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.changelog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_reports ENABLE ROW LEVEL SECURITY;

-- Public read (zero login required for students)
CREATE POLICY "Public read active subjects" ON public.subjects FOR SELECT USING (is_active = true);
CREATE POLICY "Public read published materials" ON public.materials FOR SELECT USING (published = true);
CREATE POLICY "Public read topics" ON public.topics FOR SELECT USING (true);
CREATE POLICY "Public read questions" ON public.questions FOR SELECT USING (true);
CREATE POLICY "Public read question_sources" ON public.question_sources FOR SELECT USING (true);
CREATE POLICY "Public read changelog" ON public.changelog FOR SELECT USING (true);

-- Anonymous inserts for telemetry & issue reports ONLY (via API routes or direct)
CREATE POLICY "Anon insert telemetry" ON public.telemetry_events FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon insert issue_reports" ON public.issue_reports FOR INSERT WITH CHECK (true);

-- Admin full access (replace email claim check with your ADMIN_EMAIL in Supabase)
CREATE POLICY "Admin read telemetry" ON public.telemetry_events FOR SELECT
  USING (auth.jwt() ->> 'role' = 'authenticated');
CREATE POLICY "Admin manage reports" ON public.issue_reports FOR ALL
  USING (auth.jwt() ->> 'role' = 'authenticated');
CREATE POLICY "Admin manage materials" ON public.materials FOR ALL
  USING (auth.jwt() ->> 'role' = 'authenticated');
