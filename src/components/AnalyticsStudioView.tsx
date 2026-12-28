"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowLeftRight, AlertCircle, TrendingDown } from "lucide-react";
import { ARCHIVE_META, SUBJECTS, TFIDF_STATS } from "@/data/analysis-data";
import { trackEvent } from "@/lib/telemetry";

export function AnalyticsStudioView({
  onSelectSubject,
}: {
  onSelectSubject: (id: string) => void;
}) {
  const [cmpA, setCmpA] = useState("phy1");
  const [cmpB, setCmpB] = useState("hist");

  const SHORT_NAMES: Record<string, string> = {
    phy1: "فيزياء 1",
    phy2: "فيزياء 2",
    math1: "رياضيات 1",
    math2: "رياضيات 2",
    mech1: "ميكانيكا 1",
    mech2: "ميكانيكا 2",
    draw1: "رسم 1",
    draw2: "رسم 2",
    eng: "إنجليزي",
    hist: "تاريخ",
  };

  const examsChartData = useMemo(
    () =>
      SUBJECTS.map((s) => ({
        name: SHORT_NAMES[s.id] ?? s.nameAr,
        exams: s.analyzedExams,
        topics: s.topics.length,
        guaranteed: s.topics.filter((t) => t.priority === "guaranteed").length,
        id: s.id,
      })),
    []
  );

  const codeChanges = useMemo(
    () => SUBJECTS.filter((s) => s.oldCode || s.latestMarks !== s.previousMarks),
    []
  );

  const subA = SUBJECTS.find((s) => s.id === cmpA) ?? SUBJECTS[0];
  const subB = SUBJECTS.find((s) => s.id === cmpB) ?? SUBJECTS[9];

  const handleCompare = (which: "a" | "b", val: string) => {
    if (which === "a") setCmpA(val);
    else setCmpB(val);
    trackEvent("compare_years", "subject", `${which === "a" ? val : cmpA}:${which === "b" ? val : cmpB}`);
  };

  return (
    <div className="space-y-5">
      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* TF-IDF Similarity */}
        <div className="lg:col-span-6 arc-card rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold">أزواج التشابه النصي (TF-IDF ≥ 0.45)</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                يقيس الصياغة الإنجليزية المتطابقة بين السنين — التكرار الفعلي في الرسم والرياضيات والتاريخ أعلى بالمشاهدة البصرية
              </p>
            </div>
            <span className="chip-brand mono text-xs px-2 py-0.5 rounded shrink-0">
              P.52
            </span>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={TFIDF_STATS}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,179,214,0.14)" horizontal={false} />
                <XAxis type="number" stroke="var(--ink-soft)" fontSize={12} />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="var(--ink-muted)"
                  fontSize={12}
                  width={90}
                />
                <Tooltip
                  cursor={{ fill: "rgba(229,174,72,0.08)" }}
                  contentStyle={{
                    background: "var(--bg-surface-2)",
                    border: "1px solid var(--line-strong)",
                    borderRadius: "12px",
                    color: "var(--ink)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="pairs" name="أزواج متشابهة" radius={[0, 6, 6, 0]}>
                  {TFIDF_STATS.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details
            className="text-[11px] rounded-xl border p-2.5"
            style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--ink-muted)" }}
          >
            <summary className="font-bold cursor-pointer" style={{ color: "var(--brand)" }}>
              يعني إيه تشابه TF-IDF؟
            </summary>
            <p className="mt-1.5 leading-relaxed">
              خوارزمية مقارنة نصية تقيس تطابق صياغة الأسئلة بين امتحانين مختلفين (0.45 أو أعلى = نفس الفكرة أو نفس السؤال). الأرقام دي بتقيس النص الإنجليزي فقط، فعشان كده الرسم والتاريخ والرياضيات اتراجعوا بالمشاهدة البصرية المباشرة.
            </p>
          </details>
        </div>

        {/* Analyzed Exams + Guaranteed Topics */}
        <div className="lg:col-span-6 arc-card rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold">الامتحانات المحلّلة والأفكار المضمونة</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                مقارنة عدد الامتحانات المحلّلة مع عدد الموضوعات شبه المؤكدة لكل مادة
              </p>
            </div>
            <span className="chip-both mono text-xs px-2 py-0.5 rounded shrink-0">
              {ARCHIVE_META.totalAnalyzedExams} EXAM
            </span>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={examsChartData}
                margin={{ top: 5, right: 10, left: -10, bottom: 32 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,179,214,0.14)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--ink-soft)"
                  fontSize={11}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis stroke="var(--ink-soft)" fontSize={12} />
                <Tooltip
                  cursor={{ fill: "rgba(56,189,248,0.08)" }}
                  contentStyle={{
                    background: "var(--bg-surface-2)",
                    border: "1px solid var(--line-strong)",
                    borderRadius: "12px",
                    color: "var(--ink)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="exams" name="امتحانات محلّلة" fill="var(--c-lecture)" radius={[5, 5, 0, 0]} />
                <Bar dataKey="guaranteed" name="أفكار شبه مؤكدة" fill="var(--c-exam)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 2025/2026 Structural Shift Cards */}
      <div className="arc-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5" style={{ color: "var(--c-exam)" }} />
            <div>
              <h3 className="text-base font-extrabold">تحوّل 2025/2026: الدرجة (60 ← 50) وتغيير الأكواد</h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                ملخص التغييرات الهيكلية التي بدأت في الترم الأول 2025/2026
              </p>
            </div>
          </div>
          <span className="chip-exam mono text-xs px-2.5 py-0.5 rounded-full font-bold">
            NEW ERA · 2026
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {codeChanges.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSubject(s.id)}
              className="text-right rounded-xl p-4 border transition hover:border-amber-400/50 space-y-2 cursor-pointer"
              style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm">{s.nameAr}</span>
                <span className="chip-exam mono text-xs px-2 py-0.5 rounded font-bold tabular">
                  {s.previousMarks} → {s.latestMarks}
                </span>
              </div>
              {s.oldCode && (
                <div className="mono text-xs" style={{ color: "var(--brand)" }}>
                  {s.oldCode} → {s.code}
                </div>
              )}
              <p className="text-xs line-clamp-2" style={{ color: "var(--ink-muted)" }}>
                {s.shiftSummary}
              </p>
            </button>
          ))}
        </div>

        <div
          className="rounded-xl p-3.5 text-xs flex items-start gap-2 border"
          style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--ink-muted)" }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--c-section)" }} />
          <span>
            <strong>توزيع الـ 148 نسخة امتحان الخام في الملفات الممسوحة:</strong>{" "}
            {ARCHIVE_META.uniqueTerm1Exams} امتحان ترم أول فريد + {ARCHIVE_META.duplicateCopiesRemoved} نسخة ترم أول مكررة تم استبعادها + {ARCHIVE_META.term2CopiesInFiles} نسخة ترم ثانٍ + {ARCHIVE_META.summerCopiesInFiles} نسخة صيفي (شُمل منها {ARCHIVE_META.summerExamsIncluded} امتحانات صيفي لمواد الترم الأول = {ARCHIVE_META.totalAnalyzedExams} امتحاناً محللاً).
          </span>
        </div>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="arc-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4" style={{ color: "var(--brand)" }} />
            <div>
              <h3 className="text-base font-extrabold">مقارنة مادتين وجهاً لوجه</h3>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                قارن أسلوب الممتحن والتكرار وعدد الامتحانات وخطة المذاكرة
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={cmpA}
              onChange={(e) => handleCompare("a", e.target.value)}
              className="arc-input rounded-xl px-3 py-1.5 font-bold cursor-pointer"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr}
                </option>
              ))}
            </select>
            <span className="mono font-bold" style={{ color: "var(--brand)" }}>
              VS
            </span>
            <select
              value={cmpB}
              onChange={(e) => handleCompare("b", e.target.value)}
              className="arc-input rounded-xl px-3 py-1.5 font-bold cursor-pointer"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[subA, subB].map((s) => (
            <div
              key={s.id}
              className="rounded-xl p-4 border space-y-3"
              style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold">{s.nameAr}</h4>
                  <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                    {s.examiners}
                  </p>
                </div>
                <span className="mono chip-brand px-2.5 py-0.5 rounded-full text-xs font-bold">
                  {s.code}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg p-2 border" style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}>
                  <div className="text-lg font-extrabold tabular" style={{ color: "var(--c-lecture)" }}>
                    {s.analyzedExams}
                  </div>
                  <div style={{ color: "var(--ink-soft)" }}>امتحانات</div>
                </div>
                <div className="rounded-lg p-2 border" style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}>
                  <div className="text-lg font-extrabold tabular" style={{ color: "var(--brand)" }}>
                    {s.latestMarks}
                  </div>
                  <div style={{ color: "var(--ink-soft)" }}>الدرجة</div>
                </div>
                <div className="rounded-lg p-2 border" style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}>
                  <div className="text-lg font-extrabold tabular" style={{ color: "var(--c-both)" }}>
                    {s.tfidfPairs}
                  </div>
                  <div style={{ color: "var(--ink-soft)" }}>تشابه TF-IDF</div>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <div className="font-bold" style={{ color: "var(--c-exam)" }}>
                  خطة أعلى عائد:
                </div>
                <p style={{ color: "var(--ink-muted)" }}>{s.examNightFocus}</p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSubject(s.id)}
                className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                style={{ color: "var(--brand)" }}
              >
                افتح الملف الكامل للمادة ←
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
