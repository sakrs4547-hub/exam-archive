# المَرصَد الأكاديمي — دليل التسليم والاستكمال (`HANDOFF.md`)

هذا المستودع هو المرجع الكامل لمنصة **أرشيف وتحليل الامتحانات السابقة والمحاضرات والسكاشن** (الترم الأول أولاً، وقابل للتوسّع لأي ترم أو مادة).

## الهدف الأساسي
- **للطلاب (الدفعة):** دخول مفتوح فوراً **بدون تسجيل حساب أو إيميل**.
- **للأدمن (صاحب المشروع فقط):** لوحة `/admin` محمية بتسجيل دخول الأدمن فقط لإدارة الملفات ومتابعة **إحصائيات مجهولة لحظية** لكل التفاعلات، البحث، **البحث الصفري (Zero-Result Searches)**، وبلاغات الأخطاء.
- **مثلث التوثيق الأكاديمي:** ربط ثلاثي موثّق برقم الصفحة بين **(ورقة الامتحان ↔ المحاضرة ↔ السكشن/الشيت)** + الملف التحليلي الشامل.

## حالة المشروع الحالية
- تم تهيئة **Next.js 16 (App Router + TypeScript + Tailwind CSS)** مع تحقق نجاح `npm run build`.
- تم تثبيت كل المكتبات الأساسية في `package.json`:
  - **UI & Motion:** `framer-motion`, `lucide-react`, `cmdk`, `sonner`, `next-themes`, `clsx`, `tailwind-merge`
  - **Analytics & Tables:** `echarts`, `recharts`, `@tanstack/react-table`
  - **PDF & Validation:** `pdfjs-dist`, `zod`, `papaparse`, `date-fns`
  - **Backend:** `@supabase/supabase-js`, `@supabase/ssr`
- بيئة بايثون لتحليل واستخراج ملفات Excel / PDF / Word تُجهَّز تلقائياً في `/home/antigravity/.venvs/archive-tools` عبر `.agents/environment.json` (`openpyxl`, `pandas`, `pymupdf`, `pdfplumber`, `python-docx`, `pypdf`).
- المهارات المخصصة محفوظة داخل `.agents/skills/`:
  - `exam-archive-design`
  - `exam-data-pipeline`
  - `exam-admin-telemetry`
- نسخة المحاكي التفاعلي المبدئي محفوظة في `docs/exam_archive_simulator.html`.

## الخطوات القادمة (من أي حساب أو جلسة جديدة)
1. استلام **رابط الموقع المرجعي** من المستخدم (إن وُجد) لاعتماد التفاصيل البصرية والحركات المفضلة.
2. استلام **الملف التحليلي + ملفات الامتحانات + المحاضرات + السكاشن**.
3. استخراج وتحويل البيانات الحقيقية باستخدام أدوات بايثون إلى JSON/Seed مطابق لـ `zod` schema.
4. بناء صفحات التطبيق الكاملة (الرئيسية والـ Heatmap، خزانة الأرشيف، استوديو التحليلات، ملفات الموضوعات، عارض الـ PDF المزدوج، وضع ليلة الامتحان 80/20، ولوحة `/admin`).
5. ربط **Supabase** (Postgres + Auth للأدمن فقط + RLS) و**Cloudflare R2** للـ PDFs (صفر رسوم باندويدث).

## متغيرات البيئة المطلوبة لاحقاً (`.env.local` — لا تُرفع أبداً إلى Git)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (سيرفر فقط)
- `ADMIN_EMAIL`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`
