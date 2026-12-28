"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Check,
  CopyCheck,
  ExternalLink,
  Eye,
  FileText,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  DRIVE_MATERIALS,
  SUBJECTS,
  getMaterialsForSubject,
} from "@/data/analysis-data";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { cn, formatBytes, getMaterialTypeMeta, getPriorityMeta } from "@/lib/utils";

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

  const copySummary = () => {
    const text = `ملخص سريع — ${subject.nameAr} (${subject.code})\nالممتحن: ${subject.examiners}\nأهم نقاط المذاكرة (80/20): ${subject.examNightFocus}\nالتوقع: ${subject.predictionNext}\nمن منصة المَرصَد الأكاديمي — كينج مريوط`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    toast.success("اتنسخت الرسالة — ابعتها لزمايلك على واتساب!");
  };

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  const relatedMaterials = useMemo(
    () => getMaterialsForSubject(subject.id),
    [subject.id]
  );

  return (
    <div className="space-y-5">
      {/* Subject Selector Strip */}
      <div className="arc-card rounded-2xl p-3 flex items-center lg:flex-wrap gap-2 overflow-x-auto lg:overflow-visible no-scrollbar">
        {SUBJECTS.map((s) => {
          const active = s.id === subject.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSubject(s.id)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition shrink-0 cursor-pointer flex items-center gap-1.5",
                active ? "chip-brand" : "chip-muted hover:opacity-90"
              )}
              style={
                active
                  ? {
                      background: "var(--brand)",
                      color: "var(--brand-ink)",
                      borderColor: "var(--brand)",
                    }
                  : undefined
              }
            >
              <span>{s.nameAr}</span>
              <span className="mono text-[11px] opacity-80">{s.code}</span>
            </button>
          );
        })}
      </div>

      {/* Subject Dossier Hero */}
      <div className="arc-card rounded-2xl p-5 sm:p-6 space-y-4 relative overflow-hidden">
        <div
          className="h-1 w-full absolute top-0 left-0 right-0"
          style={{ background: `var(--c-${subject.colorKey})` }}
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="mono chip-brand px-2.5 py-0.5 rounded-full font-bold">
                {subject.code}
              </span>
              {subject.oldCode && (
                <span className="mono chip-section px-2.5 py-0.5 rounded-full font-bold">
                  سابقاً: {subject.oldCode}
                </span>
              )}
              <span className="chip-both px-2.5 py-0.5 rounded-full font-bold">
                {subject.analyzedExams} امتحانات محلّلة
              </span>
              <span className="chip-muted mono px-2.5 py-0.5 rounded-full">
                ص {subject.analysisPageStart}–{subject.analysisPageEnd} من التقرير
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold">
              {subject.nameAr}{" "}
              <span className="text-sm font-semibold mono" style={{ color: "var(--ink-soft)" }}>
                · {subject.nameEn}
              </span>
            </h2>

            <p className="text-xs sm:text-sm flex items-center gap-2" style={{ color: "var(--ink-muted)" }}>
              <UserCheck className="w-4 h-4 shrink-0" style={{ color: "var(--brand)" }} />
              <span>الممتحنون: {subject.examiners}</span>
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <div
              className="rounded-xl px-4 py-2.5 border text-center"
              style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
            >
              <div className="text-xs" style={{ color: "var(--ink-soft)" }}>
                الدرجة الكلية
              </div>
              <div className="text-2xl font-extrabold tabular" style={{ color: "var(--brand)" }}>
                {subject.latestMarks}
                {subject.previousMarks !== subject.latestMarks && (
                  <span className="text-xs line-through mr-1.5" style={{ color: "var(--ink-soft)" }}>
                    {subject.previousMarks}
                  </span>
                )}
              </div>
            </div>
            {analysisMaster && (
              <button
                type="button"
                onClick={() => onOpenMaterial(analysisMaster, subject.analysisPageStart)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold chip-brand inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> افتح ص {subject.analysisPageStart} من التقرير
              </button>
            )}
            <button
              type="button"
              onClick={copySummary}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)", color: "var(--ink)" }}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" style={{ color: "var(--c-both)" }} />
              ) : (
                <Copy className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
              )}
              رسالة لزمايلك
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="rounded-xl p-3.5 border space-y-1" style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}>
            <div className="text-xs font-bold" style={{ color: "var(--c-exam)" }}>
              أولوية ليلة الامتحان (80/20)
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {subject.examNightFocus}
            </p>
          </div>
          <div className="rounded-xl p-3.5 border space-y-1" style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}>
            <div className="text-xs font-bold" style={{ color: "var(--c-lecture)" }}>
              التغيّر عبر السنين
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {subject.shiftSummary}
            </p>
          </div>
          <div className="rounded-xl p-3.5 border space-y-1" style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}>
            <div className="text-xs font-bold inline-flex items-center gap-1" style={{ color: "var(--c-both)" }}>
              <Sparkles className="w-3.5 h-3.5" /> التوقع للامتحان القادم
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {subject.predictionNext}
            </p>
          </div>
        </div>

        {subject.supplement2019 && (
          <div className="rounded-xl px-4 py-2.5 text-xs chip-section flex items-start gap-2">
            <BookOpen className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>ملحق 2019:</strong> {subject.supplement2019}
            </span>
          </div>
        )}
      </div>

      {/* Topics + Verbatim Repeats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 arc-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold">الموضوعات المرتبة بالتكرار</h3>
            <span className="mono text-xs chip-muted px-2 py-0.5 rounded">
              {subject.topics.length} موضوع
            </span>
          </div>

          <div className="space-y-2.5">
            {subject.topics.map((t) => {
              const pMeta = getPriorityMeta(t.priority);
              const pct = Math.round((t.count / t.outOf) * 100);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTopicEvidence(t, subject)}
                  className="w-full text-right rounded-xl p-3.5 border transition hover:border-amber-400/50 space-y-2 cursor-pointer"
                  style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold">{t.title}</span>
                    <div className="flex items-center gap-1.5">
                      {t.syllabusStatus === "new_2026" && (
                        <span className="chip-lecture text-[11px] px-2 py-0.5 rounded-full font-bold">
                          جديد 2026
                        </span>
                      )}
                      {t.syllabusStatus === "returned_2019" && (
                        <span className="chip-section text-[11px] px-2 py-0.5 rounded-full font-bold">
                          عاد من 2019
                        </span>
                      )}
                      {t.syllabusStatus === "deprecated" && (
                        <span className="chip-muted text-[11px] px-2 py-0.5 rounded-full font-bold">
                          اختفى/ملغى
                        </span>
                      )}
                      <span className={cn(pMeta.chipClass, "text-[11px] px-2 py-0.5 rounded-full font-bold")}>
                        {pMeta.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className="flex-1 h-2 rounded-full overflow-hidden"
                      style={{ background: "var(--bg-surface-3)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background:
                            t.priority === "guaranteed"
                              ? "var(--c-exam)"
                              : t.priority === "high"
                              ? "var(--c-section)"
                              : "var(--c-lecture)",
                        }}
                      />
                    </div>
                    <span className="mono text-xs font-extrabold tabular shrink-0" style={{ color: "var(--brand)" }}>
                      {t.count}/{t.outOf} ({pct}%)
                    </span>
                  </div>

                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {t.note}
                  </p>
                  {t.trap && (
                    <div className="text-[11px] flex items-center gap-1.5" style={{ color: "var(--c-exam)" }}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>فخ متكرر: {t.trap}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Verbatim Repeats & Rare Items */}
        <div className="lg:col-span-5 space-y-4">
          <div className="arc-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CopyCheck className="w-4 h-4" style={{ color: "var(--c-exam)" }} />
              <h3 className="text-base font-extrabold">التكرارات الحرفية والقوالب</h3>
            </div>
            <div className="space-y-3">
              {subject.verbatimRepeats.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl p-3.5 border space-y-2"
                  style={{ background: "var(--bg-deep)", borderColor: "var(--line-strong)" }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold">{r.title}</span>
                    <span className="chip-exam px-2 py-0.5 rounded-full font-bold shrink-0">
                      {r.repeatCount}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed" dir="auto" style={{ color: "var(--ink-muted)" }}>
                    {r.excerpt}
                  </p>
                  <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--ink-soft)" }}>
                    <span>{r.years}</span>
                    <span className="mono">ص {r.analysisPage}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="arc-card rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-extrabold" style={{ color: "var(--ink-muted)" }}>
              حاجات نادرة (ظهرت مرة واحدة — أولوية أخيرة)
            </h3>
            <ul className="space-y-2 text-xs" style={{ color: "var(--ink-muted)" }}>
              {subject.rareItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span style={{ color: "var(--ink-soft)" }}>○</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Exam format table */}
      <div className="arc-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b flex items-center justify-between" style={{ borderColor: "var(--line)" }}>
          <h3 className="text-base font-extrabold">شكل الامتحان سنة بسنة</h3>
          <span className="mono text-xs chip-muted px-2 py-0.5 rounded">
            {subject.examFormats.length} امتحانات
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right min-w-[640px]">
            <thead style={{ background: "var(--bg-deep)", color: "var(--ink-muted)" }}>
              <tr>
                <th className="p-3 font-bold">السنة</th>
                <th className="p-3 font-bold">الممتحن</th>
                <th className="p-3 font-bold">المدة</th>
                <th className="p-3 font-bold text-center">الدرجة</th>
                <th className="p-3 font-bold">الهيكل والتوزيع</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--line)" }}>
              {subject.examFormats.map((f) => (
                <tr key={f.year}>
                  <td className="p-3 mono font-bold whitespace-nowrap">{f.year}</td>
                  <td className="p-3 whitespace-nowrap">{f.examiner}</td>
                  <td className="p-3 whitespace-nowrap" style={{ color: "var(--ink-muted)" }}>
                    {f.duration}
                  </td>
                  <td className="p-3 text-center mono font-extrabold tabular" style={{ color: "var(--brand)" }}>
                    {f.totalMarks}
                  </td>
                  <td className="p-3" style={{ color: "var(--ink-muted)" }}>
                    {f.structure}
                    {f.note && (
                      <span className="block text-[11px] mt-0.5" style={{ color: "var(--c-section)" }}>
                        ⚠ {f.note}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Linked Real Drive Files */}
      <div className="arc-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold">
            الملفات الحقيقية المرتبطة ({subject.driveFolder})
          </h3>
          <span className="mono text-xs chip-both px-2 py-0.5 rounded font-bold">
            {relatedMaterials.length} ملف
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {relatedMaterials.map((m) => {
            const meta = getMaterialTypeMeta(m.type);
            return (
              <div
                key={m.id}
                className="rounded-xl p-3 border flex items-center justify-between gap-2"
                style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={cn(meta.chipClass, "text-[10px] px-1.5 py-0.5 rounded font-bold")}>
                      {meta.label}
                    </span>
                    <span className="mono text-[10px]" style={{ color: "var(--ink-soft)" }}>
                      {formatBytes(m.sizeBytes)}
                    </span>
                  </div>
                  <div className="text-xs font-bold truncate">{m.title}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenMaterial(m, 1)}
                    className="p-1.5 rounded-lg chip-brand cursor-pointer"
                    title="معاينة داخلية"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={m.driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg chip-muted"
                    title="فتح على Google Drive"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
