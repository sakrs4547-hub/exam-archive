"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  ExternalLink,
  Eye,
  LayoutGrid,
  Table2,
  ShieldCheck,
  FolderOpen,
  Info,
} from "lucide-react";
import { DRIVE_MATERIALS, DRIVE_ROOT_FOLDER_URL } from "@/data/analysis-data";
import type { DriveMaterial, MaterialType } from "@/lib/schema";
import {
  cn,
  formatBytes,
  getMaterialTypeMeta,
  getRoundLabel,
  shortSha,
} from "@/lib/utils";
import { trackEvent } from "@/lib/telemetry";

interface ArchiveVaultViewProps {
  onOpenMaterial: (material: DriveMaterial, page?: number) => void;
  initialQuery?: string;
}

const TYPE_FILTERS: { id: "all" | MaterialType; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "analysis", label: "التحليل الشامل" },
  { id: "exam", label: "امتحانات" },
  { id: "lecture", label: "محاضرات" },
  { id: "section", label: "سكاشن" },
  { id: "sheet", label: "شيتات وبنوك" },
  { id: "answer_key", label: "نماذج إجابة" },
];

const FOLDER_FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "كل المجلدات" },
  { id: "Analysis", label: "01-الملف-التحليلي" },
  { id: "Exams", label: "02-الامتحانات" },
  { id: "Physics", label: "Physics" },
  { id: "Math", label: "Math" },
  { id: "Mechanics", label: "Mechanics" },
  { id: "Drawing", label: "رسم هندسي" },
  { id: "English", label: "English" },
  { id: "History", label: "تاريخ الهندسة" },
];

