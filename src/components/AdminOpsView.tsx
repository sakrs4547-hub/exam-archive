"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  Trash2,
  ShieldAlert,
  Search,
  Database,
  HardDrive,
  Flag,
  Activity,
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

  const loadData = () => {
    setEvents(getLocalTelemetry());
    setExcluded(isAdminDevice());
    try {
      const raw = localStorage.getItem(REPORT_LOCAL_KEY);
      setReports(raw ? (JSON.parse(raw) as LocalReport[]) : []);
    } catch {
      setReports([]);
    }
  };

  useEffect(() => {
    loadData();
    const onTel = () => setEvents(getLocalTelemetry());
    const onRep = () => {
      try {
        const raw = localStorage.getItem(REPORT_LOCAL_KEY);
        setReports(raw ? (JSON.parse(raw) as LocalReport[]) : []);
      } catch {
        setReports([]);
      }
    };
    window.addEventListener("archive-telemetry-updated", onTel);
    window.addEventListener("archive-reports-updated", onRep);
    return () => {
      window.removeEventListener("archive-telemetry-updated", onTel);
      window.removeEventListener("archive-reports-updated", onRep);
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
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [events]);

  const deviceSplit = useMemo(() => {
    const mobile = events.filter((e) => e.device === "mobile").length;
    const desktop = events.length - mobile;
    return { mobile, desktop };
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
    toast.success("تم تصدير سجل التفاعلات CSV");
  };

  const toggleReportStatus = (id: string) => {
    const next: LocalReport[] = reports.map((r) => {
      if (r.id !== id) return r;
      const order: LocalReport["status"][] = ["new", "reviewing", "resolved"];
      const idx = (order.indexOf(r.status) + 1) % order.length;
      return { ...r, status: order[idx] };
    });
    setReports(next);
    localStorage.setItem(REPORT_LOCAL_KEY, JSON.stringify(next));
  };

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div
        className="arc-card rounded-2xl p-5 relative overflow-hidden"
        style={{ borderColor: "var(--line-strong)" }}
      >
        <div
          className="h-1 w-full absolute top-0 left-0 right-0"
          style={{
            background:
              "linear-gradient(90deg, var(--brand), var(--c-lecture), var(--c-both))",
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip-brand mono text-xs px-2.5 py-0.5 rounded-full font-bold">
                /ADMIN · PRIVATE OPS
              </span>
              <span className="chip-both text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full inline-block pulse-ring"
                  style={{ background: "var(--c-both)", color: "var(--c-both)" }}
                />
                بث محلي مباشر (Zero-Login Telemetry)
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold">
              غرفة عمليات الأدمن — تحليلات الدفعة والبلاغات
            </h2>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              كل بحث أو فتح ملف أو بحث صفري أو بلاغ خطأ يتم تسجيله هنا بهوية مجهولة (بدون إيميلات أو IP). جاهز للربط المباشر بـ Supabase Auth + RLS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !excluded;
                setAdminDevice(next);
                setExcluded(next);
                toast.success(
                  next
                    ? "تم استبعاد جهازك من الإرسالات البعيدة (is_admin_device=1)"
                    : "تم تفعيل تتبع الجهاز للاختبار"
                );
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{
                background: excluded ? "var(--c-both-bg)" : "var(--bg-surface-2)",
                borderColor: excluded ? "var(--c-both)" : "var(--line)",
                color: excluded ? "var(--c-both)" : "var(--ink)",
              }}
            >
              {excluded ? "✓ جهاز الأدمن مستبعد" : "استبعاد جهازي"}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
            >
              <Download className="w-3.5 h-3.5" /> تصدير CSV
            </button>
            <button
              type="button"
              onClick={() => {
                clearLocalTelemetry();
                setEvents([]);
                toast.info("تم مسح السجل المحلي");
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
            >
              <Trash2 className="w-3.5 h-3.5" /> مسح
            </button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="arc-card rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
            أحداث مسجلة الآن
          </div>
          <div className="text-3xl font-extrabold tabular mt-1" style={{ color: "var(--brand)" }}>
            {events.length}
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
            ديسكتوب: {deviceSplit.desktop} · موبايل: {deviceSplit.mobile}
          </div>
        </div>
        <div className="arc-card rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
            بحث صفري (ناقص!)
          </div>
          <div className="text-3xl font-extrabold tabular mt-1" style={{ color: "var(--c-exam)" }}>
            {zeroSearches.length}
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
            طلبات محتوى مش موجود بالأرشيف
          </div>
        </div>
        <div className="arc-card rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
            بلاغات الدفعة
          </div>
          <div className="text-3xl font-extrabold tabular mt-1" style={{ color: "var(--c-section)" }}>
            {reports.length}
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
            {reports.filter((r) => r.status === "new").length} جديد
          </div>
        </div>
        <div className="arc-card rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
            اكتمال الفهرسة
          </div>
          <div className="text-3xl font-extrabold tabular mt-1" style={{ color: "var(--c-both)" }}>
            {DRIVE_MATERIALS.length}
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
            {ARCHIVE_META.totalAnalyzedExams} امتحان · 9 ملفات ببصمة SHA-256
          </div>
        </div>
      </div>

      {/* Infrastructure Readiness */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="arc-card rounded-2xl p-4 flex items-start gap-3">
          <Database className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "var(--c-lecture)" }} />
          <div className="text-xs space-y-1">
            <div className="font-extrabold">حالة قاعدة البيانات (Supabase)</div>
            <p style={{ color: "var(--ink-muted)" }}>
              ملف المخطط <code className="mono">supabase/schema.sql</code> جاهز مع سياسات RLS الكاملة. لإتاحة الحفظ المركزي لجميع طلاب الدفعة، أضف متغيرات البيئة في <code className="mono">.env.local</code> وVercel: <code className="mono">NEXT_PUBLIC_SUPABASE_URL</code> و <code className="mono">SUPABASE_SERVICE_ROLE_KEY</code>.
            </p>
          </div>
        </div>
        <div className="arc-card rounded-2xl p-4 flex items-start gap-3">
          <HardDrive className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "var(--c-section)" }} />
          <div className="text-xs space-y-1">
            <div className="font-extrabold">حالة ملفات PDF (Google Drive / R2)</div>
            <p style={{ color: "var(--ink-muted)" }}>
              الـ 67 ملف مربوطين حالياً بـ Google Drive مباشرة. لضمان صفر رسوم باندويدث ليلة الامتحان، يمكن نسخ الـ PDFs لاحقاً إلى Cloudflare R2 وتفعيل <code className="mono">NEXT_PUBLIC_R2_BASE_URL</code>.
            </p>
          </div>
        </div>
      </div>

      {/* Searches & Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="arc-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4" style={{ color: "var(--brand)" }} />
            <h3 className="text-sm font-extrabold">أكثر كلمات البحث + البحث الصفري</h3>
          </div>
          {topSearches.length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: "var(--ink-soft)" }}>
              جرّب البحث من الصفحة الرئيسية أو اضغط «جرّب بحث صفري للأدمن» لمشاهدة النتيجة هنا فوراً.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {topSearches.map((s) => (
                <div
                  key={s.q}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border"
                  style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                >
                  <span className="font-bold truncate">{s.q}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {s.zero && (
                      <span className="chip-exam px-2 py-0.5 rounded-full text-[11px] font-bold">
                        صفر نتائج!
                      </span>
                    )}
                    <span className="mono chip-muted px-2 py-0.5 rounded tabular">{s.count}×</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="arc-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4" style={{ color: "var(--c-exam)" }} />
            <h3 className="text-sm font-extrabold">بلاغات الأخطاء من الدفعة</h3>
          </div>
          {reports.length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: "var(--ink-soft)" }}>
              لا توجد بلاغات بعد. افتح أي موضوع أو ملف وأرسل بلاغ تجريبي بدون تسجيل حساب.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border space-y-1.5"
                  style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold truncate">{r.title ?? "بلاغ أرشيفي"}</span>
                    <button
                      type="button"
                      onClick={() => toggleReportStatus(r.id)}
                      className={
                        r.status === "resolved"
                          ? "chip-both px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer"
                          : r.status === "reviewing"
                          ? "chip-section px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer"
                          : "chip-exam px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer"
                      }
                    >
                      {r.status === "new" ? "جديد" : r.status === "reviewing" ? "جاري المراجعة" : "تم الحل"}
                    </button>
                  </div>
                  <p style={{ color: "var(--ink-muted)" }}>{r.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Stream */}
      <div className="arc-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" style={{ color: "var(--c-both)" }} />
            <h3 className="text-sm font-extrabold">شريط البث المباشر للأحداث (Telemetry Stream)</h3>
          </div>
          <span className="chip-muted mono text-[11px] px-2 py-0.5 rounded flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> NO PII / NO IP
          </span>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y text-xs" style={{ borderColor: "var(--line)" }}>
          {events.length === 0 ? (
            <p className="py-6 text-center" style={{ color: "var(--ink-soft)" }}>
              ابدأ بالتصفح لترى الأحداث تُسجل لحظياً.
            </p>
          ) : (
            events.slice(0, 40).map((e) => (
              <div key={e.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="mono chip-brand px-2 py-0.5 rounded text-[11px] font-bold shrink-0">
                    {e.event_type}
                  </span>
                  <span className="truncate font-semibold">{e.entity_id}</span>
                </div>
                <div className="mono text-[11px] flex items-center gap-2 shrink-0" style={{ color: "var(--ink-soft)" }}>
                  <span>{e.device}</span>
                  <span>{e.visitor_id.slice(0, 9)}</span>
                  <span>{new Date(e.created_at).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
