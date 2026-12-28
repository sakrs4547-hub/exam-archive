"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  ArrowLeft,
  FileText,
  Info,
  Clock,
  Layers,
  BarChart3,
  BookOpen,
} from "lucide-react";
import {
  ACADEMIC_YEARS,
  ARCHIVE_META,
  DRIVE_MATERIALS,
  EXECUTIVE_INSIGHTS,
  SUBJECTS,
  TFIDF_STATS,
} from "@/data/analysis-data";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { cn, getPriorityMeta } from "@/lib/utils";
import { trackEvent } from "@/lib/telemetry";
import {
  DataPanel,
  EpistemicTag,
  InlineNotice,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

interface OverviewViewProps {
  onNavigateTab: (tab: "archive" | "analytics" | "topics" | "study" | "admin") => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenStudy: (mode: "plan" | "flash" | "top20") => void;
  onOpenExamNight: () => void;
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
  onOpenMaterialEvidence: (material: DriveMaterial, page?: number) => void;
  onQuickSearch: (query: string) => void;
}

const hmStyle = (level: number): React.CSSProperties => {
  if (level === 0) {
    return {
      background: "var(--bg-subtle)",
      color: "var(--text-muted)",
      borderColor: "var(--border)",
    };
  }
  if (level === 1) {
    return {
      background: "var(--steel-soft)",
      color: "var(--steel)",
      borderColor: "color-mix(in srgb, var(--steel) 28%, transparent)",
    };
  }
  if (level === 2) {
    return {
      background: "var(--gold-soft)",
      color: "var(--gold-deep)",
      borderColor: "color-mix(in srgb, var(--gold) 40%, transparent)",
    };
  }
  return {
    background: "var(--danger-soft)",
    color: "var(--danger)",
    borderColor: "color-mix(in srgb, var(--danger) 42%, transparent)",
  };
};

const hmGlyph = (level: number) => {
  if (level === 0) return "—";
  if (level === 1) return "ظهر";
  if (level === 2) return "محوري";
  return "حرفي";
};

export function OverviewView({
  onNavigateTab,
  onSelectSubject,
  onOpenStudy,
  onOpenTopicEvidence,
  onOpenMaterialEvidence,
  onQuickSearch,
}: OverviewViewProps) {
  const [heroQuery, setHeroQuery] = useState("");
  const [hmSubject, setHmSubject] = useState<string>("all");
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<string | null>(null);
  const [readout, setReadout] = useState("مرّر على أي خلية لمعاينة الحالة");

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  const totalTfidfPairs = useMemo(
    () => TFIDF_STATS.reduce((a, b) => a + b.pairs, 0),
    []
  );

  const hmRows = useMemo(() => {
    if (hmSubject === "all") {
      return SUBJECTS.map((s) => {
        const matrix: Record<string, number> = {};
        for (const y of ACADEMIC_YEARS) {
          const vals = s.topics.map((t) => t.yearMatrix[y] ?? 0);
          matrix[y] = vals.length ? Math.max(...vals) : 0;
        }
        return {
          id: s.id,
          label: s.nameAr,
          code: s.code,
          sub: `${s.analyzedExams} امتحانات`,
          countText: String(s.analyzedExams),
          matrix,
          subject: s,
          topic: s.topics[0],
        };
      });
    }
    const subj = SUBJECTS.find((s) => s.id === hmSubject);
    if (!subj) return [];
    return subj.topics.map((t) => ({
      id: t.id,
      label: t.title,
      code: `ص ${t.analysisPage}`,
      sub: getPriorityMeta(t.priority).label,
      countText: `${t.count}/${t.outOf}`,
      matrix: t.yearMatrix,
      subject: subj,
      topic: t,
    }));
  }, [hmSubject]);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) return;
    onQuickSearch(q);
  };

  return (
    <div className="space-y-10">
      {/* 1. Asymmetric Editorial Masthead */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-8 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <EpistemicTag kind="historical" />
            <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {ARCHIVE_META.periodLabel}
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-tight leading-[1.22]" style={{ color: "var(--text-primary)" }}>
              أرشيف وتحليل الامتحانات السابقة
              <span className="block mt-1 text-[20px] sm:text-[24px] font-normal" style={{ color: "var(--text-secondary)" }}>
                {ARCHIVE_META.institution}
              </span>
            </h1>
            <p className="text-[15px] leading-relaxed max-w-2xl" style={{ color: "var(--text-muted)" }}>
              مرجع توثيقي مفتوح لطلاب المعهد بدون تسجيل حساب. يجمع{" "}
              <strong className="tabular font-semibold" style={{ color: "var(--text-primary)" }}>
                72 امتحاناً محلّلاً
              </strong>{" "}
              عبر{" "}
              <strong className="tabular font-semibold" style={{ color: "var(--text-primary)" }}>
                10 مواد أساسية
              </strong>{" "}
              ويربطها مباشرة بـ{" "}
              <strong className="tabular font-semibold" style={{ color: "var(--text-primary)" }}>
                {DRIVE_MATERIALS.length} وثيقة أصلية
              </strong>{" "}
              على Google Drive.
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleHeroSubmit} className="max-w-xl space-y-2.5">
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  style={{ color: "var(--text-muted)" }}
                  strokeWidth={1.7}
                />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="ابحث عن: القطار، 174×78، tan⁻¹x، جاوس، BAS031..."
                  className="ds-input w-full ps-9 pe-3 py-2.5 text-[14px]"
                />
              </div>
              <button
                type="submit"
                className="ds-btn-primary px-5 text-[14px] font-medium shrink-0 cursor-pointer"
              >
                بحث
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
              <span>وصول سريع:</span>
              {[
                { q: "القطار", label: "القطار" },
                { q: "174×78", label: "مجسم 174×78" },
                { q: "tan⁻¹x", label: "tan⁻¹x" },
                { q: "المثلث القائم", label: "المثلث القائم" },
                { q: "موضوع-ناقص", label: "اختبار بحث صفري" },
              ].map((s) => (
                <button
                  key={s.q}
                  type="button"
                  onClick={() => onQuickSearch(s.q)}
                  className="underline underline-offset-4 decoration-[var(--border-strong)] hover:decoration-[var(--gold)] transition-colors cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </form>

          {/* Calm Navigation Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenStudy("plan")}
              className="ds-btn-secondary px-3.5 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-4 h-4" strokeWidth={1.65} /> خطة مراجعة بالوقت
            </button>
            <button
              type="button"
              onClick={() => onOpenStudy("top20")}
              className="ds-btn-secondary px-3.5 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-4 h-4" strokeWidth={1.65} /> أهم 20 فكرة
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("analytics")}
              className="ds-btn-secondary px-3.5 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" strokeWidth={1.65} /> التحليلات والمقارنات
            </button>
            {analysisMaster && (
              <button
                type="button"
                onClick={() => onOpenMaterialEvidence(analysisMaster, 1)}
                className="ds-btn-ghost px-3 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{ color: "var(--gold-deep)" }}
              >
                <FileText className="w-4 h-4" strokeWidth={1.65} /> قراءة التقرير الأصلي (55 ص)
              </button>
            )}
          </div>
        </div>

        {/* Right Summary Ledger (Hairline Editorial Spec Table) */}
        <DataPanel className="lg:col-span-4 overflow-hidden">
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}
          >
            <span className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
              ملخص جرد الأرشيف
            </span>
            <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
              {ARCHIVE_META.updatedAt}
            </span>
          </div>
          <dl className="divide-y text-[13px]" style={{ borderColor: "var(--border)" }}>
            {[
              { label: "الامتحانات المحلّلة", val: "72", sub: "64 ترم أول · 8 صيفي" },
              { label: "النسخ الخام الممسوحة", val: "148", sub: "استُبعد 21 مكرراً" },
              { label: "المواد المغطّاة", val: "10", sub: "باستثناء الكمبيوتر والإنتاج والكيمياء" },
              { label: "وثائق Google Drive", val: String(DRIVE_MATERIALS.length), sub: "566 صفحة امتحانات" },
              { label: "أزواج تشابه TF-IDF", val: String(totalTfidfPairs), sub: "عتبة تطابق 0.45 فأعلى" },
            ].map((row) => (
              <div key={row.label} className="px-4 py-3 flex items-baseline justify-between gap-3">
                <dt>
                  <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                    {row.label}
                  </div>
                  <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {row.sub}
                  </div>
                </dt>
                <dd className="mono text-[20px] font-semibold tabular shrink-0" style={{ color: "var(--text-primary)" }}>
                  {row.val}
                </dd>
              </div>
            ))}
          </dl>
        </DataPanel>
      </section>

      {/* 2. Subject Index Ledger (Editorial Table instead of repeated identical card grid) */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="INDEX · 10 COURSES"
          title="فهرس المواد الدراسية المحلّلة"
          description="اختر أي مادة لعرض هيكل الامتحانات سنة بسنة، الموضوعات المتكررة، التكرارات الحرفية، والوثائق المرتبطة."
          actions={
            <button
              type="button"
              onClick={() => onNavigateTab("topics")}
              className="text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer hover:underline underline-offset-4"
              style={{ color: "var(--text-primary)" }}
            >
              فتح الملفات التفصيلية <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          }
        />

        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ds-table min-w-[680px]">
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>المادة الدراسية</th>
                  <th className="hidden md:table-cell">الممتحنون</th>
                  <th className="text-center">الامتحانات</th>
                  <th className="text-center">الدرجة</th>
                  <th className="text-center">شبه مؤكد</th>
                  <th className="text-end">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {SUBJECTS.map((s) => {
                  const gCount = s.topics.filter((t) => t.priority === "guaranteed").length;
                  return (
                    <tr key={s.id} className="cursor-pointer" onClick={() => onSelectSubject(s.id)}>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <span className="mono text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                            {s.code}
                          </span>
                          {s.oldCode && (
                            <span
                              className="mono text-[11px] line-through"
                              style={{ color: "var(--text-muted)" }}
                              title={`الكود السابق: ${s.oldCode}`}
                            >
                              {s.oldCode}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                          {s.nameAr}
                        </div>
                        <div className="ltr-inline text-[12px]" style={{ color: "var(--text-muted)" }}>
                          {s.nameEn}
                        </div>
                      </td>
                      <td className="hidden md:table-cell max-w-[230px] truncate" style={{ color: "var(--text-secondary)" }}>
                        {s.examiners}
                      </td>
                      <td className="text-center mono tabular">{s.analyzedExams}</td>
                      <td className="text-center">
                        <span className="mono tabular font-medium">{s.latestMarks}</span>
                        {s.previousMarks !== s.latestMarks && (
                          <span className="mono text-[11px] line-through ms-1" style={{ color: "var(--text-muted)" }}>
                            {s.previousMarks}
                          </span>
                        )}
                      </td>
                      <td className="text-center">
                        <StatusBadge tone={gCount >= 4 ? "danger" : gCount >= 2 ? "gold" : "neutral"}>
                          {gCount} أفكار
                        </StatusBadge>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSubject(s.id);
                          }}
                          className="ds-btn-ghost px-2.5 py-1 text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <BookOpen className="w-3.5 h-3.5" strokeWidth={1.65} /> عرض
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataPanel>
      </section>

      {/* 3. Temporal Repetition Heatmap */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="TEMPORAL MATRIX"
          title="خريطة التكرار عبر السنوات"
          description="تتبع ظهور المواد أو موضوعات مادة محددة من 2020/21 حتى 2025/26 شاملاً امتحانات الصيف المتاحة."
          actions={
            <select
              aria-label="تصفية الخريطة حسب المادة"
              value={hmSubject}
              onChange={(e) => {
                setHmSubject(e.target.value);
                trackEvent("subject_filter", "tool", `heatmap:${e.target.value}`);
              }}
              className="ds-input px-3 py-1.5 text-[13px] font-medium cursor-pointer"
            >
              <option value="all">ملخص المواد العشرة</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} ({s.code})
                </option>
              ))}
            </select>
          }
        />

        <DataPanel className="p-4 sm:p-5 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-separate border-spacing-1 text-[12px]">
              <thead>
                <tr>
                  <th className="text-start font-semibold px-2 py-1.5" style={{ color: "var(--text-muted)" }}>
                    {hmSubject === "all" ? "المادة الدراسية" : "الموضوع / الفكرة"}
                  </th>
                  {ACADEMIC_YEARS.map((y) => (
                    <th
                      key={y}
                      className="mono text-center font-medium px-1 py-1.5 transition-colors"
                      style={{ color: hoverCol === y ? "var(--text-primary)" : "var(--text-muted)" }}
                    >
                      {y}
                    </th>
                  ))}
                  <th className="text-center font-semibold px-2 py-1.5" style={{ color: "var(--text-muted)" }}>
                    {hmSubject === "all" ? "الإجمالي" : "التكرار"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {hmRows.map((row, ri) => (
                  <tr key={row.id}>
                    <td
                      className="px-2.5 py-2 rounded-[4px] max-w-[240px] border transition-colors"
                      style={{
                        background: hoverRow === ri ? "var(--bg-subtle)" : "transparent",
                        borderColor: hoverRow === ri ? "var(--border-strong)" : "transparent",
                      }}
                    >
                      <div className="font-medium truncate" style={{ color: "var(--text-primary)" }}>
                        {row.label}
                      </div>
                      <div className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {row.code} · {row.sub}
                      </div>
                    </td>
                    {ACADEMIC_YEARS.map((y) => {
                      const level = row.matrix[y] ?? 0;
                      const style = hmStyle(level);
                      const highlighted = hoverRow === ri || hoverCol === y;
                      return (
                        <td key={y} className="p-0">
                          <button
                            type="button"
                            onMouseEnter={() => {
                              setHoverRow(ri);
                              setHoverCol(y);
                              setReadout(`${row.label} | ${y} | ${hmGlyph(level)}`);
                            }}
                            onMouseLeave={() => {
                              setHoverRow(null);
                              setHoverCol(null);
                            }}
                            onClick={() => {
                              trackEvent("heatmap_click", "topic", row.id, { year: y, level });
                              if (hmSubject === "all") onSelectSubject(row.subject.id);
                              else if (row.topic) onOpenTopicEvidence(row.topic, row.subject);
                            }}
                            className="ds-hm-cell w-full h-9 rounded-[4px] border text-[11px] font-medium flex items-center justify-center"
                            style={{
                              ...style,
                              outline: highlighted ? "1px solid var(--gold)" : "none",
                            }}
                            aria-label={`${row.label} في ${y}: ${hmGlyph(level)}`}
                          >
                            {hmGlyph(level)}
                          </button>
                        </td>
                      );
                    })}
                    <td className="mono text-center font-semibold tabular px-2" style={{ color: "var(--text-primary)" }}>
                      {row.countText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            className="pt-3 border-t flex flex-wrap items-center justify-between gap-3 text-[12px]"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="flex flex-wrap items-center gap-3" style={{ color: "var(--text-muted)" }}>
              <span>مفتاح الحالة:</span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-3 h-3 rounded-[2px] border inline-block" style={hmStyle(0)} /> غائب / غير متاح
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-3 h-3 rounded-[2px] border inline-block" style={hmStyle(1)} /> ظهر
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-3 h-3 rounded-[2px] border inline-block" style={hmStyle(2)} /> محوري
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-3 h-3 rounded-[2px] border inline-block" style={hmStyle(3)} /> تكرار حرفي
              </span>
            </div>
            <span className="mono text-[12px] truncate max-w-full" style={{ color: "var(--text-secondary)" }}>
              {readout}
            </span>
          </div>
        </DataPanel>
      </section>

      {/* 4. Executive Findings (Editorial Numbered Two-Column Layout) */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="EXECUTIVE FINDINGS · P.2–3"
          title="النتائج التحليلية الرئيسية"
          description="ملخص مستخلص من مراجعة ست سنوات من الامتحانات وملحق 2019."
          actions={<EpistemicTag kind="calculated" />}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
          {EXECUTIVE_INSIGHTS.map((ins, i) => (
            <article
              key={ins.id}
              className={cn(
                "pt-4 border-t space-y-2.5",
                i < 2 ? "md:border-t" : ""
              )}
              style={{ borderColor: "var(--border-strong)" }}
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="mono font-semibold" style={{ color: "var(--gold-deep)" }}>
                  0{i + 1}
                </span>
                <span className="mono" style={{ color: "var(--text-muted)" }}>
                  ANALYSIS P.{ins.page}
                </span>
              </div>
              <h3 className="text-[17px] font-semibold" style={{ color: "var(--text-primary)" }}>
                {ins.title}
              </h3>
              <p className="text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {ins.summary}
              </p>
              <ul className="space-y-1.5 text-[13px] pt-1" style={{ color: "var(--text-muted)" }}>
                {ins.proofs.slice(0, 3).map((p, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ background: "var(--gold)" }} aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Transparency Note */}
      <InlineNotice tone="neutral" icon={<Info className="w-4 h-4" strokeWidth={1.65} />}>
        <strong>حدود البيانات والمنهجية:</strong> التحليل مبني على السجلات المتاحة حتى ديسمبر 2026؛ استُبعدت مواد{" "}
        {ARCHIVE_META.excludedSubjects.join("، ")}. الاستنتاجات المستقبلية هي مؤشرات إحصائية مبنية على التكرار التاريخي وليست تأكيداً لمحتوى الامتحانات القادمة.
      </InlineNotice>
    </div>
  );
}