export function ArchiveVaultView({
  onOpenMaterial,
  initialQuery = "",
}: ArchiveVaultViewProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | MaterialType>("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [view, setView] = useState<"cards" | "table">("cards");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DRIVE_MATERIALS.filter((m) => {
      if (typeFilter !== "all" && m.type !== typeFilter) return false;
      if (folderFilter !== "all" && m.folder !== folderFilter) return false;
      if (q) {
        const hay = `${m.title} ${m.originalName} ${m.catalogCode} ${m.folder} ${m.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [typeFilter, folderFilter, query]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="arc-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer",
                    active ? "chip-brand" : "chip-muted hover:opacity-90"
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="arc-input rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              {FOLDER_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
            <div
              className="flex rounded-xl overflow-hidden border text-xs font-bold"
              style={{ borderColor: "var(--line)" }}
            >
              <button
                type="button"
                onClick={() => setView("cards")}
                className="px-2.5 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                style={{
                  background: view === "cards" ? "var(--brand)" : "var(--bg-surface-2)",
                  color: view === "cards" ? "var(--brand-ink)" : "var(--ink-muted)",
                }}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> بطاقات
              </button>
              <button
                type="button"
                onClick={() => setView("table")}
                className="px-2.5 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                style={{
                  background: view === "table" ? "var(--brand)" : "var(--bg-surface-2)",
                  color: view === "table" ? "var(--brand-ink)" : "var(--ink-muted)",
                }}
              >
                <Table2 className="w-3.5 h-3.5" /> جدول
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl px-3 py-2 arc-input">
          <Search className="w-4 h-4 shrink-0" style={{ color: "var(--brand)" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const v = e.target.value;
              setQuery(v);
              if (v.trim().length >= 3) {
                const count = DRIVE_MATERIALS.filter((m) =>
                  `${m.title} ${m.originalName} ${m.catalogCode}`.toLowerCase().includes(v.trim().toLowerCase())
                ).length;
                trackEvent(count === 0 ? "search_zero" : "search", "material", v.trim(), {
                  query: v.trim(),
                  result_count: count,
                });
              }
            }}
            placeholder="ابحث برقم الكتالوج أو اسم الملف أو المجلد أو السنة..."
            className="w-full bg-transparent outline-none text-sm"
          />
          <span className="mono text-xs px-2 py-0.5 rounded chip-brand shrink-0 tabular">
            {filtered.length} / {DRIVE_MATERIALS.length}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t"
          style={{ borderColor: "var(--line)", color: "var(--ink-soft)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
            تم التحقق من بصمة SHA-256 للملف التحليلي وجميع ملفات الامتحانات الـ 8 (566 صفحة إجمالاً).
          </span>
          <a
            href={DRIVE_ROOT_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold hover:underline"
            style={{ color: "var(--brand)" }}
          >
            <FolderOpen className="w-3.5 h-3.5" /> افتح مجلد Google Drive الكامل
          </a>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="arc-card rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-extrabold">مفيش ملفات مطابقة للبحث ده</p>
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            اتسجل البحث الصفري تلقائياً في غرفة عمليات الأدمن عشان يعرف الملف الناقص.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTypeFilter("all");
              setFolderFilter("all");
            }}
            className="mt-2 px-4 py-1.5 rounded-xl text-xs font-bold chip-brand cursor-pointer"
          >
            إعادة تعيين الفلاتر
          </button>
        </div>
      ) : view === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const meta = getMaterialTypeMeta(m.type);
            return (
              <div
                key={m.id}
                className="arc-card arc-card-hover rounded-2xl overflow-hidden flex flex-col relative"
              >
                <div className={cn(meta.spineClass, "w-1.5 absolute top-0 bottom-0 right-0")} />
                <div className="p-4 pr-5 flex flex-col gap-3 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn(meta.chipClass, "text-xs px-2.5 py-0.5 rounded-full font-bold")}>
                      {meta.label}
                    </span>
                    <span className="mono text-xs px-2 py-0.5 rounded chip-muted">
                      {m.catalogCode}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-extrabold leading-snug line-clamp-2">
                      {m.title}
                    </h4>
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                      {m.folder} · {getRoundLabel(m.round)} · {m.year}
                    </p>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-2 text-center rounded-xl p-2 text-xs mt-auto border"
                    style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                  >
                    <div>
                      <div className="mono font-bold tabular" style={{ color: "var(--ink)" }}>
                        {m.pageCount ?? "—"}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--ink-soft)" }}>
                        صفحة
                      </div>
                    </div>
                    <div>
                      <div className="mono font-bold tabular" style={{ color: "var(--ink)" }}>
                        {formatBytes(m.sizeBytes)}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--ink-soft)" }}>
                        الحجم
                      </div>
                    </div>
                    <div>
                      <div className="mono font-bold" style={{ color: m.sha256 ? "var(--c-both)" : "var(--ink-soft)" }}>
                        {m.sha256 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <ShieldCheck className="w-3 h-3" /> موثق
                          </span>
                        ) : (
                          "مرتبط"
                        )}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--ink-soft)" }}>
                        الحالة
                      </div>
                    </div>
                  </div>

                  {m.sha256 && (
                    <div className="mono text-[11px] truncate" style={{ color: "var(--ink-soft)" }}>
                      SHA-256: {shortSha(m.sha256)}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenMaterial(m, 1)}
                      className="flex-1 px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition hover:brightness-110 cursor-pointer"
                      style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
                    >
                      <Eye className="w-3.5 h-3.5" /> معاينة وتوثيق
                    </button>
                    <a
                      href={m.driveViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("file_download", "material", m.id, { title: m.title })}
                      className="px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1 transition hover:opacity-85"
                      style={{
                        background: "var(--bg-surface-2)",
                        borderColor: "var(--line)",
                        color: "var(--ink)",
                      }}
                      title="فتح الملف على Google Drive"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Drive
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="arc-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right min-w-[720px]">
              <thead style={{ background: "var(--bg-deep)", color: "var(--ink-muted)" }}>
                <tr>
                  <th className="p-3 font-bold">الكود</th>
                  <th className="p-3 font-bold">النوع</th>
                  <th className="p-3 font-bold">اسم الملف</th>
                  <th className="p-3 font-bold">المجلد</th>
                  <th className="p-3 font-bold text-center">الصفحات</th>
                  <th className="p-3 font-bold text-center">الحجم</th>
                  <th className="p-3 font-bold">SHA-256</th>
                  <th className="p-3 font-bold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--line)" }}>
                {filtered.map((m) => {
                  const meta = getMaterialTypeMeta(m.type);
                  return (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-white/5"
                    >
                      <td className="p-3 mono font-bold">{m.catalogCode}</td>
                      <td className="p-3">
                        <span className={cn(meta.chipClass, "px-2 py-0.5 rounded-full font-bold")}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="p-3 font-bold max-w-[260px] truncate">{m.title}</td>
                      <td className="p-3" style={{ color: "var(--ink-muted)" }}>
                        {m.folder}
                      </td>
                      <td className="p-3 text-center mono tabular">{m.pageCount ?? "—"}</td>
                      <td className="p-3 text-center mono tabular">{formatBytes(m.sizeBytes)}</td>
                      <td className="p-3 mono" style={{ color: m.sha256 ? "var(--c-both)" : "var(--ink-soft)" }}>
                        {shortSha(m.sha256)}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenMaterial(m, 1)}
                            className="px-2.5 py-1 rounded-lg chip-brand font-bold cursor-pointer"
                          >
                            معاينة
                          </button>
                          <a
                            href={m.driveViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg chip-muted font-bold"
                          >
                            Drive ↗
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
