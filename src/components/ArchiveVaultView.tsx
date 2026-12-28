"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  ExternalLink,
  Eye,
  List,
  Table2,
  FolderOpen,
  ArrowUpDown,
  ChevronRight,
  ChevronLeft,
  Info,
} from "lucide-react";
import { DRIVE_MATERIALS, DRIVE_ROOT_FOLDER_URL } from "@/data/analysis-data";
import { MATERIAL_SCAN_BY_CODE } from "@/lib/scans";
import type { DriveMaterial, MaterialType } from "@/lib/schema";
import {
  formatBytes,
  getMaterialTypeMeta,
  getRoundLabel,
  shortSha,
} from "@/lib/utils";
import { trackEvent } from "@/lib/telemetry";
import {
  DataPanel,
  DocThumbnail,
  EmptyState,
  InlineNotice,
  IntegrityBadge,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

interface ArchiveVaultViewProps {
  onOpenMaterial: (material: DriveMaterial, page?: number) => void;
  initialQuery?: string;
}

const TYPE_TABS: { id: "all" | MaterialType; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "analysis", label: "التقرير التحليلي" },
  { id: "exam", label: "أوراق الامتحانات" },
  { id: "lecture", label: "المحاضرات" },
  { id: "section", label: "السكاشن" },
  { id: "sheet", label: "الشيتات وبنوك الأسئلة" },
  { id: "answer_key", label: "نماذج الإجابة" },
];

const FOLDER_FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "كل المجموعات" },
  { id: "Analysis", label: "01-الملف-التحليلي" },
  { id: "Exams", label: "02-الامتحانات" },
  { id: "Physics", label: "Physics" },
  { id: "Math", label: "Math" },
  { id: "Mechanics", label: "Mechanics" },
  { id: "Drawing", label: "رسم هندسي" },
  { id: "English", label: "English" },
  { id: "History", label: "تاريخ الهندسة" },
];

type SortKey = "catalogCode" | "title" | "type" | "pageCount" | "sizeBytes";
const PAGE_SIZE = 15;

