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
import { ArrowLeftRight, Info } from "lucide-react";
import { ARCHIVE_META, SUBJECTS, TFIDF_STATS } from "@/data/analysis-data";
import { trackEvent } from "@/lib/telemetry";
import {
  DataPanel,
  EpistemicTag,
  InlineNotice,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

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

const RESTRAINED_COLORS = [
  "var(--steel)",
  "var(--gold)",
  "var(--success)",
  "var(--danger)",
];

export function AnalyticsStudioView({
  onSelectSubject,
}: {
  onSelectSubject: (id: string) => void;
}) {
  const [cmpA, setCmpA] = useState("phy1");
  const [cmpB, setCmpB] = useState("hist");

  const examsChartData = useMemo(
    () =>
      SUBJECTS.map((s) => ({
        name: SHORT_NAMES[s.id] ?? s.nameAr,
        exams: s.analyzedExams,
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
    <div className="space-y-8">
      <SectionHeader
        eyebrow="ANALYTICAL WORKSPACE"
        title="استوديو التحليلات والإحصائيات"
        description="قراءات كمية وتاريخية مبنية على المصادر الأصلية. يتم التمييز صراحةً بين البيانات التاريخية، الإحصاءات المحسوبة، والاستنتاجات التحليلية."
        actions={
          <div className="flex flex-wrap gap-1.5">
            <EpistemicTag kind="historical" />
            <EpistemicTag kind="calculated" />
            <EpistemicTag kind="inferred" />
          </div>
        }
      />

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <DataPanel className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
            <div className="space-y-0.5">
              <h3 className="text-[16px] font-semibold">أزواج التشابه النصي (TF-IDF ≥ 0.45)</h3>
              <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                يقيس تطابق الصياغة الإنجليزية بين الامتحانات — المصدر: ص 52 من التقرير
              </p>
            </div>
            <EpistemicTag kind="calculated" />
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={TFIDF_STATS}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="2 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={12} width={88} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "var(--bg-subtle)" }}
                  contentStyle={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "6px",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="pairs" name="أزواج متشابهة" radius={[0, 3, 3, 0]} barSize={16}>
                  {TFIDF_STATS.map((_, idx) => (
                    <Cell key={idx} fill={RESTRAINED_COLORS[idx % RESTRAINED_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details
            className="text-[12px] rounded-[6px] border px-3 py-2"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border)", color: "var(--text-muted)" }}
          >
            <summary className="font-medium cursor-pointer" style={{ color: "var(--text-primary)" }}>
              توضيح المنهجية: ما هو معامل TF-IDF؟
            </summary>
            <p className="mt-1.5 leading-relaxed">
              خوارزمية مقارنة نصية تقيس تطابق الألفاظ في أسئلة الامتحانات الإنجليزية؛ قيمة 0.45 فأعلى تشير عادةً إلى نفس السؤال أو نفس القالب. مواد الرسم والرياضيات والتاريخ جرى التحقق منها بصرياً مباشرة.
            </p>
          </details>
        </DataPanel>

        <DataPanel className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
            <div className="space-y-0.5">
              <h3 className="text-[16px] font-semibold">حجم العيّنة مقابل الأفكار شبه المؤكدة</h3>
              <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                إجمالي {ARCHIVE_META.totalAnalyzedExams} امتحاناً محلّلاً موزّعاً على المواد العشرة
              </p>
            </div>
            <EpistemicTag kind="historical" />
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={examsChartData}
                margin={{ top: 4, right: 8, left: -14, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="2 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                  tickLine={false}
                />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "var(--bg-subtle)" }}
                  contentStyle={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "6px",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="exams" name="امتحانات محلّلة" fill="var(--steel)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="guaranteed" name="أفكار شبه مؤكدة" fill="var(--gold)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-4 text-[12px]" style={{ color: "var(--text-muted)" }}>
            <span className="inline-flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ background: "var(--steel)" }} /> امتحانات محلّلة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ background: "var(--gold)" }} /> أفكار شبه مؤكدة
            </span>
          </div>
        </DataPanel>
      </div>

      {/* 2025/2026 Structural Shift Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-[18px] font-semibold">التحوّل الهيكلي في عام 2025/2026</h3>
          <EpistemicTag kind="historical" />
        </div>

        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ds-table min-w-[640px]">
              <thead>
                <tr>
                  <th>المادة</th>
                  <th>تغيير الكود</th>
                  <th className="text-center">الدرجة الكلية</th>
                  <th>ملخص التغيّر</th>
                  <th className="text-end">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {codeChanges.map((s) => (
                  <tr key={s.id}>
                    <td className="font-semibold whitespace-nowrap">{s.nameAr}</td>
                    <td>
                      {s.oldCode ? (
                        <span className="mono text-[12px]">
                          <span className="line-through" style={{ color: "var(--text-muted)" }}>{s.oldCode}</span>
                          {" → "}
                          <strong style={{ color: "var(--text-primary)" }}>{s.code}</strong>
                        </span>
                      ) : (
                        <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                          ثابت ({s.code})
                        </span>
                      )}
                    </td>
                    <td className="text-center">
                      <StatusBadge tone="danger">
                        <span className="mono">{s.previousMarks} → {s.latestMarks}</span>
                      </StatusBadge>
                    </td>
                    <td className="max-w-md text-[13px]" style={{ color: "var(--text-secondary)" }}>
                      {s.shiftSummary}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(s.id)}
                        className="ds-btn-secondary px-2.5 py-1 text-[12px] font-medium cursor-pointer"
                      >
                        فتح الملف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>

        <InlineNotice tone="neutral" icon={<Info className="w-4 h-4" strokeWidth={1.65} />}>
          <strong>جرد النسخ الخام ({ARCHIVE_META.totalCopiesScanned} نسخة ممسوحة):</strong>{" "}
          {ARCHIVE_META.uniqueTerm1Exams} امتحان ترم أول فريد + {ARCHIVE_META.duplicateCopiesRemoved} نسخة ترم أول مكررة مستبعدة + {ARCHIVE_META.term2CopiesInFiles} ترم ثانٍ + {ARCHIVE_META.summerCopiesInFiles} صيفي (شُمل منها {ARCHIVE_META.summerExamsIncluded} لمواد الترم الأول = {ARCHIVE_META.totalAnalyzedExams} امتحاناً محلّلاً).
        </InlineNotice>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.7} />
            <h3 className="text-[18px] font-semibold">مقارنة مادتين جنباً إلى جنب</h3>
          </div>
          <div className="flex items-center gap-2 text-[13px]">
            <select
              aria-label="المادة الأولى للمقارنة"
              value={cmpA}
              onChange={(e) => handleCompare("a", e.target.value)}
              className="ds-input px-3 py-1.5 font-medium cursor-pointer"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr}
                </option>
              ))}
            </select>
            <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              VS
            </span>
            <select
              aria-label="المادة الثانية للمقارنة"
              value={cmpB}
              onChange={(e) => handleCompare("b", e.target.value)}
              className="ds-input px-3 py-1.5 font-medium cursor-pointer"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataPanel className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse" style={{ borderColor: "var(--border)" }}>
            {[subA, subB].map((s) => (
              <div key={s.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-[17px] font-semibold">{s.nameAr}</h4>
                    <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                      {s.examiners}
                    </p>
                  </div>
                  <span className="mono text-[12px] px-2 py-0.5 rounded-[4px] border" style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}>
                    {s.code}
                  </span>
                </div>

                <dl className="grid grid-cols-3 gap-3 py-3 border-y text-center" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <dt className="text-[11px]" style={{ color: "var(--text-muted)" }}>الامتحانات</dt>
                    <dd className="mono text-[20px] font-semibold tabular">{s.analyzedExams}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px]" style={{ color: "var(--text-muted)" }}>الدرجة</dt>
                    <dd className="mono text-[20px] font-semibold tabular">{s.latestMarks}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px]" style={{ color: "var(--text-muted)" }}>TF-IDF</dt>
                    <dd className="mono text-[20px] font-semibold tabular">{s.tfidfPairs}</dd>
                  </div>
                </dl>

                <div className="space-y-1 text-[13px]">
                  <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    الأولوية القصوى:
                  </div>
                  <p style={{ color: "var(--text-secondary)" }}>{s.examNightFocus}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  className="text-[13px] font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--gold-deep)" }}
                >
                  فتح الملف الكامل للمادة
                </button>
              </div>
            ))}
          </div>
        </DataPanel>
      </div>
    </div>
  );
}
