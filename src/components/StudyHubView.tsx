"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  Layers,
  Trophy,
  Download,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  AlertTriangle,
  Printer,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { ALL_TOPICS, SUBJECTS } from "@/data/analysis-data";
import type { RecurringTopic, SubjectProfile } from "@/lib/schema";
import { trackEvent } from "@/lib/telemetry";
import { MockExamPanel } from "./MockExamPanel";
import {
  DataPanel,
  EpistemicTag,
  PriorityBadge,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

type StudyMode = "plan" | "mock" | "flash" | "top20";

interface StudyHubViewProps {
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
  onSelectSubject: (id: string) => void;
  initialMode?: StudyMode;
}

export function StudyHubView({
  onOpenTopicEvidence,
  onSelectSubject,
  initialMode = "plan",
}: StudyHubViewProps) {
  const [mode, setMode] = useState<StudyMode>(initialMode);
  const [planSubId, setPlanSubId] = useState("phy1");
  const [budget, setBudget] = useState<"1h" | "3h" | "1d">("3h");
  const [flashSubId, setFlashSubId] = useState("all");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const planSubject = useMemo(
    () => SUBJECTS.find((s) => s.id === planSubId) ?? SUBJECTS[0],
    [planSubId]
  );

  const planItems = useMemo(() => {
    const sorted = [...planSubject.topics].sort(
      (a, b) => b.count / b.outOf - a.count / a.outOf
    );
    const keepCount =
      budget === "1h"
        ? Math.min(3, sorted.length)
        : budget === "3h"
        ? Math.min(5, sorted.length)
        : sorted.length;
    const totalWeight = sorted.reduce((acc, t) => acc + t.count / t.outOf, 0) || 1;
    const keptWeight = sorted
      .slice(0, keepCount)
      .reduce((acc, t) => acc + t.count / t.outOf, 0);
    const minutesTotal = budget === "1h" ? 60 : budget === "3h" ? 180 : 480;
    const perTopic = Math.max(10, Math.round(minutesTotal / Math.max(1, keepCount)));

    return {
      items: sorted.slice(0, keepCount),
      coveragePct: Math.min(98, Math.round((keptWeight / totalWeight) * 100)),
      perTopic,
    };
  }, [planSubject, budget]);

  const deck = useMemo(() => {
    const base =
      flashSubId === "all"
        ? ALL_TOPICS
        : ALL_TOPICS.filter((t) => t.subjectId === flashSubId);
    return [...base].sort((a, b) => b.count / b.outOf - a.count / a.outOf);
  }, [flashSubId]);

  const safeIdx = deck.length ? cardIdx % deck.length : 0;
  const activeCard = deck[safeIdx];
  const activeCardSubject = activeCard
    ? SUBJECTS.find((s) => s.id === activeCard.subjectId)
    : undefined;

  useEffect(() => {
    if (mode !== "flash" || !deck.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === "ArrowLeft") {
        setFlipped(false);
        setCardIdx((i) => (i + 1) % deck.length);
      } else if (e.key === "ArrowRight") {
        setFlipped(false);
        setCardIdx((i) => (i - 1 + deck.length) % deck.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, deck.length]);

  const top20 = useMemo(() => {
    return [...ALL_TOPICS]
      .sort((a, b) => {
        const rDiff = b.count / b.outOf - a.count / a.outOf;
        if (Math.abs(rDiff) > 0.001) return rDiff;
        return b.count - a.count;
      })
      .slice(0, 20);
  }, []);

  const exportTop20Csv = () => {
    const header = "rank,subject,code,topic,count,out_of,pct,priority,analysis_page\n";
    const rows = top20
      .map((t, i) => {
        const s = SUBJECTS.find((x) => x.id === t.subjectId);
        const pct = Math.round((t.count / t.outOf) * 100);
        return `${i + 1},"${s?.nameAr ?? ""}","${s?.code ?? ""}","${t.title.replace(/"/g, '""')}",${t.count},${t.outOf},${pct}%,"${t.priority}",${t.analysisPage}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hiet-top-20-topics.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير قائمة أهم 20 فكرة بصيغة CSV");
  };

  const downloadCramSheet = () => {
    const lines = [
      `ورقة ليلة الامتحان — ${planSubject.nameAr} (${planSubject.code})`,
      `المعهد العالي للهندسة والتكنولوجيا — كينج مريوط`,
      `الممتحنون: ${planSubject.examiners}`,
      `المدة المقترحة: ${budget === "1h" ? "ساعة واحدة" : budget === "3h" ? "3 ساعات" : "يوم كامل"} — تغطية تقديرية ${planItems.coveragePct}%`,
      "",
      "=== أولويات المذاكرة (80/20) ===",
      planSubject.examNightFocus,
      "",
      "=== قائمة المراجعة المرتبة بالتكرار ===",
      ...planItems.items.map(
        (t, i) =>
          `${i + 1}. [ ] ${t.title} (${t.count}/${t.outOf} · ~${planItems.perTopic} دقيقة · ص ${t.analysisPage})${t.trap ? ` — ملاحظة: ${t.trap}` : ""}`
      ),
      "",
      "=== مؤشر تحليلي مبني على التكرار التاريخي (غير مؤكد) ===",
      planSubject.predictionNext,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cram-sheet-${planSubject.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`تم تنزيل ورقة المراجعة لمادة ${planSubject.nameAr}`);
  };

  const copySummary = (s: SubjectProfile) => {
    const text = `ملخص سريع — ${s.nameAr} (${s.code})\nالممتحنون: ${s.examiners}\nأولوية المذاكرة: ${s.examNightFocus}\nمؤشر تحليلي (غير مؤكد): ${s.predictionNext}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(s.id);
    setTimeout(() => setCopiedId(null), 1800);
    toast.success("تم نسخ الملخص");
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="STUDY WORKSPACE"
        title="مركز المذاكرة الذكي"
        description="أدوات عملية مبنية على التكرار الموثّق: خطة مراجعة موزونة بالوقت، بطاقات استرجاع، وقائمة أعلى 20 فكرة على مستوى المعهد."
      />

      {/* Underline Mode Tabs */}
      <div
        className="flex items-center gap-2 border-b overflow-x-auto no-scrollbar"
        style={{ borderColor: "var(--border)" }}
        role="tablist"
      >
        {[
          { id: "plan" as const, label: "خطة بالوقت", icon: Clock },
          { id: "mock" as const, label: "امتحان تجريبي بمؤقت", icon: Timer },
          { id: "flash" as const, label: "بطاقات المراجعة", icon: Layers },
          { id: "top20" as const, label: "أهم 20 فكرة", icon: Trophy },
        ].map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(m.id);
                trackEvent("page_view", "tool", `study:${m.id}`);
              }}
              className="px-4 py-2.5 text-[13.5px] whitespace-nowrap border-b-2 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              style={{
                borderBottomColor: active ? "var(--gold)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
                fontWeight: active ? 600 : 400,
              }}
            >
              <Icon className="w-4 h-4" strokeWidth={1.65} /> {m.label}
            </button>
          );
        })}
      </div>

      {mode === "mock" && (
        <MockExamPanel onOpenTopicEvidence={onOpenTopicEvidence} />
      )}

      {/* MODE 1: Time-Budget Plan */}
      {mode === "plan" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="اختيار المادة للخطة"
                value={planSubId}
                onChange={(e) => setPlanSubId(e.target.value)}
                className="ds-input px-3 py-2 text-[13px] font-medium cursor-pointer"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr} ({s.code})
                  </option>
                ))}
              </select>

              <div
                className="flex rounded-[6px] border overflow-hidden text-[12.5px]"
                style={{ borderColor: "var(--border-strong)" }}
                role="group"
                aria-label="المدة المتاحة"
              >
                {[
                  { id: "1h" as const, label: "ساعة واحدة" },
                  { id: "3h" as const, label: "3 ساعات" },
                  { id: "1d" as const, label: "يوم كامل" },
                ].map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBudget(b.id)}
                    className="px-3 py-2 font-medium cursor-pointer"
                    style={{
                      borderInlineStart: idx > 0 ? "1px solid var(--border-strong)" : "none",
                      background: budget === b.id ? "var(--action)" : "var(--bg-surface)",
                      color: budget === b.id ? "var(--text-on-action)" : "var(--text-secondary)",
                    }}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copySummary(planSubject)}
                className="ds-btn-secondary px-3 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === planSubject.id ? (
                  <Check className="w-3.5 h-3.5" style={{ color: "var(--success)" }} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.65} />
                )}
                نسخ الملخص
              </button>
              <button
                type="button"
                onClick={downloadCramSheet}
                className="ds-btn-primary px-3.5 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" strokeWidth={1.65} /> تنزيل ورقة المراجعة
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <DataPanel className="lg:col-span-4 p-6 flex flex-col items-center justify-center text-center space-y-3">
              <svg width="124" height="124" viewBox="0 0 120 120" aria-label={`نسبة التغطية التقديرية ${planItems.coveragePct}%`}>
                <circle cx="60" cy="60" r="48" fill="none" stroke="var(--bg-subtle)" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="var(--success)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="302"
                  strokeDashoffset={302 * (1 - planItems.coveragePct / 100)}
                  transform="rotate(-90 60 60)"
                  style={{ transition: "stroke-dashoffset 220ms ease" }}
                />
                <text x="60" y="57" textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--text-primary)" className="mono">
                  {planItems.coveragePct}%
                </text>
                <text x="60" y="75" textAnchor="middle" fontSize="11" fill="var(--text-muted)">
                  تغطية إحصائية
                </text>
              </svg>
              <div className="space-y-1">
                <div className="text-[16px] font-semibold">{planSubject.nameAr}</div>
                <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                  متوسط <strong className="mono">{planItems.perTopic}</strong> دقيقة لكل موضوع من أعلى {planItems.items.length} موضوعات.
                </p>
              </div>
              <EpistemicTag kind="calculated" />
              <details
                className="w-full text-start text-[12px] rounded-[6px] border p-2.5 mt-1"
                style={{ background: "var(--bg-canvas)", borderColor: "var(--border)", color: "var(--text-muted)" }}
              >
                <summary className="font-medium cursor-pointer" style={{ color: "var(--text-primary)" }}>
                  كيف تُحسب هذه النسبة؟
                </summary>
                <p className="mt-1.5 leading-relaxed">
                  وزن الموضوعات المختارة مقسوماً على إجمالي وزن التكرار التاريخي في الـ {planSubject.analyzedExams} امتحانات المحلّلة للمادة. ليست ضماناً لمحتوى الامتحان القادم.
                </p>
              </details>
            </DataPanel>

            <DataPanel className="lg:col-span-8 divide-y overflow-hidden">
              <div className="px-5 py-3 flex items-center justify-between" style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}>
                <span className="text-[13px] font-semibold">ترتيب المراجعة المقترح</span>
                <button
                  type="button"
                  onClick={() => onSelectSubject(planSubject.id)}
                  className="text-[12px] font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--gold-deep)" }}
                >
                  فتح ملف المادة
                </button>
              </div>
              {planItems.items.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTopicEvidence(t, planSubject)}
                  className="w-full text-start px-5 py-4 flex items-start gap-4 transition-colors hover:bg-[var(--bg-subtle)]/45 cursor-pointer"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span
                    className="mono text-[12px] font-semibold w-6 h-6 rounded-[4px] border flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: "var(--bg-subtle)", borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[14.5px] font-semibold">{t.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                          ~{planItems.perTopic} د
                        </span>
                        <StatusBadge tone="steel">
                          <span className="mono">{t.count}/{t.outOf}</span>
                        </StatusBadge>
                      </div>
                    </div>
                    {t.note && (
                      <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                        {t.note}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </DataPanel>
          </div>
        </div>
      )}

      {/* MODE 2: Flashcards */}
      {mode === "flash" && activeCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              aria-label="تصفية بطاقات المراجعة"
              value={flashSubId}
              onChange={(e) => {
                setFlashSubId(e.target.value);
                setCardIdx(0);
                setFlipped(false);
              }}
              className="ds-input px-3 py-2 text-[13px] font-medium cursor-pointer"
            >
              <option value="all">جميع المواد ({ALL_TOPICS.length} بطاقة)</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} ({s.topics.length})
                </option>
              ))}
            </select>
            <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {safeIdx + 1} / {deck.length} · Space للقلب · الأسهم للتنقل
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.button
              key={`${activeCard.id}-${flipped ? "b" : "f"}`}
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              onClick={() => setFlipped((v) => !v)}
              className="w-full min-h-[260px] ds-paper rounded-[8px] p-6 sm:p-8 flex flex-col justify-between text-start cursor-pointer"
              style={{
                borderColor: flipped ? "var(--gold)" : "var(--border-strong)",
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
                  {activeCardSubject?.nameAr}{" "}
                  <span className="mono" style={{ color: "var(--text-muted)" }}>
                    {activeCardSubject?.code}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <RotateCw className="w-3.5 h-3.5" strokeWidth={1.65} />{" "}
                  {flipped ? "الإحصائيات والتفاصيل" : "اضغط لإظهار التفاصيل"}
                </span>
              </div>

              {!flipped ? (
                <div className="py-8 text-center space-y-2.5">
                  <h3 className="text-[20px] sm:text-[22px] font-semibold leading-snug">
                    {activeCard.title}
                  </h3>
                  <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                    تذكّر عدد مرات تكرار هذا الموضوع وصياغته المعتادة قبل عرض البطاقة.
                  </p>
                </div>
              ) : (
                <div className="py-4 space-y-3 text-[13px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={activeCard.priority} />
                    <span className="mono text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      ظهر {activeCard.count} من {activeCard.outOf} امتحانات · ص {activeCard.analysisPage}
                    </span>
                  </div>
                  {activeCard.samplePrompt && (
                    <p
                      dir="auto"
                      className="text-[13px] p-3 rounded-[4px] border"
                      style={{ background: "var(--bg-canvas)", borderColor: "var(--border)" }}
                    >
                      {activeCard.samplePrompt}
                    </p>
                  )}
                  <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {activeCard.note ?? "فكرة متكررة في أرشيف المادة — يُرجى مراجعة ورقة الامتحان الأصلية."}
                  </p>
                  {activeCard.trap && (
                    <div className="text-[12px] flex items-center gap-1.5" style={{ color: "var(--danger)" }}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> ملاحظة: {activeCard.trap}
                    </div>
                  )}
                </div>
              )}

              <div className="text-[11.5px] pt-2 border-t flex items-center justify-between" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <span>لا تتضمن نموذج إجابة رسمي — مرجعها التقرير التحليلي والوثيقة الأصلية</span>
                <span className="mono">← / →</span>
              </div>
            </motion.button>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + deck.length) % deck.length);
              }}
              className="ds-btn-secondary px-4 py-2 text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" /> السابق
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeCardSubject) onOpenTopicEvidence(activeCard, activeCardSubject);
              }}
              className="ds-btn-ghost px-3 py-2 text-[13px] font-medium cursor-pointer"
              style={{ color: "var(--gold-deep)" }}
            >
              عرض المرجع الكامل
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % deck.length);
              }}
              className="ds-btn-secondary px-4 py-2 text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              التالي <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: Top 20 Editorial Table */}
      {mode === "top20" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <EpistemicTag kind="calculated" />
            <button
              type="button"
              onClick={exportTop20Csv}
              className="ds-btn-secondary px-3.5 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.65} /> تصدير CSV
            </button>
          </div>

          <DataPanel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="ds-table min-w-[660px]">
                <thead>
                  <tr>
                    <th className="w-12 text-center">#</th>
                    <th>الفكرة / الموضوع</th>
                    <th>المادة</th>
                    <th className="text-center">التكرار</th>
                    <th className="text-center">النسبة</th>
                    <th>الأولوية</th>
                    <th className="text-center">المرجع</th>
                  </tr>
                </thead>
                <tbody>
                  {top20.map((t, idx) => {
                    const s = SUBJECTS.find((x) => x.id === t.subjectId);
                    const pct = Math.round((t.count / t.outOf) * 100);
                    return (
                      <tr
                        key={t.id}
                        className="cursor-pointer"
                        onClick={() => s && onOpenTopicEvidence(t, s)}
                      >
                        <td className="mono text-center font-semibold" style={{ color: idx < 5 ? "var(--gold-deep)" : "var(--text-muted)" }}>
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td>
                          <div className="font-semibold">{t.title}</div>
                          {t.note && (
                            <div className="text-[12px] truncate max-w-md" style={{ color: "var(--text-muted)" }}>
                              {t.note}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap">
                          <span>{s?.nameAr}</span>{" "}
                          <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                            {s?.code}
                          </span>
                        </td>
                        <td className="text-center mono tabular">
                          {t.count}/{t.outOf}
                        </td>
                        <td className="text-center mono font-semibold tabular">{pct}%</td>
                        <td>
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="text-center mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                          ص {t.analysisPage}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </DataPanel>
        </div>
      )}
    </div>
  );
}
