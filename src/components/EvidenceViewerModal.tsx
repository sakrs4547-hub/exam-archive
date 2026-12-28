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
  CheckCircle2,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { formatBytes, getMaterialTypeMeta, shortSha } from "@/lib/utils";
import { MATERIAL_SCAN_BY_CODE, SCAN_MANIFEST, SUBJECT_ANALYSIS_SCAN } from "@/lib/scans";
import { getVisitorId, trackEvent } from "@/lib/telemetry";
import {
  EpistemicTag,
  IntegrityBadge,
  PriorityBadge,
  StatusBadge,
} from "./ui/Primitives";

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
  const [plateIdx, setPlateIdx] = useState(0);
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
    setPlateIdx(0);
    const hasScan =
      target.kind === "topic" ||
      (target.material && !!MATERIAL_SCAN_BY_CODE[target.material.catalogCode]);
    setViewerMode(hasScan ? "sheet" : "drive");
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
      toast.error("اكتب ملاحظتك أولاً (3 أحرف على الأقل)");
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
      // keep local copy offline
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
    toast.success("تم إرسال الملاحظة إلى لوحة الإدارة");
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
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: "rgba(10, 18, 28, 0.62)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl h-[94vh] sm:h-[88vh] rounded-t-[10px] sm:rounded-[8px] border overflow-hidden flex flex-col"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              boxShadow: "var(--shadow-popover)",
            }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {/* Header */}
            <div
              className="px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  {target.kind === "material" && target.material ? (
                    <StatusBadge tone={getMaterialTypeMeta(target.material.type).tone}>
                      {getMaterialTypeMeta(target.material.type).label}
                    </StatusBadge>
                  ) : target.topic ? (
                    <PriorityBadge priority={target.topic.priority} />
                  ) : null}
                  <h3 className="text-[15px] font-semibold truncate">{title}</h3>
                </div>
                <p className="mono text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                  {target.kind === "material" && target.material
                    ? `${target.material.catalogCode} · ${target.material.folder} · ${formatBytes(target.material.sizeBytes)}${target.material.pageCount ? ` · ${target.material.pageCount}p` : ""}`
                    : `${target.subject?.code ?? ""} · ${target.subject?.nameAr ?? ""} · ANALYSIS P.${activePage}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden sm:inline-flex ds-btn-ghost p-2 cursor-pointer"
                  aria-label="طباعة الورقة"
                  title="طباعة"
                >
                  <Printer className="w-4 h-4" strokeWidth={1.65} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="ds-btn-secondary p-2 cursor-pointer"
                  aria-label="إغلاق عارض الوثيقة"
                >
                  <X className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>
            </div>

            {/* Mobile Toggle */}
            <div
              className="flex md:hidden border-b text-[13px] shrink-0"
              style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
            >
              <button
                type="button"
                onClick={() => setMobPane("details")}
                className="flex-1 py-2.5 border-b-2 font-medium cursor-pointer"
                style={{
                  borderBottomColor: mobPane === "details" ? "var(--gold)" : "transparent",
                  color: mobPane === "details" ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                البيانات والمصادر
              </button>
              <button
                type="button"
                onClick={() => setMobPane("pdf")}
                className="flex-1 py-2.5 border-b-2 font-medium cursor-pointer"
                style={{
                  borderBottomColor: mobPane === "pdf" ? "var(--gold)" : "transparent",
                  color: mobPane === "pdf" ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                عرض الوثيقة
              </button>
            </div>

            {/* Split Workspace */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
              {/* Right Metadata Panel */}
              <div
                className={`md:col-span-5 p-5 space-y-5 overflow-y-auto border-e ${mobPane !== "details" ? "hidden md:block" : ""}`}
                style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
              >
                {target.kind === "topic" && target.topic && target.subject ? (
                  <div className="space-y-4 text-[13px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <EpistemicTag kind="historical" />
                      <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                        ص {target.topic.analysisPage}
                      </span>
                    </div>

                    <dl className="divide-y border-y" style={{ borderColor: "var(--border)" }}>
                      <div className="py-2.5 flex justify-between gap-2">
                        <dt style={{ color: "var(--text-muted)" }}>معدل التكرار</dt>
                        <dd className="mono font-semibold tabular">
                          {target.topic.count} من {target.topic.outOf} امتحانات
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-2">
                        <dt style={{ color: "var(--text-muted)" }}>المادة</dt>
                        <dd className="font-medium">
                          {target.subject.nameAr} <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>({target.subject.code})</span>
                        </dd>
                      </div>
                      <div className="py-2.5 space-y-1.5">
                        <dt style={{ color: "var(--text-muted)" }}>سنوات الظهور</dt>
                        <dd className="flex flex-wrap gap-1.5">
                          {target.topic.years.map((y) => (
                            <span
                              key={y}
                              className="mono text-[11.5px] px-2 py-0.5 rounded-[4px] border"
                              style={{ background: "var(--bg-subtle)", borderColor: "var(--border)" }}
                            >
                              {y}
                            </span>
                          ))}
                        </dd>
                      </div>
                    </dl>

                    {target.topic.note && (
                      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                        {target.topic.note}
                      </p>
                    )}

                    {target.topic.samplePrompt && (
                      <div
                        className="p-3.5 rounded-[6px] border space-y-1"
                        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
                      >
                        <div className="text-[11.5px] font-medium" style={{ color: "var(--text-muted)" }}>
                          صياغة أصلية موثّقة من الامتحان
                        </div>
                        <p className="text-[13px] leading-relaxed" dir="auto">
                          {target.topic.samplePrompt}
                        </p>
                      </div>
                    )}

                    {target.topic.trap && (
                      <div
                        className="p-3 rounded-[6px] border border-s-[3px] text-[12.5px] flex items-start gap-2"
                        style={{
                          background: "var(--danger-soft)",
                          borderColor: "var(--border)",
                          borderInlineStartColor: "var(--danger)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--danger)" }} />
                        <span>
                          <strong>ملاحظة خطأ شائع:</strong> {target.topic.trap}
                        </span>
                      </div>
                    )}
                  </div>
                ) : target.material ? (
                  <div className="space-y-4 text-[13px]">
                    <IntegrityBadge verified={!!target.material.sha256} />

                    <dl className="divide-y border-y" style={{ borderColor: "var(--border)" }}>
                      <div className="py-2.5 space-y-1">
                        <dt className="text-[12px]" style={{ color: "var(--text-muted)" }}>الاسم الأصلي على Drive</dt>
                        <dd className="font-medium break-all" dir="auto">{target.material.originalName}</dd>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <dt style={{ color: "var(--text-muted)" }}>المجموعة</dt>
                        <dd className="font-medium">{target.material.folder}</dd>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <dt style={{ color: "var(--text-muted)" }}>الحجم</dt>
                        <dd className="mono tabular">{formatBytes(target.material.sizeBytes)}</dd>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <dt style={{ color: "var(--text-muted)" }}>عدد الصفحات</dt>
                        <dd className="mono tabular">{target.material.pageCount ?? "غير مفحوص"}</dd>
                      </div>
                      {target.material.sha256 && (
                        <div className="py-2.5 space-y-1">
                          <dt className="text-[12px]" style={{ color: "var(--text-muted)" }}>بصمة SHA-256</dt>
                          <dd className="mono text-[11px] break-all" style={{ color: "var(--text-secondary)" }}>
                            {target.material.sha256}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ) : null}

                {/* Source Reference Links */}
                <div className="space-y-2 pt-2">
                  <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    المصادر والروابط المرجعية
                  </div>
                  {analysisMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent("citation_jump", "material", analysisMaster.id, { page: activePage });
                        onJumpToMaterial(analysisMaster, activePage);
                        setViewerMode("drive");
                      }}
                      className="w-full ds-btn-secondary px-3 py-2 text-[12.5px] font-medium flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>التقرير التحليلي الشامل (55 ص)</span>
                      <span className="mono text-[11.5px]" style={{ color: "var(--gold-deep)" }}>
                        ص {activePage}
                      </span>
                    </button>
                  )}
                  {activeMaterial && (
                    <a
                      href={activeMaterial.driveViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full ds-btn-secondary px-3 py-2 text-[12.5px] font-medium flex items-center justify-between gap-2"
                    >
                      <span>فتح الوثيقة الأصلية على Google Drive</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.65} />
                    </a>
                  )}
                </div>

                {/* Anonymous Issue Reporter */}
                <div className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--border)" }}>
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="ds-btn-ghost px-2.5 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ color: "var(--danger)" }}
                  >
                    <Flag className="w-3.5 h-3.5" strokeWidth={1.65} /> الإبلاغ عن خطأ أو رابط معطّل
                  </button>

                  {reportOpen && !reportSent && (
                    <div className="space-y-2 pt-1">
                      <select
                        aria-label="نوع البلاغ"
                        value={reportCategory}
                        onChange={(e) =>
                          setReportCategory(
                            e.target.value as "broken_link" | "wrong_data" | "missing_file" | "typo" | "other"
                          )
                        }
                        className="ds-input w-full px-3 py-1.5 text-[12.5px]"
                      >
                        <option value="wrong_data">معلومة أو رقم يحتاج مراجعة</option>
                        <option value="broken_link">الرابط لا يفتح</option>
                        <option value="missing_file">ملف أو صفحة ناقصة</option>
                        <option value="typo">خطأ لغوي</option>
                        <option value="other">ملاحظة أخرى</option>
                      </select>
                      <textarea
                        rows={3}
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                        placeholder="اكتب وصفاً مختصراً للملاحظة..."
                        className="ds-input w-full p-2.5 text-[12.5px]"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitReport}
                        className="ds-btn-primary px-4 py-1.5 text-[12.5px] font-medium cursor-pointer"
                      >
                        إرسال الملاحظة
                      </button>
                    </div>
                  )}

                  {reportSent && (
                    <div className="text-[12.5px] font-medium flex items-center gap-1.5" style={{ color: "var(--success)" }}>
                      <CheckCircle2 className="w-4 h-4" /> تم تسجيل البلاغ في لوحة الإدارة.
                    </div>
                  )}
                </div>
              </div>

              {/* Left Document Surface */}
              <div
                className={`md:col-span-7 flex flex-col p-4 gap-3 min-h-0 overflow-hidden ${mobPane !== "pdf" ? "hidden md:flex" : ""}`}
                style={{ background: "var(--bg-canvas)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div
                    className="flex rounded-[6px] border overflow-hidden text-[12px]"
                    style={{ borderColor: "var(--border-strong)", background: "var(--bg-surface)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setViewerMode("sheet")}
                      className="px-3 py-1.5 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        background: viewerMode === "sheet" ? "var(--action)" : "transparent",
                        color: viewerMode === "sheet" ? "var(--text-on-action)" : "var(--text-secondary)",
                      }}
                    >
                      <FileText className="w-3.5 h-3.5" strokeWidth={1.65} /> ورقة التوثيق
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewerMode("drive")}
                      className="px-3 py-1.5 font-medium inline-flex items-center gap-1.5 border-s cursor-pointer"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: viewerMode === "drive" ? "var(--action)" : "transparent",
                        color: viewerMode === "drive" ? "var(--text-on-action)" : "var(--text-secondary)",
                      }}
                    >
                      <Globe className="w-3.5 h-3.5" strokeWidth={1.65} /> معاينة Drive
                    </button>
                    <label
                      className="px-3 py-1.5 font-medium inline-flex items-center gap-1.5 border-s cursor-pointer"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: viewerMode === "local" ? "var(--action)" : "transparent",
                        color: viewerMode === "local" ? "var(--text-on-action)" : "var(--text-secondary)",
                      }}
                    >
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.65} /> PDF محلي
                      <input type="file" accept="application/pdf" onChange={handleLocalFile} className="hidden" />
                    </label>
                  </div>

                  <span className="mono text-[12px] px-2.5 py-1 rounded-[4px] border" style={{ background: "var(--bg-surface)", borderColor: "var(--border)", color: "var(--text-secondary)" }}>
                    PAGE{" "}
                    {viewerMode === "sheet" &&
                    target.kind === "material" &&
                    target.material &&
                    SCAN_MANIFEST[target.material.catalogCode]?.[plateIdx]
                      ? SCAN_MANIFEST[target.material.catalogCode][plateIdx].page
                      : activePage}
                  </span>
                </div>

                <div className="flex-1 min-h-0 rounded-[6px] overflow-hidden ds-paper flex flex-col">
                  {viewerMode === "drive" && activeMaterial ? (
                    <div className="flex-1 flex flex-col min-h-0">
                      <iframe
                        src={activeMaterial.drivePreviewUrl}
                        className="w-full flex-1 border-0 bg-white"
                        title={activeMaterial.title}
                        allow="autoplay"
                      />
                      <div
                        className="px-3 py-2 text-[11.5px] border-t flex items-center justify-between gap-2 shrink-0"
                        style={{ background: "var(--bg-subtle)", borderColor: "var(--border)", color: "var(--text-muted)" }}
                      >
                        <span>إذا لم تظهر المعاينة، فعّل مشاركة المجلد «أي شخص لديه الرابط» أو افتح الوثيقة مباشرة.</span>
                        <a
                          href={activeMaterial.driveViewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold whitespace-nowrap underline underline-offset-2"
                          style={{ color: "var(--text-primary)" }}
                        >
                          فتح مباشر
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
                    <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                      {/* Multi-Page Real Scanned Archival Plates */}
                      {(() => {
                        const plates =
                          target.kind === "material" && target.material
                            ? SCAN_MANIFEST[target.material.catalogCode] ??
                              (MATERIAL_SCAN_BY_CODE[target.material.catalogCode]
                                ? [{ page: 1, src: MATERIAL_SCAN_BY_CODE[target.material.catalogCode] }]
                                : [])
                            : target.subject && SUBJECT_ANALYSIS_SCAN[target.subject.id]
                            ? [{ page: target.topic?.analysisPage ?? activePage, src: SUBJECT_ANALYSIS_SCAN[target.subject.id] }]
                            : [];
                        if (plates.length === 0) return null;
                        const safePlate = plates[Math.min(plateIdx, plates.length - 1)];
                        return (
                          <figure className="space-y-3">
                            {plates.length > 1 && (
                              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                                {plates.map((pl, idx) => (
                                  <button
                                    key={pl.src}
                                    type="button"
                                    onClick={() => setPlateIdx(idx)}
                                    className="shrink-0 w-12 rounded-[2px] border p-0.5 cursor-pointer transition-opacity"
                                    style={{
                                      borderColor: idx === plateIdx ? "var(--gold)" : "var(--border)",
                                      opacity: idx === plateIdx ? 1 : 0.6,
                                      background: "#fff",
                                    }}
                                    title={`صفحة ${pl.page}`}
                                  >
                                    <img src={pl.src} alt={`صفحة ${pl.page}`} className="w-full aspect-[3/4] object-cover object-top" />
                                    <div className="mono text-[9.5px] text-center text-[#101D2B]">{pl.page}</div>
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="archival-plate p-1.5 rounded-[2px] max-w-[540px] mx-auto bg-white">
                              <img
                                src={safePlate.src}
                                alt={`${title} — صفحة ${safePlate.page}`}
                                className="w-full h-auto block"
                              />
                            </div>
                            <figcaption className="text-center mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                              صورة أصلية من الأرشيف الممسوح · ص {safePlate.page}
                              {plates.length > 1 ? ` (${plateIdx + 1} من ${plates.length} معاينات محلية)` : ""}
                            </figcaption>
                          </figure>
                        );
                      })()}

                      {target.kind === "topic" && target.topic && target.subject ? (
                        <div className="space-y-4 text-[13.5px] leading-relaxed border-t pt-4" style={{ borderColor: "var(--border)" }}>
                          <div
                            className="p-4 rounded-[4px] border border-s-[3px]"
                            style={{
                              background: "var(--bg-canvas)",
                              borderColor: "var(--border)",
                              borderInlineStartColor: "var(--gold)",
                            }}
                          >
                            <div className="text-[11.5px] font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                              المقتطف الموثّق (ص {target.topic.analysisPage})
                            </div>
                            <p dir="auto">{target.topic.samplePrompt ?? target.topic.note}</p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {Object.entries(target.topic.yearMatrix).map(([y, lvl]) => (
                              <StatusBadge
                                key={y}
                                tone={lvl === 3 ? "danger" : lvl === 2 ? "gold" : lvl === 1 ? "steel" : "neutral"}
                              >
                                <span className="mono">{y}</span>: {lvl === 0 ? "غائب" : lvl === 1 ? "ظهر" : lvl === 2 ? "محوري" : "حرفي"}
                              </StatusBadge>
                            ))}
                          </div>
                        </div>
                      ) : activeMaterial ? (
                        <div className="space-y-3 text-[13px] border-t pt-4" style={{ borderColor: "var(--border)" }}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{title}</span>
                            <IntegrityBadge verified={!!activeMaterial.sha256} />
                          </div>
                          <p style={{ color: "var(--text-secondary)" }}>
                            معاينة الصفحة الأولى للوثيقة <span className="mono">{activeMaterial.catalogCode}</span>. لتصفّح جميع الصفحات ({activeMaterial.pageCount ?? "الكل"}) استخدم تبويب <strong>معاينة Drive</strong> أو <strong>PDF محلي</strong>.
                          </p>
                          <dl className="divide-y border-y text-[12.5px]" style={{ borderColor: "var(--border)" }}>
                            <div className="py-2 flex justify-between">
                              <dt style={{ color: "var(--text-muted)" }}>المجموعة</dt>
                              <dd className="font-medium">{activeMaterial.folder}</dd>
                            </div>
                            <div className="py-2 flex justify-between">
                              <dt style={{ color: "var(--text-muted)" }}>البصمة الرقمية</dt>
                              <dd className="mono">{shortSha(activeMaterial.sha256)}</dd>
                            </div>
                          </dl>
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
