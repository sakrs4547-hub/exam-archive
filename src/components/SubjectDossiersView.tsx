"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Check,
  ExternalLink,
  Eye,
  FileText,
  UserCheck,
  Sparkles,
  History,
  MinusCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  DRIVE_MATERIALS,
  SUBJECTS,
  getMaterialsForSubject,
} from "@/data/analysis-data";
import { SUBJECT_ANALYSIS_SCAN } from "@/lib/scans";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { formatBytes, getMaterialTypeMeta } from "@/lib/utils";
import {
  DataPanel,
  DocThumbnail,
  EpistemicTag,
  InlineNotice,
  PriorityBadge,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

interface SubjectDossiersViewProps {
  selectedSubjectId: string;
  onSelectSubject: (id: string) => void;
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
  onOpenMaterial: (material: DriveMaterial, page?: number) => void;
}

export function SubjectDossiersView({
  selectedSubjectId,
  onSelectSubject,
  onOpenTopicEvidence,
  onOpenMaterial,
}: SubjectDossiersViewProps) {
  const [copied, setCopied] = useState(false);

  const subject = useMemo(
    () => SUBJECTS.find((s) => s.id === selectedSubjectId) ?? SUBJECTS[0],
    [selectedSubjectId]
  );

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  const relatedMaterials = useMemo(
    () => getMaterialsForSubject(subject.id),
    [subject.id]
  );

  const copySummary = () => {
    const text = `ملخص سريع — ${subject.nameAr} (${subject.code})\nالممتحنون: ${subject.examiners}\nأولوية المذاكرة (80/20): ${subject.examNightFocus}\nاستنتاج تحليلي (غير مؤكد): ${subject.predictionNext}\nمن منصة المَرصَد الأكاديمي — كينج مريوط`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    toast.success("تم نسخ الملخص لمشاركته مع الزملاء");
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="COURSE MONOGRAPHS"
        title="ملفات المواد الدراسية"
        description="ملف تحليلي متكامل لكل مادة يشمل هيئة الامتحان، توزيع الدرجات عبر السنوات، الموضوعات المتكررة، والوثائق الأصلية."
      />

      {/* Subject Index Strip — wraps cleanly on desktop, scrolls on mobile */}
      <div
        className="flex items-center lg:flex-wrap gap-1.5 overflow-x-auto lg:overflow-visible no-scrollbar pb-2 border-b"
        style={{ borderColor: "var(--border)" }}
        role="tablist"
        aria-label="اختيار المادة الدراسية"
      >
        {SUBJECTS.map((s) => {
          const active = s.id === subject.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectSubject(s.id)}
              className="px-3 py-1.5 rounded-[6px] border text-[13px] whitespace-nowrap transition-colors shrink-0 cursor-pointer inline-flex items-center gap-1.5"
              style={{
                background: active ? "var(--action)" : "var(--bg-surface)",
                borderColor: active ? "var(--action)" : "var(--border)",
                color: active ? "var(--text-on-action)" : "var(--text-secondary)",
                fontWeight: active ? 600 : 400,
              }}
            >
              <span>{s.nameAr}</span>
              <span className="mono text-[11px] opacity-75">{s.code}</span>
            </button>
          );
        })}
      </div>

      {/* Monograph Header */}
      <DataPanel className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono text-[12px] font-semibold px-2 py-0.5 rounded-[4px] border" style={{ background: "var(--bg-subtle)", borderColor: "var(--border-strong)", color: "var(--text-primary)" }}>
                {subject.code}
              </span>
              {subject.oldCode && (
                <StatusBadge tone="gold" icon={<History className="w-3 h-3" />}>
                  سابقاً: <span className="mono">{subject.oldCode}</span>
                </StatusBadge>
              )}
              <StatusBadge tone="steel">
                {subject.analyzedExams} امتحانات محلّلة
              </StatusBadge>
              <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                ANALYSIS P.{subject.analysisPageStart}–{subject.analysisPageEnd}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight leading-snug">
                {subject.nameAr}
              </h2>
              <p className="ltr-inline text-[14px]" style={{ color: "var(--text-muted)" }}>
                {subject.nameEn}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--text-secondary)" }}>
              <UserCheck className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} strokeWidth={1.65} />
              <span>الممتحنون: {subject.examiners}</span>
            </div>
          </div>

          <div className="flex items-start gap-4">
            {SUBJECT_ANALYSIS_SCAN[subject.id] && analysisMaster && (
              <button
                type="button"
                onClick={() => onOpenMaterial(analysisMaster, subject.analysisPageStart)}
                className="hidden sm:block archival-plate p-1 rounded-[2px] w-[96px] shrink-0 cursor-pointer group"
                title={`افتح صفحة ${subject.analysisPageStart} من التقرير`}
              >
                <div className="aspect-[3/4.2] overflow-hidden bg-white">
                  <img
                    src={SUBJECT_ANALYSIS_SCAN[subject.id]}
                    alt={`صفحة تحليل ${subject.nameAr}`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="mono text-[9.5px] text-center pt-1 text-[#101D2B] opacity-75">
                  P.{subject.analysisPageStart}
                </div>
              </button>
            )}

            <div className="flex flex-col sm:items-end gap-2.5">
              <div
                className="px-4 py-2.5 rounded-[6px] border text-center min-w-[116px]"
                style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}
              >
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  الدرجة الكلية
                </div>
                <div className="font-display text-[28px] font-bold tabular leading-tight" style={{ color: "var(--text-primary)" }}>
                  {subject.latestMarks}
                  {subject.previousMarks !== subject.latestMarks && (
                    <span className="mono text-[12px] line-through ms-1.5 font-normal" style={{ color: "var(--text-muted)" }}>
                      {subject.previousMarks}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {analysisMaster && (
                  <button
                    type="button"
                    onClick={() => onOpenMaterial(analysisMaster, subject.analysisPageStart)}
                    className="ds-btn-primary px-3 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" strokeWidth={1.7} /> ص {subject.analysisPageStart} من التقرير
                  </button>
                )}
                <button
                  type="button"
                  onClick={copySummary}
                  className="ds-btn-secondary px-3 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5" style={{ color: "var(--success)" }} strokeWidth={1.8} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.65} />
                  )}
                  نسخ الملخص
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Column Editorial Briefs */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5 border-t text-[13px] leading-relaxed"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                أولوية المراجعة (80/20)
              </span>
              <EpistemicTag kind="calculated" />
            </div>
            <p style={{ color: "var(--text-secondary)" }}>{subject.examNightFocus}</p>
          </div>

          <div className="space-y-2 md:border-s md:ps-6" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                مسار التغيّر عبر السنوات
              </span>
              <EpistemicTag kind="historical" />
            </div>
            <p style={{ color: "var(--text-secondary)" }}>{subject.shiftSummary}</p>
          </div>

          <div className="space-y-2 md:border-s md:ps-6" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                مؤشر الامتحان القادم
              </span>
              <EpistemicTag kind="inferred" />
            </div>
            <p style={{ color: "var(--text-secondary)" }}>{subject.predictionNext}</p>
          </div>
        </div>

        {subject.supplement2019 && (
          <InlineNotice tone="gold" icon={<BookOpen className="w-4 h-4" strokeWidth={1.65} />}>
            <strong>ملحق 2019:</strong> {subject.supplement2019}
          </InlineNotice>
        )}
      </DataPanel>

      {/* Recurring Topics Ledger + Verbatim Repeats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-[18px] font-semibold">الموضوعات مرتّبة بالتكرار</h3>
            <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {subject.topics.length} موضوع
            </span>
          </div>

          <DataPanel className="divide-y" >
            {subject.topics.map((t) => {
              const pct = Math.round((t.count / t.outOf) * 100);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTopicEvidence(t, subject)}
                  className="w-full text-start p-4 space-y-2 transition-colors hover:bg-[var(--bg-subtle)]/55 cursor-pointer block"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[14.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                      {t.title}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.syllabusStatus === "new_2026" && (
                        <StatusBadge tone="steel" icon={<Sparkles className="w-3 h-3" />}>
                          جديد 2026
                        </StatusBadge>
                      )}
                      {t.syllabusStatus === "returned_2019" && (
                        <StatusBadge tone="gold" icon={<History className="w-3 h-3" />}>
                          عاد من 2019
                        </StatusBadge>
                      )}
                      {t.syllabusStatus === "deprecated" && (
                        <StatusBadge tone="neutral" icon={<MinusCircle className="w-3 h-3" />}>
                          اختفى / ملغى
                        </StatusBadge>
                      )}
                      <PriorityBadge priority={t.priority} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-subtle)" }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background:
                            t.priority === "guaranteed"
                              ? "var(--danger)"
                              : t.priority === "high"
                              ? "var(--gold)"
                              : "var(--steel)",
                        }}
                      />
                    </div>
                    <span className="mono text-[12px] font-medium tabular shrink-0" style={{ color: "var(--text-secondary)" }}>
                      {t.count}/{t.outOf} ({pct}%)
                    </span>
                  </div>

                  {t.note && (
                    <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                      {t.note}
                    </p>
                  )}

                  {t.trap && (
                    <div className="text-[12px] flex items-center gap-1.5" style={{ color: "var(--danger)" }}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
                      <span>ملاحظة خطأ شائع: {t.trap}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </DataPanel>
        </div>

        {/* Side Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="text-[18px] font-semibold">التكرارات الحرفية والقوالب</h3>
              <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                {subject.verbatimRepeats.length}
              </span>
            </div>

            <div className="space-y-3">
              {subject.verbatimRepeats.map((r) => (
                <DataPanel key={r.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[14px] font-semibold">{r.title}</span>
                    <StatusBadge tone="danger">{r.repeatCount}</StatusBadge>
                  </div>
                  <p
                    className="text-[13px] leading-relaxed p-3 rounded-[4px] border"
                    dir="auto"
                    style={{
                      background: "var(--bg-canvas)",
                      borderColor: "var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {r.excerpt}
                  </p>
                  <div className="flex items-center justify-between text-[12px]" style={{ color: "var(--text-muted)" }}>
                    <span className="mono">{r.years}</span>
                    <span className="mono">ص {r.analysisPage}</span>
                  </div>
                </DataPanel>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="pb-2 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="text-[16px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                موضوعات نادرة (ظهرت مرة واحدة)
              </h3>
            </div>
            <ul className="space-y-2 text-[13px]" style={{ color: "var(--text-muted)" }}>
              {subject.rareItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 pb-2 border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <span className="mono text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Exam Structure History Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-[18px] font-semibold">بنية الامتحان وتوزيع الدرجات عبر السنوات</h3>
          <EpistemicTag kind="historical" />
        </div>
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ds-table min-w-[660px]">
              <thead>
                <tr>
                  <th>السنة الدراسية</th>
                  <th>الممتحن</th>
                  <th>المدة</th>
                  <th className="text-center">الدرجة</th>
                  <th>توزيع الأسئلة</th>
                </tr>
              </thead>
              <tbody>
                {subject.examFormats.map((f) => (
                  <tr key={f.year}>
                    <td className="mono font-medium whitespace-nowrap">{f.year}</td>
                    <td className="whitespace-nowrap">{f.examiner}</td>
                    <td className="whitespace-nowrap" style={{ color: "var(--text-muted)" }}>
                      {f.duration}
                    </td>
                    <td className="text-center mono font-semibold tabular">{f.totalMarks}</td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {f.structure}
                      {f.note && (
                        <div className="text-[12px] mt-0.5 inline-flex items-center gap-1" style={{ color: "var(--gold-deep)" }}>
                          <AlertTriangle className="w-3 h-3 shrink-0" /> {f.note}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      </div>

      {/* Related Drive Documents */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-[18px] font-semibold">الوثائق المرتبطة ({subject.driveFolder})</h3>
          <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
            {relatedMaterials.length} ملف
          </span>
        </div>

        <DataPanel className="divide-y">
          {relatedMaterials.map((m) => {
            const meta = getMaterialTypeMeta(m.type);
            return (
              <div
                key={m.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/45 transition-colors"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <DocThumbnail type={m.type} code={m.catalogCode} year={m.year} compact />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium truncate">{m.title}</div>
                    <div className="flex items-center gap-2 text-[11.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      <span>{meta.label}</span>
                      <span>·</span>
                      <span className="mono">{formatBytes(m.sizeBytes)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenMaterial(m, 1)}
                    className="ds-btn-secondary px-2.5 py-1 text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.65} /> عرض
                  </button>
                  <a
                    href={m.driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ds-btn-ghost p-1.5"
                    aria-label={`فتح ${m.title} على Google Drive`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.65} />
                  </a>
                </div>
              </div>
            );
          })}
        </DataPanel>
      </div>
    </div>
  );
}