export function ArchiveVaultView({
  onOpenMaterial,
  initialQuery = "",
}: ArchiveVaultViewProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | MaterialType>("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [roundFilter, setRoundFilter] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<"default" | "size_desc" | "pages_desc" | "title_asc">("default");
  const [colSort, setColSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [view, setView] = useState<"list" | "table">("list");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = DRIVE_MATERIALS.filter((m) => {
      if (typeFilter !== "all" && m.type !== typeFilter) return false;
      if (folderFilter !== "all" && m.folder !== folderFilter) return false;
      if (roundFilter !== "all" && m.round !== roundFilter) return false;
      if (q) {
        const hay = `${m.title} ${m.originalName} ${m.catalogCode} ${m.folder} ${m.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (colSort) {
      const mul = colSort.dir === "asc" ? 1 : -1;
      return [...rows].sort((a, b) => {
        if (colSort.key === "pageCount") return ((a.pageCount ?? 0) - (b.pageCount ?? 0)) * mul;
        if (colSort.key === "sizeBytes") return (a.sizeBytes - b.sizeBytes) * mul;
        return String(a[colSort.key]).localeCompare(String(b[colSort.key]), "ar") * mul;
      });
    }

    if (sortBy === "size_desc") return [...rows].sort((a, b) => b.sizeBytes - a.sizeBytes);
    if (sortBy === "pages_desc") return [...rows].sort((a, b) => (b.pageCount ?? 0) - (a.pageCount ?? 0));
    if (sortBy === "title_asc") return [...rows].sort((a, b) => a.title.localeCompare(b.title, "ar"));
    return rows;
  }, [typeFilter, folderFilter, roundFilter, query, sortBy, colSort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePageIdx = Math.min(pageIdx, totalPages - 1);
  const pageRows = useMemo(
    () => filtered.slice(safePageIdx * PAGE_SIZE, (safePageIdx + 1) * PAGE_SIZE),
    [filtered, safePageIdx]
  );

  const toggleSort = (key: SortKey) => {
    setPageIdx(0);
    setColSort((prev) =>
      prev && prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="DIGITAL ARCHIVE · GOOGLE DRIVE"
        title="أرشيف الوثائق والمصادر"
        description="مكتبة رقمية مفهرسة تضم جميع الامتحانات السابقة، التقرير التحليلي، المحاضرات، السكاشن، والشيتات."
        actions={
          <a
            href={DRIVE_ROOT_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ds-btn-secondary px-3 py-1.5 text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <FolderOpen className="w-4 h-4" strokeWidth={1.65} /> مجلد Drive الأصلي
          </a>
        }
      />

      {/* Editorial Underline Type Tabs */}
      <div
        className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b"
        style={{ borderColor: "var(--border)" }}
        role="tablist"
        aria-label="تصنيف الوثائق"
      >
        {TYPE_TABS.map((t) => {
          const active = typeFilter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTypeFilter(t.id);
                setPageIdx(0);
              }}
              className="px-3.5 py-2.5 text-[13px] whitespace-nowrap border-b-2 transition-colors cursor-pointer"
              style={{
                borderBottomColor: active ? "var(--gold)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
                fontWeight: active ? 600 : 400,
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Faceted Search & Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
            style={{ color: "var(--text-muted)" }}
            strokeWidth={1.7}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const v = e.target.value;
              setQuery(v);
              setPageIdx(0);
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
            placeholder="تصفية بالعنوان، كود الكتالوج، الاسم الأصلي، أو السنة..."
            className="ds-input w-full ps-9 pe-3 py-2 text-[13px]"
          />
        </div>

        <select
          aria-label="تصفية بالمجموعة"
          value={folderFilter}
          onChange={(e) => {
            setFolderFilter(e.target.value);
            setPageIdx(0);
          }}
          className="ds-input px-3 py-2 text-[13px] cursor-pointer"
        >
          {FOLDER_FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          aria-label="تصفية بالفصل الدراسي"
          value={roundFilter}
          onChange={(e) => {
            setRoundFilter(e.target.value);
            setPageIdx(0);
          }}
          className="ds-input px-3 py-2 text-[13px] cursor-pointer"
        >
          <option value="all">كل الفترات</option>
          <option value="first">الترم الأول</option>
          <option value="second">الترم الثاني / ملحق</option>
          <option value="sample">نماذج وتقارير</option>
        </select>

        <select
          aria-label="ترتيب الوثائق"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as "default" | "size_desc" | "pages_desc" | "title_asc");
            setColSort(null);
            setPageIdx(0);
          }}
          className="ds-input px-3 py-2 text-[13px] cursor-pointer"
        >
          <option value="default">الترتيب الافتراضي</option>
          <option value="pages_desc">الأكثر صفحات</option>
          <option value="size_desc">الأكبر حجماً</option>
          <option value="title_asc">أبجدياً</option>
        </select>

        <div
          className="flex rounded-[6px] border overflow-hidden shrink-0"
          style={{ borderColor: "var(--border-strong)" }}
          role="group"
          aria-label="طريقة العرض"
        >
          <button
            type="button"
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
            className="px-2.5 py-2 text-[12px] inline-flex items-center gap-1 cursor-pointer"
            style={{
              background: view === "list" ? "var(--action)" : "var(--bg-surface)",
              color: view === "list" ? "var(--text-on-action)" : "var(--text-secondary)",
            }}
          >
            <List className="w-3.5 h-3.5" strokeWidth={1.7} /> قائمة
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            aria-pressed={view === "table"}
            className="px-2.5 py-2 text-[12px] inline-flex items-center gap-1 cursor-pointer border-s"
            style={{
              borderColor: "var(--border-strong)",
              background: view === "table" ? "var(--action)" : "var(--bg-surface)",
              color: view === "table" ? "var(--text-on-action)" : "var(--text-secondary)",
            }}
          >
            <Table2 className="w-3.5 h-3.5" strokeWidth={1.7} /> جدول
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
        <span className="tabular">
          عرض <strong style={{ color: "var(--text-primary)" }}>{filtered.length}</strong> من أصل {DRIVE_MATERIALS.length} وثيقة
        </span>
        <span>
          تم التحقق من بصمة <span className="mono">SHA-256</span> للتقرير التحليلي و8 ملفات امتحانات (566 صفحة)
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" strokeWidth={1.65} />}
          title="لا توجد وثائق مطابقة"
          description="تم تسجيل عبارة البحث تلقائياً في سجل البحث الصفري بلوحة الإدارة لمراجعة الملفات الناقصة."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTypeFilter("all");
                setFolderFilter("all");
                setRoundFilter("all");
                setPageIdx(0);
              }}
              className="ds-btn-secondary px-4 py-1.5 text-[13px] font-medium cursor-pointer"
            >
              إعادة تعيين الفلاتر
            </button>
          }
        />
      ) : view === "list" ? (
        <DataPanel className="divide-y">
          {filtered.map((m) => {
            const meta = getMaterialTypeMeta(m.type);
            return (
              <div
                key={m.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors hover:bg-[var(--bg-subtle)]/50"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {MATERIAL_SCAN_BY_CODE[m.catalogCode] ? (
                    <button
                      type="button"
                      onClick={() => onOpenMaterial(m, 1)}
                      className="archival-plate p-0.5 rounded-[2px] w-16 h-[86px] shrink-0 overflow-hidden cursor-pointer"
                      aria-label={`معاينة غلاف ${m.title}`}
                    >
                      <img
                        src={MATERIAL_SCAN_BY_CODE[m.catalogCode]}
                        alt={m.title}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  ) : (
                    <DocThumbnail type={m.type} code={m.catalogCode} year={m.year} />
                  )}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono text-[11.5px] font-medium" style={{ color: "var(--text-muted)" }}>
                        {m.catalogCode}
                      </span>
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      <IntegrityBadge verified={!!m.sha256} />
                    </div>
                    <h3 className="text-[15px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
                      {m.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
                      <span>المجموعة: {m.folder}</span>
                      <span>الفترة: {getRoundLabel(m.round)} ({m.year})</span>
                      {m.pageCount && <span className="mono">{m.pageCount} ص</span>}
                      <span className="mono">{formatBytes(m.sizeBytes)}</span>
                      {m.sha256 && (
                        <span className="mono hidden md:inline">
                          SHA: {shortSha(m.sha256)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:self-center">
                  <button
                    type="button"
                    onClick={() => onOpenMaterial(m, 1)}
                    className="ds-btn-primary px-3.5 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.7} /> معاينة الوثيقة
                  </button>
                  <a
                    href={m.driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("file_download", "material", m.id, { title: m.title })}
                    className="ds-btn-secondary px-3 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5"
                    aria-label={`فتح ${m.title} على Google Drive`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.65} /> Drive
                  </a>
                </div>
              </div>
            );
          })}
        </DataPanel>
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ds-table min-w-[740px]">
              <thead>
                <tr>
                  {[
                    { key: "catalogCode" as const, label: "الكود" },
                    { key: "title" as const, label: "الوثيقة" },
                    { key: "type" as const, label: "النوع" },
                    { key: "pageCount" as const, label: "الصفحات" },
                    { key: "sizeBytes" as const, label: "الحجم" },
                  ].map((col) => (
                    <th key={col.key}>
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]"
                      >
                        {col.label}
                        <ArrowUpDown className="w-3 h-3" strokeWidth={1.6} />
                      </button>
                    </th>
                  ))}
                  <th>حالة التوثيق</th>
                  <th className="text-end">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((m) => {
                  const meta = getMaterialTypeMeta(m.type);
                  return (
                    <tr key={m.id}>
                      <td>
                        <span className="mono text-[12px] font-medium">{m.catalogCode}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <DocThumbnail type={m.type} code={m.catalogCode} year={m.year} compact />
                          <div className="min-w-0">
                            <div className="font-medium truncate max-w-[260px]">{m.title}</div>
                            <div className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                              {m.folder} · {getRoundLabel(m.round)} · {m.year}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td className="mono tabular">{m.pageCount ?? "—"}</td>
                      <td className="mono tabular">{formatBytes(m.sizeBytes)}</td>
                      <td>
                        <IntegrityBadge verified={!!m.sha256} />
                      </td>
                      <td className="text-end">
                        <div className="flex items-center justify-end gap-1.5">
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
                            onClick={() => trackEvent("file_download", "material", m.id, { title: m.title })}
                            className="ds-btn-ghost p-1.5"
                            aria-label={`فتح ${m.title} على Google Drive`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.65} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            className="px-4 py-3 border-t flex items-center justify-between gap-3 text-[12px]"
            style={{ borderColor: "var(--border)", background: "var(--bg-subtle)", color: "var(--text-muted)" }}
          >
            <span className="tabular">
              صفحة {safePageIdx + 1} من {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                disabled={safePageIdx === 0}
                className="ds-btn-secondary px-2.5 py-1 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" /> السابق
              </button>
              <button
                type="button"
                onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePageIdx >= totalPages - 1}
                className="ds-btn-secondary px-2.5 py-1 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                التالي <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </DataPanel>
      )}

      <InlineNotice tone="neutral" icon={<Info className="w-4 h-4" strokeWidth={1.65} />}>
        مجلد <span className="mono">04-السكاشن</span> على Google Drive فارغ حالياً؛ ملفات سكاشن الميكانيكا (<span className="mono">Section 1–8</span>) وشيتات الفيزياء والرياضيات موجودة داخل مجلدات المواد الخاصة بها.
      </InlineNotice>
    </div>
  );
}
