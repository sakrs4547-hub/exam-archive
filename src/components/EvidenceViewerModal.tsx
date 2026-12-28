"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ExternalLink,
  Flag,
  FileText,
  Globe,
  Upload,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { cn, formatBytes, getMaterialTypeMeta, getPriorityMeta, shortSha } from "@/lib/utils";
import { getVisitorId, trackEvent } from "@/lib/telemetry";

export interface EvidenceTarget {
  kind: "material" | "topic";
  material?: DriveMaterial;
  topic?: RecurringTopic;
  subject?: SubjectProfile;
  page?: number;
}

interface EvidenceViewerModalProps {
  target: EvidenceTarget | null;
  onClose: () => void;
  onJumpToMaterial: (material: DriveMaterial, page?: number) => void;
  analysisMaster?: DriveMaterial;
}

const REPORT_LOCAL_KEY = "archive_issue_reports_v1";

export function EvidenceViewerModal({
  target,
  onClose,
  onJumpToMaterial,
  analysisMaster,
}: EvidenceViewerModalProps) {
  const [viewerMode, setViewerMode] = useState<"sheet" | "drive" | "local">("sheet");
  const [mobPane, setMobPane] = useState<"details" | "pdf">("details");
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState<
    "broken_link" | "wrong_data" | "missing_file" | "typo" | "other"
  >("wrong_data");
  const [reportNote, setReportNote] = useState("");
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    if (!target) return;
    setReportOpen(false);
    setReportNote("");
    setReportSent(false);
    setMobPane("details");
    setViewerMode(target.kind === "material" ? "drive" : "sheet");
  }, [target]);

  useEffect(() => {
    return () => {
      if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    };
  }, [localPdfUrl]);

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    const url = URL.createObjectURL(file);
    setLocalPdfUrl(url);
    setLocalPdfName(file.name);
    setViewerMode("local");
    trackEvent("file_open", "tool", `local_pdf:${file.name}`);
  };

  const handleSubmitReport = async () => {
    if (!target || reportNote.trim().length < 3) {
      toast.error("اكتب ملاحظتك أولاً (3 حروف على الأقل)");
      return;
    }

    const payload = {
      material_id: target.material?.id ?? analysisMaster?.id,
      subject_id: target.subject?.id ?? target.material?.subjectId,
      page_number: target.page ?? target.topic?.analysisPage ?? 1,
      category: reportCategory,
      note: reportNote.trim(),
      visitor_id: getVisitorId(),
    };

    try {
      await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // keep local copy even offline
    }

    try {
      const raw = localStorage.getItem(REPORT_LOCAL_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const rec = {
        id: `rep_${Date.now()}`,
        ...payload,
        title:
          target.kind === "material"
            ? target.material?.title
            : `${target.subject?.nameAr} — ${target.topic?.title}`,
        status: "new",
        created_at: new Date().toISOString(),
      };
      localStorage.setItem(REPORT_LOCAL_KEY, JSON.stringify([rec, ...list]));
      window.dispatchEvent(new CustomEvent("archive-reports-updated"));
    } catch {
      // ignore
    }

    trackEvent("issue_report", target.kind, target.material?.id ?? target.topic?.id ?? "unknown", {
      category: reportCategory,
      page: payload.page_number,
    });
    setReportSent(true);
    setReportNote("");
    toast.success("وصل بلاغك لغرفة عمليات الأدمن بدون تسجيل حساب!");
  };

  const activeMaterial = target?.material ?? analysisMaster;
  const activePage = target?.page ?? target?.topic?.analysisPage ?? 1;
  const title =
    target?.kind === "material"
      ? target.material?.title ?? ""
      : target?.topic?.title ?? "";

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: "rgba(2,6,14,0.74)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="rounded-t-2xl sm:rounded-2xl w-full max-w-6xl h-[92vh] sm:h-[88vh] overflow-hidden flex flex-col border"
            style={{
              background: "var(--bg-base)",
              borderColor: "var(--line-strong)",
              boxShadow: "0 30px 80px -20px rgba(0,0,0,0.8)",
            }}
          >
            {/* Header */}
            <div
              className="px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {target.kind === "material" && target.material ? (
                    <span
                      className={cn(
                        getMaterialTypeMeta(target.material.type).chipClass,
                        "text-xs px-2.5 py-0.5 rounded-full font-bold"
                      )}
                    >
                      {getMaterialTypeMeta(target.material.type).label}
                    </span>
                  ) : target.topic ? (
                    <span
                      className={cn(
                        getPriorityMeta(target.topic.priority).chipClass,
                        "text-xs px-2.5 py-0.5 rounded-full font-bold"
                      )}
                    >
                      {getPriorityMeta(target.topic.priority).label}
                    </span>
                  ) : null}
                  <h3 className="text-sm sm:text-base font-extrabold truncate">{title}</h3>
                </div>
                <p className="mono text-xs mt-0.5 truncate" style={{ color: "var(--ink-muted)" }}>
                  {target.kind === "material" && target.material
                    ? `${target.material.catalogCode} · ${target.material.folder} · ${formatBytes(target.material.sizeBytes)}${target.material.pageCount ? ` · ${target.material.pageCount}p` : ""}`
                    : `${target.subject?.code ?? ""} · ${target.subject?.nameAr ?? ""} · ANALYSIS P.${activePage}`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl border flex items-center justify-center transition hover:scale-105 shrink-0 cursor-pointer"
                style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Toggle */}
            <div
              className="flex md:hidden border-b text-xs font-bold shrink-0"
              style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
            >
              <button
                type="button"
                onClick={() => setMobPane("details")}
                className="flex-1 py-2.5 cursor-pointer"
                style={{
                  borderBottom: mobPane === "details" ? "2px solid var(--brand)" : "none",
                  color: mobPane === "details" ? "var(--brand)" : "var(--ink-muted)",
                }}
              >
                التحليل والمصادر
              </button>
              <button
                type="button"
                onClick={() => setMobPane("pdf")}
                className="flex-1 py-2.5 cursor-pointer"
                style={{
                  borderBottom: mobPane === "pdf" ? "2px solid var(--brand)" : "none",
                  color: mobPane === "pdf" ? "var(--brand)" : "var(--ink-muted)",
                }}
              >
                المعاينة / PDF
              </button>
            </div>

            {/* Split Body */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
              {/* Right Details Pane */}
              <div
                className={cn(
                  "md:col-span-5 p-4 sm:p-5 space-y-4 overflow-y-auto border-l",
                  mobPane !== "details" && "hidden md:block"
                )}
                style={{ borderColor: "var(--line)" }}
              >
                {target.kind === "topic" && target.topic && target.subject ? (
                  <div className="space-y-3 text-xs leading-relaxed">
                    <div
                      className="rounded-xl p-3.5 border space-y-1.5"
                      style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                    >
                      <div className="font-extrabold" style={{ color: "var(--brand)" }}>
                        معدل التكرار الموثّق
                      </div>
                      <div className="text-lg font-extrabold tabular">
                        {target.topic.count} من {target.topic.outOf} امتحانات
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {target.topic.years.map((y) => (
                          <span key={y} className="mono chip-muted px-2 py-0.5 rounded text-[11px]">
                            {y}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="text-sm" style={{ color: "var(--ink)" }}>
                      {target.topic.note}
                    </p>

                    {target.topic.samplePrompt && (
                      <div
                        className="rounded-xl p-3.5 border space-y-1"
                        style={{ background: "var(--bg-surface)", borderColor: "var(--line-strong)" }}
                      >
                        <div className="font-bold text-[11px]" style={{ color: "var(--c-lecture)" }}>
                          نص سؤال متكرر من الامتحان:
                        </div>
                        <p className="text-xs leading-relaxed" dir="auto">
                          {target.topic.samplePrompt}
                        </p>
                      </div>
                    )}

                    {target.topic.trap && (
                      <div className="rounded-xl p-3.5 chip-exam flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <strong>فخ امتحاني متكرر:</strong> {target.topic.trap}
                        </span>
                      </div>
                    )}
                  </div>
                ) : target.material ? (
                  <div className="space-y-3 text-xs">
                    <div
                      className="rounded-xl p-3.5 border space-y-2"
                      style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                    >
                      <div className="flex items-center justify-between">
                        <span style={{ color: "var(--ink-soft)" }}>الاسم الأصلي على Drive:</span>
                      </div>
                      <div className="font-bold break-all" dir="auto">
                        {target.material.originalName}
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
                        <div>
                          <div style={{ color: "var(--ink-soft)" }}>الحجم</div>
                          <div className="mono font-bold">{formatBytes(target.material.sizeBytes)}</div>
                        </div>
                        <div>
                          <div style={{ color: "var(--ink-soft)" }}>عدد الصفحات</div>
                          <div className="mono font-bold">{target.material.pageCount ?? "غير مفحوص"}</div>
                        </div>
                      </div>
                    </div>

                    {target.material.sha256 ? (
                      <div className="rounded-xl p-3 chip-both space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" /> ملف موثّق ببصمة SHA-256
                        </div>
                        <div className="mono text-[11px] break-all opacity-90">
                          {target.material.sha256}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl p-3 chip-muted">
                        مرتبط مباشرة بـ Google Drive (ID: <code className="mono">{target.material.driveId.slice(0, 12)}…</code>).
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Tri-Link Jump */}
                <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--line)" }}>
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand)" }}>
                    روابط التوثيق المباشرة
                  </p>
                  {analysisMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent("citation_jump", "material", analysisMaster.id, { page: activePage });
                        onJumpToMaterial(analysisMaster, activePage);
                        setViewerMode("drive");
                      }}
                      className="w-full text-right px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition hover:border-amber-400/50 cursor-pointer"
                      style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
                    >
                      <span>الملف التحليلي الشامل (55 ص)</span>
                      <span className="mono chip-both px-2 py-0.5 rounded">ص {activePage}</span>
                    </button>
                  )}
                  {activeMaterial && (
                    <a
                      href={activeMaterial.driveViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition hover:opacity-90"
                      style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
                    >
                      <span>فتح الملف الأصلي على Google Drive</span>
                      <ExternalLink className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
                    </a>
                  )}
                </div>

                {/* Anonymous Issue Report */}
                <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--line)" }}>
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
                  >
                    <Flag className="w-3.5 h-3.5" style={{ color: "var(--c-exam)" }} />
                    بلّغ عن خطأ أو رابط (بدون تسجيل)
                  </button>

                  {reportOpen && !reportSent && (
                    <div className="space-y-2 pt-1">
                      <select
                        value={reportCategory}
                        onChange={(e) =>
                          setReportCategory(
                            e.target.value as "broken_link" | "wrong_data" | "missing_file" | "typo" | "other"
                          )
                        }
                        className="arc-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        <option value="wrong_data">رقم أو معلومة محتاجة تصحيح</option>
                        <option value="broken_link">الرابط لا يفتح</option>
                        <option value="missing_file">ملف أو صفحة ناقصة</option>
                        <option value="typo">خطأ إملائي</option>
                        <option value="other">ملاحظة أخرى</option>
                      </select>
                      <textarea
                        rows={3}
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                        placeholder="اكتب ملاحظتك بسرعة..."
                        className="arc-input w-full rounded-xl p-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitReport}
                        className="px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                        style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
                      >
                        إرسال لغرفة عمليات الأدمن
                      </button>
                    </div>
                  )}

                  {reportSent && (
                    <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--c-both)" }}>
                      <CheckCircle2 className="w-4 h-4" /> وصل البلاغ فوراً لتبويب غرفة عمليات الأدمن!
                    </div>
                  )}
                </div>
              </div>

              {/* Left Viewer Pane */}
              <div
                className={cn(
                  "md:col-span-7 flex flex-col p-4 gap-3 min-h-0 overflow-hidden",
                  mobPane !== "pdf" && "hidden md:flex"
                )}
                style={{ background: "var(--bg-deep)" }}
              >
                {/* Mode switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div
                    className="flex items-center gap-1 p-1 rounded-xl border text-xs font-bold"
                    style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setViewerMode("sheet")}
                      className="px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      style={{
                        background: viewerMode === "sheet" ? "var(--brand)" : "transparent",
                        color: viewerMode === "sheet" ? "var(--brand-ink)" : "var(--ink-muted)",
                      }}
                    >
                      <FileText className="w-3.5 h-3.5" /> ورقة الدليل
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewerMode("drive")}
                      className="px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      style={{
                        background: viewerMode === "drive" ? "var(--brand)" : "transparent",
                        color: viewerMode === "drive" ? "var(--brand-ink)" : "var(--ink-muted)",
                      }}
                    >
                      <Globe className="w-3.5 h-3.5" /> معاينة Drive
                    </button>
                    <label
                      className="px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      style={{
                        background: viewerMode === "local" ? "var(--brand)" : "transparent",
                        color: viewerMode === "local" ? "var(--brand-ink)" : "var(--ink-muted)",
                      }}
                    >
                      <Upload className="w-3.5 h-3.5" /> PDF من جهازك
                      <input type="file" accept="application/pdf" onChange={handleLocalFile} className="hidden" />
                    </label>
                  </div>

                  <span className="chip-brand mono text-xs px-2.5 py-1 rounded font-bold">
                    PAGE {activePage}
                  </span>
                </div>

                {/* Viewer Surface */}
                <div className="flex-1 min-h-0 rounded-2xl overflow-hidden paper-doc flex flex-col">
                  {viewerMode === "drive" && activeMaterial ? (
                    <div className="flex-1 flex flex-col min-h-0">
                      <iframe
                        src={activeMaterial.drivePreviewUrl}
                        className="w-full flex-1 border-0 bg-white"
                        title={activeMaterial.title}
                        allow="autoplay"
                      />
                      <div
                        className="px-3 py-2 text-[11px] border-t flex items-center justify-between gap-2 shrink-0"
                        style={{ background: "var(--bg-surface)", borderColor: "var(--line)", color: "var(--ink-muted)" }}
                      >
                        <span>إذا لم تظهر المعاينة بسبب صلاحيات Google Drive، اجعل مشاركة المجلد «أي شخص لديه الرابط» أو افتحه مباشرة.</span>
                        <a
                          href={activeMaterial.driveViewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold whitespace-nowrap"
                          style={{ color: "var(--brand)" }}
                        >
                          فتح مباشر ↗
                        </a>
                      </div>
                    </div>
                  ) : viewerMode === "local" && localPdfUrl ? (
                    <iframe
                      src={`${localPdfUrl}#page=${activePage}`}
                      className="w-full flex-1 border-0 bg-white"
                      title={localPdfName ?? "Local PDF"}
                    />
                  ) : (
                    <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1">
                      <div className="flex items-start justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--line)" }}>
                        <div>
                          <div className="mono text-xs" style={{ color: "var(--brand)" }}>
                            HIET KING MARRIOTT · EVIDENCE DOSSIER
                          </div>
                          <h4 className="text-lg font-extrabold mt-1">{title}</h4>
                        </div>
                        <span className="stamp text-xs font-extrabold px-2.5 py-0.5 rounded shrink-0">
                          VERIFIED
                        </span>
                      </div>

                      {target.kind === "topic" && target.topic && target.subject ? (
                        <div className="space-y-4 text-sm leading-relaxed">
                          <div
                            className="p-4 rounded-xl border-r-4"
                            style={{
                              background: "var(--c-exam-bg)",
                              borderColor: "var(--c-exam)",
                            }}
                          >
                            <div className="text-xs font-bold mb-1" style={{ color: "var(--c-exam)" }}>
                              المقتطف الموثّق من صفحة {target.topic.analysisPage}
                            </div>
                            <p dir="auto" className="text-sm font-medium">
                              {target.topic.samplePrompt ?? target.topic.note}
                            </p>
                          </div>

                          <div className="space-y-2 text-xs" style={{ color: "var(--ink-muted)" }}>
                            <div className="font-bold" style={{ color: "var(--ink)" }}>
                              توزيع الظهور عبر السنوات:
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {Object.entries(target.topic.yearMatrix).map(([y, lvl]) => (
                                <span
                                  key={y}
                                  className={cn(
                                    "mono px-2.5 py-1 rounded-lg font-bold",
                                    lvl === 3
                                      ? "chip-exam"
                                      : lvl === 2
                                      ? "chip-brand"
                                      : lvl === 1
                                      ? "chip-lecture"
                                      : "chip-muted"
                                  )}
                                >
                                  {y}: {lvl === 0 ? "غائب" : lvl === 1 ? "ظهر" : lvl === 2 ? "محوري" : "نصاً"}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-3 border-t text-xs" style={{ borderColor: "var(--line)", color: "var(--ink-soft)" }}>
                            المرجع الأساسي: <strong>{target.subject.nameAr}</strong> ({target.subject.code}) — التقرير التحليلي صفحة <strong>{target.topic.analysisPage}</strong>. يمكنك التبديل بالأعلى إلى <strong>معاينة Drive</strong> أو اختيار ملف PDF من جهازك للقفز مباشرة إلى الصفحة.
                          </div>
                        </div>
                      ) : activeMaterial ? (
                        <div className="space-y-4 text-sm">
                          <p style={{ color: "var(--ink-muted)" }}>
                            هذا الملف مفهرس في الأرشيف الحقيقي بكود{" "}
                            <code className="mono font-bold" style={{ color: "var(--brand)" }}>
                              {activeMaterial.catalogCode}
                            </code>
                            . اضغط على تبويب <strong>معاينة Drive</strong> لعرضه مباشرة أو افتح نسختك المحلية عبر <strong>PDF من جهازك</strong>.
                          </p>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl border" style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}>
                              <div style={{ color: "var(--ink-soft)" }}>المجلد</div>
                              <div className="font-bold mt-0.5">{activeMaterial.folder}</div>
                            </div>
                            <div className="p-3 rounded-xl border" style={{ background: "var(--bg-surface)", borderColor: "var(--line)" }}>
                              <div style={{ color: "var(--ink-soft)" }}>البصمة الرقمية</div>
                              <div className="mono font-bold mt-0.5">{shortSha(activeMaterial.sha256)}</div>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
