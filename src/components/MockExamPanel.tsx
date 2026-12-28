"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Shuffle,
  Play,
  Pause,
  RotateCcw,
  Download,
  CheckSquare,
  Square,
  Image as ImageIcon,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { ALL_TOPICS, SUBJECTS } from "@/data/analysis-data";
import { SUBJECT_ANALYSIS_SCAN } from "@/lib/scans";
import type { RecurringTopic, SubjectProfile } from "@/lib/schema";
import { DataPanel, InlineNotice, PriorityBadge } from "./ui/Primitives";

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MockExamPanel({
  onOpenTopicEvidence,
}: {
  onOpenTopicEvidence: (topic: RecurringTopic, subject: SubjectProfile) => void;
}) {
  const [subjectId, setSubjectId] = useState("all");
  const [count, setCount] = useState(6);
  const [durationMin, setDurationMin] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const [showScans, setShowScans] = useState(false);
  const [answered, setAnswered] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(durationMin * 60);
  }, [durationMin]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          toast.info("انتهى وقت الامتحان التجريبي!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft]);

  const paper = useMemo(() => {
    const pool =
      subjectId === "all"
        ? ALL_TOPICS.filter((t) => t.priority !== "dropped")
        : ALL_TOPICS.filter(
            (t) => t.subjectId === subjectId && t.priority !== "dropped"
          );
    // Deterministic seeded shuffle so rerendering won't jump questions
    const scored = pool.map((t, idx) => {
      const h = Math.sin((idx + 1) * 9301 + seed * 49297) * 233280;
      const frac = h - Math.floor(h);
      const priorityBoost = t.priority === "guaranteed" ? 0.35 : 0;
      return { t, score: frac + priorityBoost };
    });
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(count, pool.length))
      .map((x) => x.t);
  }, [subjectId, count, seed]);

  const doneCount = paper.filter((q) => answered[q.id]).length;

  const downloadPaper = () => {
    const title =
      subjectId === "all"
        ? "امتحان تجريبي شامل (أعلى التكرارات)"
        : `امتحان تجريبي — ${SUBJECTS.find((s) => s.id === subjectId)?.nameAr ?? ""}`;
    const lines = [
      title,
      `المعهد العالي للهندسة والتكنولوجيا — كينج مريوط`,
      `المدة المقترحة: ${durationMin > 0 ? `${durationMin} دقيقة` : "مفتوحة"}`,
      `عدد الأسئلة/الأفكار: ${paper.length}`,
      "",
      ...paper.map((q, i) => {
        const s = SUBJECTS.find((x) => x.id === q.subjectId);
        return `س${i + 1}) [${s?.nameAr} - ${s?.code}] ${q.title}\n    ${q.samplePrompt ?? q.note ?? ""}\n    (تكرر ${q.count}/${q.outOf} · التقرير ص ${q.analysisPage})\n`;
      }),
      "ملاحظة: ورقة تدريب مبنية على التكرارات التاريخية ولا تتضمن نموذج إجابة رسمي.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mock-exam-${subjectId}-${seed}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل ورقة الامتحان التجريبي");
  };

  return (
    <div className="space-y-5">
      {/* Controls Toolbar */}
      <DataPanel className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="المادة"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setAnswered({});
            }}
            className="ds-input px-3 py-2 text-[13px] font-medium cursor-pointer"
          >
            <option value="all">امتحان شامل (كل المواد)</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameAr} ({s.code})
              </option>
            ))}
          </select>

          <select
            aria-label="عدد الأسئلة"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="ds-input px-3 py-2 text-[13px] cursor-pointer"
          >
            {[4, 6, 8, 10, 12].map((n) => (
              <option key={n} value={n}>
                {n} أفكار/أسئلة
              </option>
            ))}
          </select>

          <select
            aria-label="المدة"
            value={durationMin}
            onChange={(e) => setDurationMin(Number(e.target.value))}
            className="ds-input px-3 py-2 text-[13px] cursor-pointer"
          >
            <option value={0}>بدون مؤقت</option>
            <option value={30}>30 دقيقة</option>
            <option value={60}>60 دقيقة</option>
            <option value={90}>90 دقيقة</option>
            <option value={120}>120 دقيقة</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSeed((s) => s + 1);
              setAnswered({});
            }}
            className="ds-btn-secondary px-3 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" strokeWidth={1.65} /> ورقة مختلفة
          </button>

          <button
            type="button"
            onClick={() => setShowScans((v) => !v)}
            className="ds-btn-secondary px-3 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              borderColor: showScans ? "var(--gold)" : undefined,
              color: showScans ? "var(--gold-deep)" : undefined,
            }}
          >
            <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.65} />{" "}
            {showScans ? "إخفاء صور التحليل" : "إظهار صور التحليل"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {durationMin > 0 && (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border"
              style={{
                background: "var(--bg-subtle)",
                borderColor: secondsLeft < 300 && secondsLeft > 0 ? "var(--danger)" : "var(--border-strong)",
              }}
            >
              <Timer className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
              <span className="mono text-[14px] font-semibold tabular">
                {formatTimer(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setRunning((v) => !v)}
                className="p-1 cursor-pointer"
                aria-label={running ? "إيقاف المؤقت" : "بدء المؤقت"}
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationMin * 60);
                }}
                className="p-1 cursor-pointer"
                aria-label="إعادة ضبط المؤقت"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={downloadPaper}
            className="ds-btn-primary px-3.5 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.65} /> تنزيل الورقة
          </button>
        </div>
      </DataPanel>

      {/* Printable Mock Exam Sheet */}
      <div className="ds-paper rounded-[4px] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 pb-4" style={{ borderColor: "var(--text-primary)" }}>
          <div>
            <div className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
              MOCK PAPER · HIET KING MARRIOTT · SEED #{seed}
            </div>
            <h3 className="font-display text-[26px] font-bold mt-1">
              {subjectId === "all"
                ? "ورقة تدريب مجمّعة من أعلى التكرارات"
                : `ورقة تدريب — ${SUBJECTS.find((s) => s.id === subjectId)?.nameAr}`}
            </h3>
          </div>
          <span className="mono text-[13px] font-semibold tabular">
            تم حل {doneCount} / {paper.length}
          </span>
        </div>

        <ol className="divide-y" style={{ borderColor: "var(--border)" }}>
          {paper.map((q, idx) => {
            const subj = SUBJECTS.find((x) => x.id === q.subjectId);
            const isDone = !!answered[q.id];
            const scanSrc = subj ? SUBJECT_ANALYSIS_SCAN[subj.id] : undefined;
            return (
              <li key={q.id} className="py-5 space-y-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => setAnswered((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                    className="mt-1 shrink-0 cursor-pointer"
                    aria-label={`تمت الإجابة على السؤال ${idx + 1}`}
                  >
                    {isDone ? (
                      <CheckSquare className="w-4 h-4" style={{ color: "var(--success)" }} />
                    ) : (
                      <Square className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
                    )}
                  </button>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[15.5px] font-semibold">
                        <span className="mono me-2" style={{ color: "var(--gold-deep)" }}>
                          Q{idx + 1}.
                        </span>
                        <span className={isDone ? "line-through opacity-60" : ""}>
                          {q.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityBadge priority={q.priority} />
                        <span className="mono text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                          {subj?.code} · {q.count}/{q.outOf}
                        </span>
                      </div>
                    </div>

                    {q.samplePrompt && (
                      <p
                        dir="auto"
                        className="text-[13.5px] leading-relaxed p-3 rounded-[4px] border"
                        style={{ background: "var(--bg-canvas)", borderColor: "var(--border)" }}
                      >
                        {q.samplePrompt}
                      </p>
                    )}

                    {q.note && (
                      <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                        {q.note}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[12px]">
                      <button
                        type="button"
                        onClick={() => subj && onOpenTopicEvidence(q, subj)}
                        className="underline underline-offset-4 cursor-pointer font-medium"
                        style={{ color: "var(--gold-deep)" }}
                      >
                        افتح الدليل المرجعي (ص {q.analysisPage})
                      </button>
                    </div>

                    {showScans && scanSrc && (
                      <div className="pt-2">
                        <img
                          src={scanSrc}
                          alt={`مرجع ${subj?.nameAr}`}
                          className="archival-plate p-1 max-w-[340px] w-full h-auto bg-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <InlineNotice tone="neutral">
        ورقة تدريب إحصائية مولّدة من الأرشيف التاريخي لمساعدتك في التمرين تحت ضغط الوقت؛ لا تمثّل توقعاً مؤكداً ولا تتضمن نموذج إجابة رسمي — راجع أوراق الامتحانات الأصلية للتحقق من الحلول.
      </InlineNotice>
    </div>
  );
}
