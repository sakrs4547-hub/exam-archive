"use client";

import React, { useMemo, useState } from "react";
import { Search, ArrowUpLeft } from "lucide-react";
import {
  ACADEMIC_YEARS,
  ARCHIVE_META,
  DRIVE_MATERIALS,
  EXECUTIVE_INSIGHTS,
  SUBJECTS,
  TFIDF_STATS,
} from "@/data/analysis-data";
import { ALL_EXAM_CONTACT_SHEET, FEATURED_EXAM_SCANS } from "@/lib/scans";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { trackEvent } from "@/lib/telemetry";

interface OverviewViewProps {
  onNavigateTab: (tab: "archive" | "analytics" | "topics" | "study" | "admin") => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenStudy: (mode: "plan" | "flash" | "top20" | "mock") => void;
  onOpenExamNight: () => void;
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
  onOpenMaterialEvidence: (material: DriveMaterial, page?: number) => void;
  onQuickSearch: (query: string) => void;
}

const ARABIC_ORD = ["٠١", "٠٢", "٠٣", "٠٤"];

export function OverviewView({
  onNavigateTab,
  onSelectSubject,
  onOpenStudy,
  onOpenTopicEvidence,
  onOpenMaterialEvidence,
  onQuickSearch,
}: OverviewViewProps) {
  const [heroQuery, setHeroQuery] = useState("");
  const [stackHovered, setStackHovered] = useState(false);
  const [hmSubject, setHmSubject] = useState("all");

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  const totalTfidf = useMemo(
    () => TFIDF_STATS.reduce((a, b) => a + b.pairs, 0),
    []
  );

  const openExamByCode = (code: string) => {
    const m = DRIVE_MATERIALS.find((x) => x.catalogCode === code);
    if (m) onOpenMaterialEvidence(m, 1);
  };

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
          summary: `${s.analyzedExams}`,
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
      summary: `${t.count}/${t.outOf}`,
      matrix: t.yearMatrix,
      subject: subj,
      topic: t,
    }));
  }, [hmSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroQuery.trim()) return;
    onQuickSearch(heroQuery.trim());
  };

  return (
    <div className="w-full">
      {/* ==================== 1. EDITORIAL MAGAZINE COVER HERO ==================== */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 space-y-7">
            <div className="space-y-4">
              <p className="mono text-[12px] tracking-wide" style={{ color: "var(--gold-deep)" }}>
                ARCHIVE · {ARCHIVE_META.periodLabel}
              </p>
              <h1
                className="font-display text-[40px] sm:text-[52px] lg:text-[58px] font-bold leading-[1.16] tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                ست سنين امتحانات…
                <span className="block" style={{ color: "var(--text-secondary)" }}>
                  ورقة بورقة، والدليل قدام عينك.
                </span>
              </h1>
              <p className="text-[16px] leading-[1.75] max-w-lg" style={{ color: "var(--text-muted)" }}>
                فحصنا <strong style={{ color: "var(--text-primary)" }}>566 صفحة ممسوحة</strong> من امتحانات كينج مريوط وجمعنا كل سؤال متكرر وكل تغيير حصل في المنهج والممتحنين — متاح لكل طالب من غير تسجيل.
              </p>
            </div>

            {/* Minimal single-rule editorial search */}
            <form onSubmit={handleSubmit} className="max-w-md space-y-3">
              <div
                className="flex items-center gap-3 pb-2.5 border-b-2 transition-colors focus-within:border-[var(--gold)]"
                style={{ borderColor: "var(--text-primary)" }}
              >
                <Search className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} strokeWidth={1.6} />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="ابحث في الأرشيف: القطار، 174×78، tan⁻¹x…"
                  className="w-full bg-transparent outline-none text-[15px]"
                  style={{ color: "var(--text-primary)" }}
                />
                <button
                  type="submit"
                  className="text-[13px] font-semibold shrink-0 cursor-pointer hover:opacity-70"
                  style={{ color: "var(--text-primary)" }}
                >
                  افتح ←
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                {["القطار", "174×78", "tan⁻¹x", "المثلث القائم"].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onQuickSearch(q)}
                    className="hover:underline underline-offset-4 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onQuickSearch("موضوع-ناقص")}
                  className="hover:underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--danger)" }}
                >
                  بحث صفري
                </button>
              </div>
            </form>

            {/* Bare Typographic Numerals (NO boxes around them!) */}
            <div
              className="pt-6 border-t flex flex-wrap items-baseline gap-x-10 gap-y-4"
              style={{ borderColor: "var(--border)" }}
            >
              <div>
                <div className="font-display text-[38px] font-bold leading-none tabular">72</div>
                <div className="text-[12.5px] mt-1" style={{ color: "var(--text-muted)" }}>امتحان اتحلل</div>
              </div>
              <div>
                <div className="font-display text-[38px] font-bold leading-none tabular">10</div>
                <div className="text-[12.5px] mt-1" style={{ color: "var(--text-muted)" }}>مواد أساسية</div>
              </div>
              <div>
                <div className="font-display text-[38px] font-bold leading-none tabular">{DRIVE_MATERIALS.length}</div>
                <div className="text-[12.5px] mt-1" style={{ color: "var(--text-muted)" }}>ملف أصلي</div>
              </div>
              <div>
                <div className="font-display text-[38px] font-bold leading-none tabular" style={{ color: "var(--gold-deep)" }}>
                  {totalTfidf}
                </div>
                <div className="text-[12.5px] mt-1" style={{ color: "var(--text-muted)" }}>تطابق نصي</div>
              </div>
            </div>
          </div>

          {/* Physical Fanned Stack of REAL Scanned Exam Pages */}
          <div
            className="lg:col-span-6 relative h-[380px] sm:h-[460px] flex items-center justify-center"
            onMouseEnter={() => setStackHovered(true)}
            onMouseLeave={() => setStackHovered(false)}
          >
            {/* Soft archival backdrop slab */}
            <div
              className="absolute inset-x-4 sm:inset-x-8 inset-y-1 rounded-[4px] border"
              style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}
              aria-hidden="true"
            />

            {FEATURED_EXAM_SCANS.map((scan, idx) => {
              const positions = [
                // Front center: Mechanics 1 2026
                {
                  rot: stackHovered ? 0 : -1.5,
                  tx: 0,
                  ty: stackHovered ? -10 : 0,
                  z: 30,
                  scale: 1,
                },
                // Left back: Math 2 2025
                {
                  rot: stackHovered ? -11 : -7,
                  tx: stackHovered ? -120 : -68,
                  ty: stackHovered ? 12 : 18,
                  z: 20,
                  scale: 0.9,
                },
                // Right back: Math 1 2026
                {
                  rot: stackHovered ? 10 : 6.5,
                  tx: stackHovered ? 118 : 66,
                  ty: stackHovered ? 16 : 22,
                  z: 10,
                  scale: 0.88,
                },
              ][idx];

              return (
                <button
                  key={scan.code}
                  type="button"
                  onClick={() => openExamByCode(scan.code)}
                  className="archival-plate absolute w-[210px] sm:w-[258px] p-1.5 rounded-[2px] cursor-pointer text-start group"
                  style={{
                    zIndex: positions.z,
                    transform: `translate(${positions.tx}px, ${positions.ty}px) rotate(${positions.rot}deg) scale(${positions.scale})`,
                  }}
                  aria-label={`فتح ورقة امتحان ${scan.label}`}
                >
                  <div className="overflow-hidden aspect-[3/4.2] bg-white">
                    <img
                      src={scan.src}
                      alt={scan.label}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="pt-1.5 px-1 flex items-center justify-between gap-2 text-[10.5px] text-[#101D2B]">
                    <span className="font-semibold truncate">{scan.label}</span>
                    <span className="mono opacity-70 shrink-0">{scan.date}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 2. REAL CONTACT SHEET FILMSTRIP (ALL 8 EXAMS) ==================== */}
      <section
        className="border-y py-10"
        style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-[26px] sm:text-[30px] font-bold">
                أوراق الامتحانات الأصلية
              </h2>
              <p className="text-[13.5px]" style={{ color: "var(--text-muted)" }}>
                معاينة حقيقية لأول ورقة من كل ملف امتحانات — اضغط على أي نسخة لفتحها كاملة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("archive")}
              className="text-[13px] font-semibold underline underline-offset-4 cursor-pointer"
              style={{ color: "var(--text-primary)" }}
            >
              كل الـ {DRIVE_MATERIALS.length} ملف ←
            </button>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-3 no-scrollbar xl:grid xl:grid-cols-8 xl:overflow-visible xl:pb-0">
            {ALL_EXAM_CONTACT_SHEET.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => openExamByCode(item.code)}
                className="shrink-0 w-[156px] sm:w-[172px] xl:w-auto text-start group cursor-pointer space-y-2"
              >
                <div className="archival-plate p-1 rounded-[2px] group-hover:-translate-y-1 transition-transform">
                  <div className="aspect-[3/4.1] overflow-hidden bg-white">
                    <img
                      src={item.src}
                      alt={`امتحان ${item.year}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
                <div className="space-y-0.5 px-0.5">
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="mono text-[12px] font-semibold">{item.year}</span>
                    <span className="mono text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                      {item.pages}p
                    </span>
                  </div>
                  <div className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                    {item.note}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 3. FULL-BLEED MIDNIGHT NAVY FINDINGS BAND ==================== */}
      <section className="band-navy py-16 sm:py-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "rgba(245,242,234,0.16)" }}>
            <div className="space-y-2 max-w-2xl">
              <p className="mono text-[12px]" style={{ color: "#B99A62" }}>
                خلاصة 55 صفحة تحليل
              </p>
              <h2 className="font-display text-[32px] sm:text-[42px] font-bold leading-tight">
                أربع حقائق طلعت من مراجعة 566 صفحة
              </h2>
            </div>
            {analysisMaster && (
              <button
                type="button"
                onClick={() => onOpenMaterialEvidence(analysisMaster, 2)}
                className="text-[13px] font-medium underline underline-offset-4 cursor-pointer"
                style={{ color: "#B99A62" }}
              >
                افتح صفحة الملخص في التقرير ←
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {EXECUTIVE_INSIGHTS.map((ins, i) => (
              <article key={ins.id} className="space-y-3">
                <div className="font-display text-[48px] font-bold leading-none" style={{ color: "#B99A62" }}>
                  {ARABIC_ORD[i]}
                </div>
                <h3 className="text-[18px] font-semibold leading-snug" style={{ color: "#F5F2EA" }}>
                  {ins.title}
                </h3>
                <p className="text-[13.5px] leading-[1.75]" style={{ color: "#C3CED8" }}>
                  {ins.summary}
                </p>
                <div className="pt-2 border-t text-[12px] space-y-1.5" style={{ borderColor: "rgba(245,242,234,0.14)", color: "#9BAAB8" }}>
                  {ins.proofs.slice(0, 2).map((p, idx) => (
                    <p key={idx}>— {p}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. DOT-MATRIX REPETITION TIMELINE ==================== */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-[30px] sm:text-[34px] font-bold">
              خريطة التكرار عبر السنين
            </h2>
            <p className="text-[14px]" style={{ color: "var(--text-muted)" }}>
              النقطة الكبيرة الحمراء معناها السؤال اتعاد بالنص. اختار أي مادة تشوف تفاصيل موضوعاتها.
            </p>
          </div>

          <select
            aria-label="اختيار المادة"
            value={hmSubject}
            onChange={(e) => {
              setHmSubject(e.target.value);
              trackEvent("subject_filter", "tool", `heatmap:${e.target.value}`);
            }}
            className="ds-input px-3 py-2 text-[13px] font-medium cursor-pointer"
          >
            <option value="all">كل المواد العشرة</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameAr} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto border-t" style={{ borderColor: "var(--border-strong)" }}>
          <table className="w-full min-w-[660px] text-[13.5px]">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)" }}>
                <th className="text-start py-3 pe-4 font-semibold" style={{ color: "var(--text-muted)" }}>
                  {hmSubject === "all" ? "المادة" : "الموضوع"}
                </th>
                {ACADEMIC_YEARS.map((y) => (
                  <th key={y} className="mono text-center py-3 px-2 font-medium text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {y}
                  </th>
                ))}
                <th className="mono text-center py-3 ps-4 font-medium text-[12px]" style={{ color: "var(--text-muted)" }}>
                  العدد
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
              {hmRows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                  <td className="py-3.5 pe-4 max-w-[260px]">
                    <button
                      type="button"
                      onClick={() =>
                        hmSubject === "all"
                          ? onSelectSubject(row.subject.id)
                          : row.topic && onOpenTopicEvidence(row.topic, row.subject)
                      }
                      className="text-start hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span className="font-semibold">{row.label}</span>
                      <span className="mono text-[11px] ms-2" style={{ color: "var(--text-muted)" }}>
                        {row.code}
                      </span>
                    </button>
                  </td>
                  {ACADEMIC_YEARS.map((y) => {
                    const lvl = row.matrix[y] ?? 0;
                    return (
                      <td key={y} className="py-3.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            trackEvent("heatmap_click", "topic", row.id, { year: y, level: lvl });
                            if (hmSubject === "all") onSelectSubject(row.subject.id);
                            else if (row.topic) onOpenTopicEvidence(row.topic, row.subject);
                          }}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                          title={`${row.label} (${y}): ${lvl === 0 ? "غائب" : lvl === 1 ? "ظهر" : lvl === 2 ? "محوري" : "تكرار حرفي"}`}
                          aria-label={`${row.label} ${y}`}
                        >
                          {lvl === 0 ? (
                            <span className="w-1.5 h-1.5 rounded-full opacity-25" style={{ background: "var(--text-muted)" }} />
                          ) : lvl === 1 ? (
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--steel)" }} />
                          ) : lvl === 2 ? (
                            <span className="w-3.5 h-3.5 rounded-full" style={{ background: "var(--gold)" }} />
                          ) : (
                            <span
                              className="w-4 h-4 rounded-full ring-2 ring-offset-2"
                              style={{
                                background: "var(--danger)",
                                ["--tw-ring-color" as string]: "var(--danger-soft)",
                                ["--tw-ring-offset-color" as string]: "var(--bg-canvas)",
                              }}
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                  <td className="mono text-center py-3.5 ps-4 font-semibold tabular">
                    {row.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
          <span className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full opacity-35" style={{ background: "var(--text-muted)" }} /> غائب / غير متاح
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--steel)" }} /> ظهر بالامتحان
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full" style={{ background: "var(--gold)" }} /> موضوع محوري
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-4 h-4 rounded-full" style={{ background: "var(--danger)" }} /> تكرار حرفي / شبه حرفي
          </span>
        </div>
      </section>

      {/* ==================== 5. EDITORIAL DOTTED-LEADER COURSE INDEX ==================== */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 pb-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-12" style={{ borderColor: "var(--border-strong)" }}>
          <div>
            <h2 className="font-display text-[30px] sm:text-[34px] font-bold">
              فهرس المواد العشرة
            </h2>
            <p className="text-[14px]" style={{ color: "var(--text-muted)" }}>
              اضغط على أي مادة عشان تفتح ملفها الكامل وصورة صفحتها من التقرير.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium">
            <button type="button" onClick={() => onOpenStudy("plan")} className="underline underline-offset-4 cursor-pointer">
              خطة مذاكرة بالوقت
            </button>
            <button type="button" onClick={() => onOpenStudy("mock")} className="underline underline-offset-4 cursor-pointer" style={{ color: "var(--gold-deep)" }}>
              امتحان تجريبي بمؤقت
            </button>
            <button type="button" onClick={() => onOpenStudy("top20")} className="underline underline-offset-4 cursor-pointer">
              أهم 20 فكرة
            </button>
            <button type="button" onClick={() => onOpenStudy("flash")} className="underline underline-offset-4 cursor-pointer">
              فلاش كاردز
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-1">
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSubject(s.id)}
              className="py-3.5 flex items-baseline gap-2 text-start group cursor-pointer border-b border-transparent hover:border-[var(--border)] transition-colors"
            >
              <span className="font-display text-[20px] font-bold group-hover:text-[var(--gold-deep)] transition-colors shrink-0">
                {s.nameAr}
              </span>
              <span className="mono text-[11.5px] shrink-0" style={{ color: "var(--text-muted)" }}>
                {s.code}
              </span>
              <span className="leader-dots" aria-hidden="true" />
              <span className="mono text-[12px] shrink-0 tabular" style={{ color: "var(--text-secondary)" }}>
                {s.analyzedExams} امتح · {s.latestMarks} د
              </span>
              <ArrowUpLeft className="w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" strokeWidth={1.7} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
