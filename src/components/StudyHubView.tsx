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
} from "lucide-react";
import { toast } from "sonner";
import { ALL_TOPICS, SUBJECTS } from "@/data/analysis-data";
import type { RecurringTopic, SubjectProfile } from "@/lib/schema";
import { cn, getPriorityMeta } from "@/lib/utils";
import { trackEvent } from "@/lib/telemetry";

type StudyMode = "plan" | "flash" | "top20";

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

  // Flashcards state
  const [flashSubId, setFlashSubId] = useState("all");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Copy state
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
    toast.success("تم تصدير أهم 20 فكرة كملف CSV");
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
          `${i + 1}. [ ] ${t.title} (${t.count}/${t.outOf} · ~${planItems.perTopic} دقيقة · ص ${t.analysisPage})${t.trap ? ` — فخ: ${t.trap}` : ""}`
      ),
      "",
      "=== التوقع المبني على التكرار التاريخي (ليس تسريباً) ===",
      planSubject.predictionNext,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cram-sheet-${planSubject.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`تم تنزيل ورقة ليلة الامتحان لمادة ${planSubject.nameAr}`);
  };

  const copySummary = (s: SubjectProfile) => {
    const text = `ملخص سريع — ${s.nameAr} (${s.code})\nالممتحن: ${s.examiners}\nأهم حاجة تذاكرها (80/20): ${s.examNightFocus}\nالتوقع: ${s.predictionNext}\nمن منصة المَرصَد الأكاديمي — كينج مريوط`;
    navigator.clipboard?.writeText(text);
    setCopiedId(s.id);
    setTimeout(() => setCopiedId(null), 1800);
    toast.success("اتنسخت الرسالة — ابعتها لزمايلك على واتساب!");
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="arc-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">مركز المذاكرة الذكي</h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
            حوّل تحليل الـ 72 امتحان لخطة مراجعة عملية بالوقت، فلاش كاردز، وقائمة أهم 20 فكرة في المعهد.
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl border text-xs font-bold"
          style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
        >
          {[
            { id: "plan" as const, label: "خطة بالوقت", icon: Clock },
            { id: "flash" as const, label: "فلاش كاردز", icon: Layers },
            { id: "top20" as const, label: "أهم 20 فكرة", icon: Trophy },
          ].map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  trackEvent("page_view", "tool", `study:${m.id}`);
                }}
                className="px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition"
                style={{
                  background: active ? "var(--brand)" : "transparent",
                  color: active ? "var(--brand-ink)" : "var(--ink-muted)",
                }}
              >
                <Icon className="w-3.5 h-3.5" /> {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: Smart Time-Budget Plan */}
      {mode === "plan" && (
        <div className="space-y-4">
          <div className="arc-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={planSubId}
                onChange={(e) => setPlanSubId(e.target.value)}
                className="arc-input rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr} ({s.code})
                  </option>
                ))}
              </select>

              <div
                className="flex items-center gap-1 p-1 rounded-xl border text-xs font-bold"
                style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
              >
                {[
                  { id: "1h" as const, label: "ساعة واحدة" },
                  { id: "3h" as const, label: "3 ساعات" },
                  { id: "1d" as const, label: "يوم كامل" },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBudget(b.id)}
                    className="px-3 py-1.5 rounded-lg cursor-pointer transition"
                    style={{
                      background: budget === b.id ? "var(--c-exam)" : "transparent",
                      color: budget === b.id ? "#fff" : "var(--ink-muted)",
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
                className="px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer"
                style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
              >
                {copiedId === planSubject.id ? (
                  <Check className="w-3.5 h-3.5" style={{ color: "var(--c-both)" }} />
                ) : (
                  <Copy className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
                )}
                رسالة لزمايلك
              </button>
              <button
                type="button"
                onClick={downloadCramSheet}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
              >
                <Printer className="w-3.5 h-3.5" /> نزّل ورقة ليلة الامتحان
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 arc-card rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3">
              <svg width="130" height="130" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--bg-surface-3)" strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="var(--c-both)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="314"
                  strokeDashoffset={314 * (1 - planItems.coveragePct / 100)}
                  transform="rotate(-90 60 60)"
                  style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
                <text x="60" y="56" textAnchor="middle" fontSize="24" fontWeight="800" fill="var(--ink)" className="tabular">
                  {planItems.coveragePct}%
                </text>
                <text x="60" y="74" textAnchor="middle" fontSize="11" fill="var(--ink-muted)">
                  تغطية تقديرية
                </text>
              </svg>
              <div className="space-y-1">
                <div className="text-sm font-extrabold">{planSubject.nameAr}</div>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  حوالي <strong className="tabular">{planItems.perTopic} دقيقة</strong> لكل موضوع من أعلى {planItems.items.length} موضوعات تكراراً.
                </p>
              </div>
              <details className="w-full text-right text-[11px] rounded-xl border p-2.5" style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--ink-muted)" }}>
                <summary className="font-bold cursor-pointer" style={{ color: "var(--brand)" }}>
                  يعني إيه تغطية تقديرية؟
                </summary>
                <p className="mt-1.5 leading-relaxed">
                  بتحسب وزن الموضوعات اللي هتذاكرها مقارنة بإجمالي تكرار موضوعات المادة في الـ {planSubject.analyzedExams} امتحانات السابقة — ده مؤشر إحصائي للاستذكار الذكي مش تسريب للامتحان.
                </p>
              </details>
            </div>

            <div className="lg:col-span-8 arc-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">خطواتك بالترتيب</h3>
                <button
                  type="button"
                  onClick={() => onSelectSubject(planSubject.id)}
                  className="text-xs font-bold underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--brand)" }}
                >
                  افتح ملف المادة الكامل ←
                </button>
              </div>
              <div className="space-y-2.5">
                {planItems.items.map((t, idx) => {
                  const pMeta = getPriorityMeta(t.priority);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onOpenTopicEvidence(t, planSubject)}
                      className="w-full text-right rounded-xl p-3.5 border flex items-start gap-3 transition hover:border-amber-400/50 cursor-pointer"
                      style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                    >
                      <span
                        className="w-7 h-7 rounded-lg mono text-xs font-extrabold flex items-center justify-center shrink-0"
                        style={{ background: "var(--c-exam-bg)", color: "var(--c-exam)" }}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-extrabold">{t.title}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="mono chip-brand text-[11px] px-2 py-0.5 rounded font-bold tabular">
                              ~{planItems.perTopic} د
                            </span>
                            <span className={cn(pMeta.chipClass, "text-[11px] px-2 py-0.5 rounded-full font-bold")}>
                              {t.count}/{t.outOf}
                            </span>
                          </div>
                        </div>
                        {t.note && (
                          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                            {t.note}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: Flashcards */}
      {mode === "flash" && activeCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={flashSubId}
              onChange={(e) => {
                setFlashSubId(e.target.value);
                setCardIdx(0);
                setFlipped(false);
              }}
              className="arc-input rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <option value="all">كل المواد ({ALL_TOPICS.length} كارت)</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} ({s.topics.length})
                </option>
              ))}
            </select>
            <div className="mono text-xs chip-brand px-3 py-1 rounded-full font-bold tabular">
              {safeIdx + 1} / {deck.length} · Space للقلب
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.button
              key={`${activeCard.id}-${flipped ? "b" : "f"}`}
              type="button"
              initial={{ opacity: 0, rotateY: flipped ? -8 : 8, scale: 0.98 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              onClick={() => setFlipped((v) => !v)}
              className="w-full min-h-[270px] arc-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between text-right cursor-pointer border-2"
              style={{ borderColor: flipped ? "var(--c-both)" : "var(--line-strong)" }}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="chip-brand px-2.5 py-0.5 rounded-full font-bold">
                  {activeCardSubject?.nameAr} ({activeCardSubject?.code})
                </span>
                <span className="inline-flex items-center gap-1" style={{ color: "var(--ink-soft)" }}>
                  <RotateCw className="w-3.5 h-3.5" /> {flipped ? "الظهر (التفاصيل)" : "الوجه (اختبر نفسك)"}
                </span>
              </div>

              {!flipped ? (
                <div className="py-6 text-center space-y-3">
                  <h3 className="text-xl sm:text-2xl font-extrabold leading-snug">
                    {activeCard.title}
                  </h3>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    هل فاكر الفكرة دي اتكررت كام مرة وإيه أشهر صياغة أو فخ فيها؟ اضغط أو دوس Space تشوف الإجابة.
                  </p>
                </div>
              ) : (
                <div className="py-4 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn(getPriorityMeta(activeCard.priority).chipClass, "text-xs px-2.5 py-0.5 rounded-full font-bold tabular")}>
                      اتكرر {activeCard.count} / {activeCard.outOf} امتحانات
                    </span>
                    <span className="mono text-xs chip-muted px-2 py-0.5 rounded">
                      التقرير ص {activeCard.analysisPage}
                    </span>
                  </div>
                  {activeCard.samplePrompt && (
                    <p dir="auto" className="text-xs p-3 rounded-xl border" style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}>
                      {activeCard.samplePrompt}
                    </p>
                  )}
                  <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                    {activeCard.note ?? "فكرة متكررة في بنوك أسئلة المادة — راجعها من ملف الامتحانات الأصلي."}
                  </p>
                  {activeCard.trap && (
                    <div className="text-xs chip-exam p-2.5 rounded-xl flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>فخ: {activeCard.trap}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeCard.years.map((y) => (
                      <span key={y} className="mono text-[11px] chip-muted px-2 py-0.5 rounded">
                        {y}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[11px] flex items-center justify-between" style={{ color: "var(--ink-soft)" }}>
                <span>مبني على الأرشيف الفعلي (بدون نموذج إجابة رسمي — راجع الورقة الأصلية)</span>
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
              className="px-4 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
            >
              <ChevronRight className="w-4 h-4" /> السابق
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeCardSubject) onOpenTopicEvidence(activeCard, activeCardSubject);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold chip-brand cursor-pointer"
            >
              افتح الدليل الموثّق
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % deck.length);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
            >
              التالي <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: Top 20 Ranked Topics */}
      {mode === "top20" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              أعلى 20 فكرة تكراراً على مستوى المعهد بالكامل مرتّبة بنسبة الظهور من 100%.
            </p>
            <button
              type="button"
              onClick={exportTop20Csv}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
            >
              <Download className="w-3.5 h-3.5" /> تصدير أهم 20 CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {top20.map((t, idx) => {
              const s = SUBJECTS.find((x) => x.id === t.subjectId);
              const pct = Math.round((t.count / t.outOf) * 100);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => s && onOpenTopicEvidence(t, s)}
                  className="text-right arc-card arc-card-hover rounded-2xl overflow-hidden flex items-stretch cursor-pointer"
                >
                  <div
                    className="w-12 shrink-0 flex items-center justify-center mono text-lg font-extrabold tabular"
                    style={{
                      background: idx < 5 ? "var(--c-exam)" : idx < 12 ? "var(--brand)" : "var(--bg-surface-3)",
                      color: idx < 5 ? "#fff" : idx < 12 ? "var(--brand-ink)" : "var(--ink)",
                    }}
                  >
                    {idx + 1}
                  </div>
                  <div className="p-3.5 flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold truncate" style={{ color: "var(--brand)" }}>
                        {s?.nameAr} ({s?.code})
                      </span>
                      <span className="mono font-extrabold tabular chip-both px-2 py-0.5 rounded shrink-0">
                        {t.count}/{t.outOf} ({pct}%)
                      </span>
                    </div>
                    <div className="text-sm font-extrabold truncate">{t.title}</div>
                    <div className="text-[11px] truncate" style={{ color: "var(--ink-soft)" }}>
                      {t.note ?? `موثق في التقرير التحليلي ص ${t.analysisPage}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
