"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  ArrowLeft,
  Zap,
  ShieldCheck,
  FileText,
  Layers,
  BookOpen,
  Sparkles,
  TrendingUp,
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

interface OverviewViewProps {
  onNavigateTab: (tab: "archive" | "analytics" | "topics" | "study" | "admin") => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenStudy: (mode: "plan" | "flash" | "top20") => void;
  onOpenExamNight: () => void;
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
  onOpenMaterialEvidence: (material: DriveMaterial, page?: number) => void;
  onQuickSearch: (query: string) => void;
}

const cellBg = (level: number, isDark = true) => {
  if (level === 0) return "var(--bg-surface-2)";
  if (level === 1) return "color-mix(in srgb, var(--c-lecture) 30%, var(--bg-surface))";
  if (level === 2) return "color-mix(in srgb, var(--brand) 78%, var(--bg-surface))";
  return isDark ? "var(--c-exam)" : "var(--c-exam)";
};

const cellColor = (level: number) => {
  if (level === 0) return "var(--ink-soft)";
  if (level === 1) return "var(--ink)";
  if (level === 2) return "var(--brand-ink)";
  return "#ffffff";
};

const levelLabel = (level: number) => {
  if (level === 0) return "غائب / غير موثق";
  if (level === 1) return "ظهر";
  if (level === 2) return "محوري / متكرر";
  return "تكرار حرفي";
};

