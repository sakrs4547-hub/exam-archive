"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  Trash2,
  Search,
  Database,
  HardDrive,
  Flag,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  clearLocalTelemetry,
  getLocalTelemetry,
  isAdminDevice,
  setAdminDevice,
  type StoredTelemetryEvent,
} from "@/lib/telemetry";
import { ARCHIVE_META, DRIVE_MATERIALS } from "@/data/analysis-data";
import {
  DataPanel,
  EmptyState,
  SectionHeader,
  StatusBadge,
} from "./ui/Primitives";

interface LocalReport {
  id: string;
  title?: string;
  category: string;
  note: string;
  page_number?: number;
  status: "new" | "reviewing" | "resolved";
  created_at: string;
}

const REPORT_LOCAL_KEY = "archive_issue_reports_v1";

export function AdminOpsView() {
  const [events, setEvents] = useState<StoredTelemetryEvent[]>([]);
  const [reports, setReports] = useState<LocalReport[]>([]);
  const [excluded, setExcluded] = useState(false);

  useEffect(() => {
    setEvents(getLocalTelemetry());
    setExcluded(isAdminDevice());
    const loadReports = () => {
      try {
        const raw = localStorage.getItem(REPORT_LOCAL_KEY);
        setReports(raw ? (JSON.parse(raw) as LocalReport[]) : []);
      } catch {
        setReports([]);
      }
    };
    loadReports();
    const onTel = () => setEvents(getLocalTelemetry());
    window.addEventListener("archive-telemetry-updated", onTel);
    window.addEventListener("archive-reports-updated", loadReports);
    return () => {
      window.removeEventListener("archive-telemetry-updated", onTel);
      window.removeEventListener("archive-reports-updated", loadReports);
    };
  }, []);

  const zeroSearches = useMemo(
    () => events.filter((e) => e.event_type === "search_zero"),
    [events]
  );

  const topSearches = useMemo(() => {
    const map = new Map<string, { q: string; count: number; zero: boolean }>();
    for (const e of events) {
      if (e.event_type === "search" || e.event_type === "search_zero") {
        const q = String(e.meta?.query ?? e.entity_id).trim();
        if (!q) continue;
        const cur = map.get(q) ?? { q, count: 0, zero: e.event_type === "search_zero" };
        cur.count += 1;
        cur.zero = cur.zero || e.event_type === "search_zero";
        map.set(q, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 12);
  }, [events]);

  const deviceSplit = useMemo(() => {
    const mobile = events.filter((e) => e.device === "mobile").length;
    return { mobile, desktop: events.length - mobile };
  }, [events]);

  const exportCsv = () => {
    const header = "id,event_type,entity_type,entity_id,device,visitor_id,created_at\n";
    const rows = events
      .map(
        (e) =>
          `"${e.id}","${e.event_type}","${e.entity_type}","${e.entity_id.replace(/"/g, '""')}","${e.device}","${e.visitor_id}","${e.created_at}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `exam-archive-telemetry-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير سجل الأحداث CSV");
  };

  const toggleReportStatus = (id: string) => {
    const next: LocalReport[] = reports.map((r) => {
      if (r.id !== id) return r;
      const order: LocalReport["status"][] = ["new", "reviewing", "resolved"];
      return { ...r, status: order[(order.indexOf(r.status) + 1) % order.length] };
    });
    setReports(next);
    localStorage.setItem(REPORT_LOCAL_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("archive-reports-updated"));
  };

  const renderReportStatus = (status: LocalReport["status"]) => {
    if (status === "resolved") {
      return (
        <StatusBadge tone="success" icon={<CheckCircle2 className="w-3 h-3" />}>
          تم الحل
        </StatusBadge>
      );
    }
    if (status === "reviewing") {
      return (
        <StatusBadge tone="gold" icon={<Clock className="w-3 h-3" />}>
          قيد المراجعة
        </StatusBadge>
      );
    }
    return (
      <StatusBadge tone="danger" icon={<AlertTriangle className="w-3 h-3" />}>
        جديد
      </StatusBadge>
    );
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="OPERATIONS · /ADMIN"
        title="لوحة الإدارة والقياسات المجهولة"
        description="متابعة تفاعلات الدفعة، البحث الصفري (المحتوى الناقص)، وبلاغات الأخطاء بدون تخزين إيميلات أو عناوين IP."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                const next = !excluded;
                setAdminDevice(next);
                setExcluded(next);
                toast.success(
                  next
                    ? "تم استبعاد هذا الجهاز من الإرسال البعيد"
                    : "تم تفعيل تتبع هذا الجهاز"
                );
              }}
              className="ds-btn-secondary px-3 py-1.5 text-[12.5px] font-medium cursor-pointer inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: excluded ? "var(--success)" : "var(--text-muted)" }} />
              {excluded ? "الجهاز مستبعد" : "استبعاد جهازي"}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="ds-btn-primary px-3.5 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.7} /> تصدير CSV
            </button>
            <button
              type="button"
              onClick={() => {
                clearLocalTelemetry();
                setEvents([]);
                toast.info("تم مسح السجل المحلي");
              }}
              className="ds-btn-secondary px-3 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
              aria-label="مسح السجل المحلي"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.65} /> مسح
            </button>
          </>
        }
      />

      {/* Restrained 4-column Hairline KPI Ledger */}
      <DataPanel className="overflow-hidden">
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-px"
          style={{ background: "var(--border)" }}
        >
          <div className="p-5 space-y-1" style={{ background: "var(--bg-surface)" }}>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>أحداث الجلسة الحالية</div>
            <div className="mono text-[28px] font-semibold tabular">{events.length}</div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              ديسكتوب: {deviceSplit.desktop} · موبايل: {deviceSplit.mobile}
            </div>
          </div>
          <div className="p-5 space-y-1" style={{ background: "var(--bg-surface)" }}>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>البحث الصفري (محتوى ناقص)</div>
            <div className="mono text-[28px] font-semibold tabular" style={{ color: zeroSearches.length > 0 ? "var(--danger)" : "var(--text-primary)" }}>
              {zeroSearches.length}
            </div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>استعلامات بلا نتائج</div>
          </div>
          <div className="p-5 space-y-1" style={{ background: "var(--bg-surface)" }}>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>البلاغات الواردة</div>
            <div className="mono text-[28px] font-semibold tabular">{reports.length}</div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              {reports.filter((r) => r.status === "new").length} مفتوحة
            </div>
          </div>
          <div className="p-5 space-y-1" style={{ background: "var(--bg-surface)" }}>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>وثائق مفهرسة</div>
            <div className="mono text-[28px] font-semibold tabular">{DRIVE_MATERIALS.length}</div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              {ARCHIVE_META.totalAnalyzedExams} امتحان · 9 موثّقة SHA-256
            </div>
          </div>
        </div>
      </DataPanel>

      {/* Infrastructure Status Table */}
      <DataPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="ds-table min-w-[600px]">
            <thead>
              <tr>
                <th>المكوّن</th>
                <th>الحالة</th>
                <th>التفاصيل والملف المرجعي</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">
                  <span className="inline-flex items-center gap-2">
                    <Database className="w-4 h-4" style={{ color: "var(--steel)" }} strokeWidth={1.65} />
                    قاعدة البيانات (Supabase)
                  </span>
                </td>
                <td>
                  <StatusBadge tone="gold" icon={<Clock className="w-3 h-3" />}>
                    جاهز للربط
                  </StatusBadge>
                </td>
                <td className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                  ملف <span className="mono">supabase/schema.sql</span> جاهز مع سياسات RLS. يتطلب متغيرات{" "}
                  <span className="mono">NEXT_PUBLIC_SUPABASE_URL</span> و <span className="mono">SUPABASE_SERVICE_ROLE_KEY</span> للتخزين المركزي.
                </td>
              </tr>
              <tr>
                <td className="font-medium">
                  <span className="inline-flex items-center gap-2">
                    <HardDrive className="w-4 h-4" style={{ color: "var(--steel)" }} strokeWidth={1.65} />
                    تخزين الوثائق (Drive / R2)
                  </span>
                </td>
                <td>
                  <StatusBadge tone="success" icon={<CheckCircle2 className="w-3 h-3" />}>
                    متصل (Drive)
                  </StatusBadge>
                </td>
                <td className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                  جميع الـ {DRIVE_MATERIALS.length} ملف مرتبطة مباشرة بـ Google Drive. يُنصح بتفعيل Cloudflare R2 (<span className="mono">NEXT_PUBLIC_R2_BASE_URL</span>) لتجنب رسوم الباندويدث.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DataPanel>

      {/* Search Intelligence + Issue Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
            <Search className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.7} />
            <h3 className="text-[17px] font-semibold">سجل البحث والبحث الصفري</h3>
          </div>
          {topSearches.length === 0 ? (
            <EmptyState
              icon={<Search className="w-4 h-4" strokeWidth={1.65} />}
              title="لا توجد عمليات بحث مسجلة بعد"
              description="نفّذ أي عملية بحث من الرئيسية أو جرب عبارة غير موجودة لرصدها هنا."
            />
          ) : (
            <DataPanel className="overflow-hidden">
              <table className="ds-table">
                <thead>
                  <tr>
                    <th>عبارة البحث</th>
                    <th>النتيجة</th>
                    <th className="text-center">المرات</th>
                  </tr>
                </thead>
                <tbody>
                  {topSearches.map((s) => (
                    <tr key={s.q}>
                      <td className="font-medium">{s.q}</td>
                      <td>
                        {s.zero ? (
                          <StatusBadge tone="danger" icon={<AlertTriangle className="w-3 h-3" />}>
                            صفر نتائج
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="success" icon={<CheckCircle2 className="w-3 h-3" />}>
                            متوفر
                          </StatusBadge>
                        )}
                      </td>
                      <td className="mono text-center tabular">{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataPanel>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
            <Flag className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.7} />
            <h3 className="text-[17px] font-semibold">بلاغات الأخطاء والملاحظات</h3>
          </div>
          {reports.length === 0 ? (
            <EmptyState
              icon={<Flag className="w-4 h-4" strokeWidth={1.65} />}
              title="لا توجد بلاغات واردة"
              description="يمكن لأي طالب إرسال بلاغ مباشر من داخل عارض الوثائق بدون تسجيل حساب."
            />
          ) : (
            <DataPanel className="divide-y">
              {reports.map((r) => (
                <div key={r.id} className="p-4 space-y-2" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold truncate">{r.title ?? "ملاحظة أرشيفية"}</span>
                    <button
                      type="button"
                      onClick={() => toggleReportStatus(r.id)}
                      className="cursor-pointer"
                      title="اضغط لتغيير حالة البلاغ"
                    >
                      {renderReportStatus(r.status)}
                    </button>
                  </div>
                  <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {r.note}
                  </p>
                </div>
              ))}
            </DataPanel>
          )}
        </div>
      </div>

      {/* Telemetry Event Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.7} />
            <h3 className="text-[17px] font-semibold">سجل الأحداث المباشر</h3>
          </div>
          <StatusBadge tone="neutral" icon={<ShieldCheck className="w-3 h-3" />}>
            بدون PII / IP
          </StatusBadge>
        </div>

        <DataPanel className="overflow-hidden">
          {events.length === 0 ? (
            <div className="p-8 text-center text-[13px]" style={{ color: "var(--text-muted)" }}>
              ابدأ بتصفح الصفحات لظهور الأحداث لحظياً.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="ds-table min-w-[600px]">
                <thead>
                  <tr>
                    <th>الحدث</th>
                    <th>المعرّف</th>
                    <th>الجهاز</th>
                    <th>الزائر (مجهول)</th>
                    <th className="text-end">الوقت</th>
                  </tr>
                </thead>
                <tbody>
                  {events.slice(0, 40).map((e) => (
                    <tr key={e.id}>
                      <td>
                        <span className="mono text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>
                          {e.event_type}
                        </span>
                      </td>
                      <td className="mono text-[12px] max-w-[240px] truncate" style={{ color: "var(--text-secondary)" }}>
                        {e.entity_id}
                      </td>
                      <td style={{ color: "var(--text-muted)" }}>
                        {e.device === "mobile" ? "موبايل" : "ديسكتوب"}
                      </td>
                      <td className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                        {e.visitor_id.slice(0, 9)}
                      </td>
                      <td className="mono text-[12px] text-end" style={{ color: "var(--text-muted)" }}>
                        {new Date(e.created_at).toLocaleTimeString("ar-EG", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataPanel>
      </div>
    </div>
  );
}