export function OverviewView({
  onNavigateTab,
  onSelectSubject,
  onOpenStudy,
  onOpenExamNight,
  onOpenTopicEvidence,
  onOpenMaterialEvidence,
  onQuickSearch,
}: OverviewViewProps) {
  const [heroQuery, setHeroQuery] = useState("");
  const [hmSubject, setHmSubject] = useState<string>("all");
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<string | null>(null);
  const [readout, setReadout] = useState("مرّر على أي خلية لمعاينة التكرار عبر السنين، أو اضغط لفتح الدليل");

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  // Build heatmap rows: either top representative row per subject ("all") or all topics of a chosen subject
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
          label: `${s.nameAr} (${s.code})`,
          sub: `${s.analyzedExams} امتحانات`,
          countText: `${s.analyzedExams}`,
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
      sub: `ص ${t.analysisPage} · ${getPriorityMeta(t.priority).label}`,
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
    <div className="space-y-6">
      {/* Hero Observatory Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="arc-card rounded-2xl p-5 sm:p-7 relative overflow-hidden"
      >
        {/* Decorative archival compass rings */}
        <svg
          className="pointer-events-none hidden lg:block absolute -left-16 -top-16 opacity-20"
          width="300"
          height="300"
          viewBox="0 0 280 280"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="140" cy="140" r="128" stroke="var(--brand)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="140" cy="140" r="96" stroke="var(--c-lecture)" strokeWidth="1" />
          <circle cx="140" cy="140" r="64" stroke="var(--c-both)" strokeWidth="1" strokeDasharray="2 4" />
          <line x1="140" y1="0" x2="140" y2="280" stroke="var(--line)" strokeWidth="1" />
          <line x1="0" y1="140" x2="280" y2="140" stroke="var(--line)" strokeWidth="1" />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="chip-brand mono px-2.5 py-1 rounded-full font-bold">
                {ARCHIVE_META.periodLabel}
              </span>
              <span className="chip-both px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full inline-block pulse-ring"
                  style={{ background: "var(--c-both)", color: "var(--c-both)" }}
                />
                بيانات حقيقية مستخرجة من تقرير الـ 55 صفحة
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold leading-snug">
              أرشيف امتحانات{" "}
              <span style={{ color: "var(--brand)" }}>كينج مريوط</span>… متحلل
              مادة مادة ومربوط بملفات{" "}
              <span style={{ color: "var(--c-lecture)" }}>المحاضرات</span> و
              <span style={{ color: "var(--c-section)" }}>السكاشن</span>
            </h2>

            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              دخول مفتوح لدفعتك من غير تسجيل حساب. مبني على تحليل{" "}
              <strong className="tabular" style={{ color: "var(--ink)" }}>
                72 امتحاناً
              </strong>{" "}
              في{" "}
              <strong className="tabular" style={{ color: "var(--ink)" }}>
                10 مواد أساسية
              </strong>{" "}
              (64 ترم أول فريد + 8 صيفي) مع فهرسة كاملة لـ{" "}
              <strong className="tabular" style={{ color: "var(--ink)" }}>
                67 ملفاً حقيقياً
              </strong>{" "}
              على Google Drive.
            </p>

            {/* Central Search Bar */}
            <form onSubmit={handleHeroSubmit} className="pt-1 max-w-xl">
              <div
                className="flex items-center gap-2 rounded-xl p-1.5 border"
                style={{
                  background: "var(--bg-deep)",
                  borderColor: "var(--line-strong)",
                  boxShadow: "0 10px 30px -16px var(--brand-glow)",
                }}
              >
                <Search className="mr-2 shrink-0 w-4 h-4" style={{ color: "var(--brand)" }} />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="ابحث عن: القطار، 174×78، tan⁻¹x، جاوس، BAS031..."
                  className="w-full bg-transparent outline-none text-sm py-1.5"
                  style={{ color: "var(--ink)" }}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-extrabold shrink-0 transition hover:brightness-110 cursor-pointer"
                  style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
                >
                  ابحث
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                <span style={{ color: "var(--ink-soft)" }}>اختصارات سريعة:</span>
                {[
                  { q: "القطار", cls: "chip-lecture" },
                  { q: "174×78", cls: "chip-exam" },
                  { q: "tan⁻¹x", cls: "chip-section" },
                  { q: "المثلث القائم", cls: "chip-both" },
                  { q: "موضوع-ناقص", cls: "chip-muted", label: "جرّب بحث صفري للأدمن" },
                ].map((s) => (
                  <button
                    key={s.q}
                    type="button"
                    onClick={() => onQuickSearch(s.q)}
                    className={cn(
                      s.cls,
                      "px-2.5 py-0.5 rounded-full font-semibold hover:scale-105 transition cursor-pointer"
                    )}
                  >
                    {s.label ?? s.q}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Archival Seal Card */}
          <div
            className="hidden lg:flex flex-col items-center justify-center w-52 shrink-0 p-4 rounded-2xl border text-center space-y-2.5"
            style={{ background: "var(--bg-deep)", borderColor: "var(--line-strong)" }}
          >
            <svg width="100" height="100" viewBox="0 0 100 100" aria-label="نسبة الامتحانات الفريدة">
              <circle cx="50" cy="50" r="41" fill="none" stroke="var(--bg-surface-3)" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="41"
                fill="none"
                stroke="var(--c-both)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="258"
                strokeDashoffset="36"
                transform="rotate(-90 50 50)"
              />
              <text
                x="50"
                y="47"
                textAnchor="middle"
                fontSize="20"
                fontWeight="800"
                fill="var(--ink)"
                className="tabular"
              >
                72
              </text>
              <text x="50" y="64" textAnchor="middle" fontSize="11" fill="var(--ink-muted)">
                امتحان اتحلل
              </text>
            </svg>
            <span className="stamp text-xs font-extrabold px-2.5 py-0.5 rounded">
              VERIFIED · SHA-256
            </span>
            <span className="mono text-xs" style={{ color: "var(--ink-soft)" }}>
              64 T1 + 8 SUMMER
            </span>
            {analysisMaster && (
              <button
                type="button"
                onClick={() => onOpenMaterialEvidence(analysisMaster, 1)}
                className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                style={{ color: "var(--brand)" }}
              >
                افتح الملف التحليلي (55 ص)
              </button>
            )}
          </div>
        </div>
      </motion.section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: "امتحانات اتفككت واتحللت",
            code: "EXAMS",
            value: "72",
            sub: "64 ترم أول فريد + 8 صيفي (من 148 نسخة)",
            chip: "chip-exam",
            color: "var(--c-exam)",
            points: "2,20 16,15 30,17 44,9 62,4",
          },
          {
            label: "مواد أساسية موثّقة",
            code: "SUBJECTS",
            value: "10",
            sub: "6 سنين + ملحق ترم ثاني 2019",
            chip: "chip-lecture",
            color: "var(--c-lecture)",
            points: "2,18 16,16 30,12 44,8 62,3",
          },
          {
            label: "ملفات حقيقية مفهرسة",
            code: "DRIVE",
            value: String(DRIVE_MATERIALS.length),
            sub: "566 صفحة امتحانات + محاضرات وشيتات",
            chip: "chip-both",
            color: "var(--c-both)",
            points: "2,19 16,14 30,10 44,7 62,3",
          },
          {
            label: "أزواج تشابه نصي (TF-IDF)",
            code: "REUSE",
            value: String(TFIDF_STATS.reduce((a, b) => a + b.pairs, 0)),
            sub: "أعلى تكرار: فيزياء 1 (21) ثم إنجليزي (14)",
            chip: "chip-section",
            color: "var(--c-section)",
            points: "2,20 16,12 30,14 44,6 62,4",
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.code}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.35 }}
            className="arc-card arc-card-hover rounded-2xl p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
                {kpi.label}
              </span>
              <span className={cn(kpi.chip, "mono text-xs px-1.5 py-0.5 rounded font-bold shrink-0")}>
                {kpi.code}
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <span className="text-3xl font-extrabold tabular">{kpi.value}</span>
              <svg width="64" height="24" viewBox="0 0 64 24" aria-hidden="true">
                <polyline
                  points={kpi.points}
                  fill="none"
                  stroke={kpi.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
              {kpi.sub}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Quick Start Bar ("ابدأ منين؟") */}
      <div className="arc-card rounded-2xl p-3.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-extrabold px-2" style={{ color: "var(--brand)" }}>
          ابدأ منين؟
        </span>
        {[
          { label: "خطة مذاكرة بالوقت", cls: "chip-exam", onClick: () => onOpenStudy("plan") },
          { label: "أهم 20 فكرة", cls: "chip-brand", onClick: () => onOpenStudy("top20") },
          { label: "فلاش كاردز (Space)", cls: "chip-lecture", onClick: () => onOpenStudy("flash") },
          { label: "قارن مادتين", cls: "chip-both", onClick: () => onNavigateTab("analytics") },
          {
            label: "فكرة مضمونة عشوائية",
            cls: "chip-section",
            onClick: () => {
              const all = SUBJECTS.flatMap((s) =>
                s.topics.filter((t) => t.priority === "guaranteed").map((t) => ({ t, s }))
              );
              const pick = all[Math.floor(Math.random() * all.length)];
              if (pick) onOpenTopicEvidence(pick.t, pick.s);
            },
          },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={btn.onClick}
            className={cn(btn.cls, "px-3 py-1.5 rounded-full font-bold transition hover:scale-[1.03] cursor-pointer")}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* 10 Subject Dossier Cards (5x2 Case-File Grid) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-extrabold">ملفات المواد العشرة (Case Files)</h3>
          <button
            type="button"
            onClick={() => onNavigateTab("topics")}
            className="text-xs font-bold cursor-pointer"
            style={{ color: "var(--brand)" }}
          >
            عرض التفاصيل الكاملة ←
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {SUBJECTS.map((s) => {
            const guaranteedCount = s.topics.filter((t) => t.priority === "guaranteed").length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSubject(s.id)}
                className="text-right arc-card arc-card-hover rounded-2xl p-3.5 relative overflow-hidden flex flex-col gap-2 cursor-pointer"
              >
                <div
                  className="h-1 w-full absolute top-0 left-0 right-0"
                  style={{ background: `var(--c-${s.colorKey})` }}
                />
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <span className="mono text-[11px] font-bold" style={{ color: "var(--brand)" }}>
                    {s.code}
                  </span>
                  <span className="mono text-[10px] chip-muted px-1.5 py-0.5 rounded tabular">
                    {s.analyzedExams} امتحان
                  </span>
                </div>
                <div className="text-sm font-extrabold leading-snug">{s.nameAr}</div>
                <div className="flex items-center justify-between text-[11px] mt-auto pt-1" style={{ color: "var(--ink-soft)" }}>
                  <span>{guaranteedCount} شبه مؤكد</span>
                  {s.oldCode && (
                    <span className="chip-section px-1.5 py-0.5 rounded text-[10px] font-bold">
                      محدّث
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Crosshair Heatmap */}
      <section className="arc-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold">خريطة الحرارة الزمنية الحقيقية</h3>
              <span className="chip-brand text-xs px-2 py-0.5 rounded-full font-bold">
                تفاعلية · Crosshair
              </span>
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--ink-muted)" }}>
              اعرض ذروة التكرار لكل المواد أو اختَر مادة محددة لرؤية موضوعاتها سنة بسنة (2020/21 ← 2025/26).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={hmSubject}
              onChange={(e) => {
                setHmSubject(e.target.value);
                trackEvent("subject_filter", "tool", `heatmap:${e.target.value}`);
              }}
              className="arc-input rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              <option value="all">كل المواد الـ 10 (ملخص)</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <table className="w-full min-w-[680px] border-separate border-spacing-1.5 text-xs">
            <thead>
              <tr>
                <th className="text-right font-bold px-2 py-1.5" style={{ color: "var(--ink-muted)" }}>
                  {hmSubject === "all" ? "المادة والكود" : "الموضوع / الفكرة"}
                </th>
                {ACADEMIC_YEARS.map((y) => (
                  <th
                    key={y}
                    className="mono text-center font-bold px-1 py-1.5 transition-colors"
                    style={{
                      color: hoverCol === y ? "var(--brand)" : "var(--ink-muted)",
                    }}
                  >
                    {y}
                  </th>
                ))}
                <th className="text-center font-bold px-2 py-1.5" style={{ color: "var(--ink-muted)" }}>
                  {hmSubject === "all" ? "امتحانات" : "التكرار"}
                </th>
              </tr>
            </thead>
            <tbody>
              {hmRows.map((row, ri) => (
                <tr key={row.id}>
                  <td
                    className="px-2.5 py-2 rounded-lg font-bold transition-colors max-w-[260px]"
                    style={{
                      background:
                        hoverRow === ri
                          ? "color-mix(in srgb, var(--brand) 12%, var(--bg-surface-2))"
                          : "var(--bg-surface-2)",
                      color: "var(--ink)",
                    }}
                  >
                    <div className="truncate">{row.label}</div>
                    <div className="text-[11px] font-normal mt-0.5" style={{ color: "var(--ink-soft)" }}>
                      {row.sub}
                    </div>
                  </td>
                  {ACADEMIC_YEARS.map((y) => {
                    const level = row.matrix[y] ?? 0;
                    const isActive = hoverRow === ri || hoverCol === y;
                    return (
                      <td key={y} className="p-0">
                        <button
                          type="button"
                          onMouseEnter={() => {
                            setHoverRow(ri);
                            setHoverCol(y);
                            setReadout(`${row.label} · ${y} → ${levelLabel(level)}`);
                          }}
                          onMouseLeave={() => {
                            setHoverRow(null);
                            setHoverCol(null);
                          }}
                          onClick={() => {
                            trackEvent("heatmap_click", "topic", row.id, { year: y, level });
                            if (hmSubject === "all") {
                              onSelectSubject(row.subject.id);
                            } else if (row.topic) {
                              onOpenTopicEvidence(row.topic, row.subject);
                            }
                          }}
                          className="hm-cell w-full h-11 rounded-lg font-extrabold tabular flex items-center justify-center border"
                          style={{
                            background: cellBg(level),
                            color: cellColor(level),
                            borderColor: isActive ? "var(--brand)" : "transparent",
                          }}
                          title={`${row.label} (${y}): ${levelLabel(level)}`}
                        >
                          {level === 0 ? "·" : level === 1 ? "●" : level === 2 ? "★★" : "نصاً"}
                        </button>
                      </td>
                    );
                  })}
                  <td
                    className="mono text-center font-extrabold tabular rounded-lg px-2"
                    style={{ background: "var(--bg-deep)", color: "var(--brand)" }}
                  >
                    {row.countText}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend + Readout */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-xs"
          style={{ borderColor: "var(--line)" }}
        >
          <div className="flex flex-wrap items-center gap-2" style={{ color: "var(--ink-muted)" }}>
            <span>شدة الظهور:</span>
            <span className="px-2 py-0.5 rounded font-bold" style={{ background: "var(--bg-surface-2)", color: "var(--ink-soft)" }}>
              · غير متاح/غائب
            </span>
            <span className="px-2 py-0.5 rounded font-bold" style={{ background: cellBg(1), color: "var(--ink)" }}>
              ● ظهر
            </span>
            <span className="px-2 py-0.5 rounded font-bold" style={{ background: cellBg(2), color: "var(--brand-ink)" }}>
              ★★ محوري
            </span>
            <span className="px-2 py-0.5 rounded font-bold" style={{ background: cellBg(3), color: "#fff" }}>
              نصاً (تكرار حرفي)
            </span>
          </div>
          <div
            className="mono px-3 py-1 rounded-lg border text-xs truncate max-w-full"
            style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--brand)" }}
          >
            {readout}
          </div>
        </div>
      </section>

      {/* 4 Executive Insights from real PDF */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" style={{ color: "var(--brand)" }} />
            <h3 className="text-base sm:text-lg font-extrabold">الملخص التنفيذي: 4 حقائق من بيانات 6 سنين</h3>
          </div>
          <span className="text-xs mono" style={{ color: "var(--ink-soft)" }}>
            ANALYSIS · P.2–3
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXECUTIVE_INSIGHTS.map((ins) => {
            const chip =
              ins.colorKey === "exam"
                ? "chip-exam"
                : ins.colorKey === "lecture"
                ? "chip-lecture"
                : ins.colorKey === "section"
                ? "chip-section"
                : "chip-both";
            return (
              <div key={ins.id} className="arc-card arc-card-hover rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn(chip, "mono text-xs px-2.5 py-0.5 rounded-full font-bold")}>
                    {ins.badge}
                  </span>
                  <span className="mono text-xs" style={{ color: "var(--ink-soft)" }}>
                    ص {ins.page}
                  </span>
                </div>
                <h4 className="text-base font-extrabold">{ins.title}</h4>
                <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {ins.summary}
                </p>
                <ul className="space-y-1.5 text-xs pt-2 border-t" style={{ borderColor: "var(--line)", color: "var(--ink-muted)" }}>
                  {ins.proofs.slice(0, 3).map((p, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span style={{ color: "var(--brand)" }}>▸</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editorial Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("archive")}
          className="text-right arc-card arc-card-hover rounded-2xl p-5 flex flex-col gap-3 group relative overflow-hidden cursor-pointer"
        >
          <div className="h-1 w-full absolute top-0 left-0 right-0" style={{ background: "var(--c-lecture)" }} />
          <span className="chip-lecture text-xs px-2.5 py-0.5 rounded-full font-bold w-fit inline-flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> خزانة الأرشيف ({DRIVE_MATERIALS.length} ملف)
          </span>
          <h4 className="text-base font-extrabold">كل الامتحانات والمحاضرات والسكاشن</h4>
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            مفهرسة بروابط Google Drive الحقيقية، بصمة SHA-256 للملفات المفحوصة، فلاتر فورية، وعرض بطاقات أو جدول.
          </p>
          <span className="text-xs font-bold mt-auto flex items-center gap-1" style={{ color: "var(--c-lecture)" }}>
            افتح الخزانة <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("analytics")}
          className="text-right arc-card arc-card-hover rounded-2xl p-5 flex flex-col gap-3 group relative overflow-hidden cursor-pointer"
        >
          <div className="h-1 w-full absolute top-0 left-0 right-0" style={{ background: "var(--c-both)" }} />
          <span className="chip-both text-xs px-2.5 py-0.5 rounded-full font-bold w-fit inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> استوديو التحليلات
          </span>
          <h4 className="text-base font-extrabold">تشابه TF-IDF وتحوّل 2025/2026</h4>
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            رسوم بيانية تفاعلية، مقارنة بين أي مادتين، وخريطة تغيّر الأكواد والدرجات (60 → 50).
          </p>
          <span className="text-xs font-bold mt-auto flex items-center gap-1" style={{ color: "var(--c-both)" }}>
            ادخل الاستوديو <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenExamNight}
          className="text-right arc-card arc-card-hover rounded-2xl p-5 flex flex-col gap-3 group relative overflow-hidden cursor-pointer"
        >
          <div className="h-1 w-full absolute top-0 left-0 right-0" style={{ background: "var(--c-exam)" }} />
          <span className="chip-exam text-xs px-2.5 py-0.5 rounded-full font-bold w-fit inline-flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> وضع ليلة الامتحان 80/20
          </span>
          <h4 className="text-base font-extrabold">خطة أعلى عائد لكل مادة (10/10)</h4>
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            منقول مباشرة من صفحة 51 بالملف التحليلي مع عدّاد تقدّم محفوظ على جهازك بدون أي تسجيل.
          </p>
          <span className="text-xs font-bold mt-auto flex items-center gap-1" style={{ color: "var(--c-exam)" }}>
            شغّل التركيز <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition" />
          </span>
        </button>
      </div>

      {/* Transparency note */}
      <div
        className="rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--ink-muted)" }}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--c-both)" }} />
          <span>
            المواد المستبعدة من التحليل بناءً على التقرير:{" "}
            <strong style={{ color: "var(--ink)" }}>
              {ARCHIVE_META.excludedSubjects.join("، ")}
            </strong>{" "}
            · مجلد <code className="mono">04-السكاشن</code> على Drive فارغ حالياً وسكاشن الميكانيكا موجودة داخل مجلد{" "}
            <code className="mono">Mechanics</code>.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab("topics")}
            className="inline-flex items-center gap-1 font-bold cursor-pointer"
            style={{ color: "var(--brand)" }}
          >
            <BookOpen className="w-3.5 h-3.5" /> استعرض ملفات المواد
          </button>
          {analysisMaster && (
            <button
              type="button"
              onClick={() => onOpenMaterialEvidence(analysisMaster, 1)}
              className="inline-flex items-center gap-1 font-bold cursor-pointer"
              style={{ color: "var(--c-both)" }}
            >
              <FileText className="w-3.5 h-3.5" /> التقرير الكامل
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
