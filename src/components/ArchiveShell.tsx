"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import { Command } from "cmdk";
import {
  LayoutDashboard,
  Library,
  BookOpen,
  BarChart3,
  GraduationCap,
  ShieldCheck,
  Search,
  Bell,
  Sun,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Menu,
  X,
  CheckSquare,
  Square,
  BookmarkCheck,
  ChevronLeft,
  Zap,
  User,
} from "lucide-react";
import {
  ALL_TOPICS,
  ARCHIVE_META,
  DRIVE_MATERIALS,
  EXAM_NIGHT_PLAN_10,
  SUBJECTS,
} from "@/data/analysis-data";
import type { DriveMaterial, RecurringTopic, SubjectProfile } from "@/lib/schema";
import { cn, getMaterialTypeMeta } from "@/lib/utils";
import { getLocalTelemetry, trackEvent } from "@/lib/telemetry";
import { StatusBadge } from "./ui/Primitives";
import { OverviewView } from "./OverviewView";
import { ArchiveVaultView } from "./ArchiveVaultView";
import { AnalyticsStudioView } from "./AnalyticsStudioView";
import { SubjectDossiersView } from "./SubjectDossiersView";
import { StudyHubView } from "./StudyHubView";
import { AdminOpsView } from "./AdminOpsView";
import { EvidenceViewerModal, type EvidenceTarget } from "./EvidenceViewerModal";

export type TabId =
  | "overview"
  | "archive"
  | "topics"
  | "analytics"
  | "study"
  | "admin";

interface NavGroup {
  title: string;
  items: { id: TabId; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; badge?: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "المرصد",
    items: [
      { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    ],
  },
  {
    title: "المكتبة والأبحاث",
    items: [
      { id: "archive", label: "أرشيف الوثائق", icon: Library, badge: String(DRIVE_MATERIALS.length) },
      { id: "topics", label: "ملفات المواد", icon: BookOpen, badge: "10" },
    ],
  },
  {
    title: "الاستخبارات والمذاكرة",
    items: [
      { id: "analytics", label: "استوديو التحليلات", icon: BarChart3 },
      { id: "study", label: "مركز المذاكرة", icon: GraduationCap },
    ],
  },
  {
    title: "العمليات",
    items: [
      { id: "admin", label: "لوحة الإدارة", icon: ShieldCheck },
    ],
  },
];

const TAB_LABELS: Record<TabId, string> = {
  overview: "نظرة عامة",
  archive: "أرشيف الوثائق",
  topics: "ملفات المواد",
  analytics: "استوديو التحليلات",
  study: "مركز المذاكرة",
  admin: "لوحة الإدارة",
};

const CRAM_KEY = "archive_exam_night_checked_v1";
const THEME_KEY = "archive_theme_v2";
const SIDEBAR_KEY = "archive_sidebar_collapsed_v1";
const REPORT_LOCAL_KEY = "archive_issue_reports_v1";

export function ArchiveShell({ initialTab = "overview" }: { initialTab?: TabId }) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [examNight, setExamNight] = useState(false);
  const [cramDone, setCramDone] = useState<Record<string, boolean>>({});
  const [selectedSubject, setSelectedSubject] = useState("phy1");
  const [studyMode, setStudyMode] = useState<"plan" | "flash" | "top20">("plan");
  const [vaultQuery, setVaultQuery] = useState("");
  const [evidence, setEvidence] = useState<EvidenceTarget | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdSearch, setCmdSearch] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [liveCount, setLiveCount] = useState(0);
  const [reportCount, setReportCount] = useState(0);

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
    if (localStorage.getItem(SIDEBAR_KEY) === "1") setCollapsed(true);
    try {
      const savedCram = localStorage.getItem(CRAM_KEY);
      if (savedCram) setCramDone(JSON.parse(savedCram));
    } catch {
      // ignore
    }

    const syncCounts = () => {
      setLiveCount(getLocalTelemetry().length);
      try {
        const raw = localStorage.getItem(REPORT_LOCAL_KEY);
        const list = raw ? (JSON.parse(raw) as { status?: string }[]) : [];
        setReportCount(list.filter((r) => r.status !== "resolved").length);
      } catch {
        setReportCount(0);
      }
    };

    syncCounts();
    trackEvent("page_view", "tab", initialTab);

    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
        setMobileNavOpen(false);
        setEvidence(null);
      }
    };

    window.addEventListener("archive-telemetry-updated", syncCounts);
    window.addEventListener("archive-reports-updated", syncCounts);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("archive-telemetry-updated", syncCounts);
      window.removeEventListener("archive-reports-updated", syncCounts);
      window.removeEventListener("keydown", onKey);
    };
  }, [initialTab]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  };

  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
  };

  const switchTab = (next: TabId) => {
    setTab(next);
    setMobileNavOpen(false);
    setNotifOpen(false);
    trackEvent("page_view", "tab", next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openExamNight = (force?: boolean) => {
    const next = typeof force === "boolean" ? force : !examNight;
    setExamNight(next);
    if (next) trackEvent("mode_exam_night", "tool", "exam_night_80_20");
  };

  const toggleCramItem = (id: string) => {
    const next = { ...cramDone, [id]: !cramDone[id] };
    setCramDone(next);
    localStorage.setItem(CRAM_KEY, JSON.stringify(next));
  };

  const cramCompletedCount = EXAM_NIGHT_PLAN_10.filter((x) => cramDone[x.subjectId]).length;

  const openMaterialEvidence = (material: DriveMaterial, page = 1) => {
    setEvidence({ kind: "material", material, page });
    trackEvent("file_open", "material", material.id, { title: material.title, page });
  };

  const openTopicEvidence = (topic: RecurringTopic, subject: SubjectProfile) => {
    setEvidence({ kind: "topic", topic, subject, page: topic.analysisPage });
    trackEvent("file_open", "topic", topic.id, { subject: subject.id, page: topic.analysisPage });
  };

  const handleQuickSearch = (query: string) => {
    const q = query.trim();
    if (!q) return;
    const ql = q.toLowerCase();
    const matMatches = DRIVE_MATERIALS.filter((m) =>
      `${m.title} ${m.originalName} ${m.catalogCode} ${m.folder}`.toLowerCase().includes(ql)
    );
    const topicMatches = ALL_TOPICS.filter((t) =>
      `${t.title} ${t.note ?? ""} ${t.samplePrompt ?? ""}`.toLowerCase().includes(ql)
    );
    const total = matMatches.length + topicMatches.length;

    trackEvent(total === 0 ? "search_zero" : "search", "tool", q, {
      query: q,
      result_count: total,
    });

    if (total === 0) {
      setVaultQuery(q);
      setTab("archive");
      return;
    }

    if (topicMatches.length > 0 && matMatches.length === 0) {
      const t = topicMatches[0];
      const s = SUBJECTS.find((x) => x.id === t.subjectId);
      if (s) {
        openTopicEvidence(t, s);
        return;
      }
    }

    setCmdSearch(q);
    setCmdOpen(true);
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div
          className={cn(
            "h-14 flex items-center border-b shrink-0",
            isNarrow ? "justify-center px-2" : "justify-between px-4"
          )}
          style={{ borderColor: "var(--sidebar-border)" }}
        >
          <button
            type="button"
            onClick={() => switchTab("overview")}
            className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer"
            aria-label="العودة إلى نظرة عامة"
          >
            <span
              className="w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 border"
              style={{
                borderColor: "var(--gold)",
                background: "rgba(185, 154, 98, 0.14)",
                color: "var(--gold)",
              }}
            >
              <BookmarkCheck className="w-4 h-4" strokeWidth={1.75} />
            </span>
            {!isNarrow && (
              <div className="min-w-0">
                <div
                  className="text-[14px] font-semibold tracking-tight truncate leading-tight"
                  style={{ color: "var(--sidebar-ink)" }}
                >
                  {ARCHIVE_META.platformName}
                </div>
                <div
                  className="mono text-[11px] truncate"
                  style={{ color: "var(--sidebar-muted)" }}
                >
                  HIET · ARCHIVE
                </div>
              </div>
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="p-1.5 rounded-[6px] cursor-pointer"
              style={{ color: "var(--sidebar-muted)" }}
              aria-label="إغلاق القائمة"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5" aria-label="التنقل الرئيسي">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isNarrow && (
                <div
                  className="px-2.5 pb-1 text-[11px] font-medium tracking-wide"
                  style={{ color: "var(--sidebar-muted)" }}
                >
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    title={isNarrow ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "w-full flex items-center rounded-[6px] transition-colors relative cursor-pointer text-[13.5px]",
                      isNarrow ? "justify-center p-2.5" : "justify-between px-2.5 py-2 gap-2.5"
                    )}
                    style={{
                      background: active ? "var(--bg-sidebar-active)" : "transparent",
                      color: active ? "var(--sidebar-ink)" : "var(--sidebar-muted)",
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {active && (
                      <span
                        className="absolute top-1.5 bottom-1.5 end-0 w-[3px] rounded-full"
                        style={{ background: "var(--gold)" }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className="w-[17px] h-[17px] shrink-0"
                        strokeWidth={1.65}
                      />
                      {!isNarrow && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isNarrow && item.badge && (
                      <span
                        className="mono text-[11px] px-1.5 py-0.5 rounded-[4px]"
                        style={{
                          background: "rgba(255,255,255,0.06)",
                          color: "var(--sidebar-muted)",
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                    {!isNarrow && item.id === "admin" && liveCount > 0 && (
                      <span
                        className="mono text-[11px] px-1.5 py-0.5 rounded-[4px]"
                        style={{
                          background: "rgba(185,154,98,0.18)",
                          color: "var(--gold)",
                        }}
                      >
                        {liveCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Archive Coverage + Collapse */}
        <div
          className="p-3 border-t space-y-3 shrink-0"
          style={{ borderColor: "var(--sidebar-border)" }}
        >
          {!isNarrow && (
            <div className="space-y-1.5 px-1">
              <div className="flex items-center justify-between text-[11px]">
                <span style={{ color: "var(--sidebar-muted)" }}>تغطية الأرشيف</span>
                <span className="mono" style={{ color: "var(--sidebar-ink)" }}>
                  72 / 72
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full overflow-hidden"
                style={{ background: "rgba(255,255,255,0.08)" }}
              >
                <div className="h-full rounded-full" style={{ width: "100%", background: "var(--gold)" }} />
              </div>
              <div className="text-[11px]" style={{ color: "var(--sidebar-muted)" }}>
                10 مواد · 67 وثيقة مفهرسة
              </div>
            </div>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "توسيع الشريط الجانبي" : "طي الشريط الجانبي"}
              className={cn(
                "w-full flex items-center rounded-[6px] py-2 text-[12px] transition-colors cursor-pointer",
                isNarrow ? "justify-center px-2" : "justify-between px-2.5"
              )}
              style={{
                background: "rgba(255,255,255,0.04)",
                color: "var(--sidebar-muted)",
              }}
            >
              {!isNarrow && <span>طي القائمة</span>}
              {collapsed ? (
                <PanelRightOpen className="w-4 h-4" strokeWidth={1.65} />
              ) : (
                <PanelRightClose className="w-4 h-4" strokeWidth={1.65} />
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Desktop Collapsible RTL Sidebar (Right side in RTL) */}
        <aside
          className="hidden lg:block shrink-0 sticky top-0 h-screen border-e transition-[width] duration-200 ease-out no-print"
          style={{
            width: collapsed ? "68px" : "248px",
            background: "var(--bg-sidebar)",
            borderColor: "var(--sidebar-border)",
          }}
        >
          <SidebarContent />
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 lg:hidden flex"
              style={{ background: "rgba(10, 18, 28, 0.55)" }}
              onClick={() => setMobileNavOpen(false)}
            >
              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-[264px] max-w-[85vw] h-full border-e"
                style={{
                  background: "var(--bg-sidebar)",
                  borderColor: "var(--sidebar-border)",
                  boxShadow: "var(--shadow-drawer)",
                }}
              >
                <SidebarContent isMobile />
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Navigation Bar */}
          <header
            className="h-14 sticky top-0 z-30 border-b flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 no-print"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border)",
            }}
          >
            {/* Start: Mobile Menu + Breadcrumbs */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 -ms-1.5 rounded-[6px] ds-btn-ghost cursor-pointer"
                aria-label="فتح قائمة التنقل"
              >
                <Menu className="w-5 h-5" strokeWidth={1.7} />
              </button>

              <nav aria-label="مسار التنقل" className="flex items-center gap-1.5 text-[13px] min-w-0">
                <span className="hidden sm:inline" style={{ color: "var(--text-muted)" }}>
                  الأرشيف الأكاديمي
                </span>
                <ChevronLeft
                  className="hidden sm:inline w-3.5 h-3.5 shrink-0"
                  style={{ color: "var(--text-muted)" }}
                />
                <span className="font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                  {TAB_LABELS[tab]}
                </span>
              </nav>
            </div>

            {/* Center: Global Search Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center justify-between gap-3 w-full max-w-sm px-3 py-1.5 rounded-[6px] border text-[13px] cursor-pointer transition-colors"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
                color: "var(--text-muted)",
              }}
              aria-label="فتح البحث الشامل"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0" strokeWidth={1.65} />
                <span>ابحث في المواد والوثائق والأفكار…</span>
              </span>
              <kbd
                className="mono text-[11px] px-1.5 py-0.5 rounded-[4px] border shrink-0"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border)",
                  color: "var(--text-muted)",
                }}
              >
                Ctrl+K
              </kbd>
            </button>

            {/* End: Actions */}
            <div className="flex items-center gap-1.5 shrink-0 relative">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="md:hidden p-2 rounded-[6px] ds-btn-ghost cursor-pointer"
                aria-label="بحث شامل"
              >
                <Search className="w-[18px] h-[18px]" strokeWidth={1.65} />
              </button>

              <button
                type="button"
                onClick={() => openExamNight()}
                className="px-2.5 py-1.5 rounded-[6px] border text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  background: examNight ? "var(--action)" : "var(--bg-surface)",
                  borderColor: examNight ? "var(--action)" : "var(--border-strong)",
                  color: examNight ? "var(--text-on-action)" : "var(--text-primary)",
                }}
                aria-pressed={examNight}
              >
                <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">ليلة الامتحان</span>
              </button>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="p-2 rounded-[6px] ds-btn-ghost relative cursor-pointer"
                  aria-label="التنبيهات"
                  aria-expanded={notifOpen}
                >
                  <Bell className="w-[18px] h-[18px]" strokeWidth={1.65} />
                  {reportCount > 0 && (
                    <span
                      className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full"
                      style={{ background: "var(--danger)" }}
                      aria-hidden="true"
                    />
                  )}
                </button>

                {notifOpen && (
                  <div
                    className="absolute end-0 mt-2 w-80 max-w-[90vw] rounded-[8px] border p-4 space-y-3 z-50"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                      boxShadow: "var(--shadow-popover)",
                    }}
                  >
                    <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: "var(--border)" }}>
                      <span className="text-[13px] font-semibold">سجل التحديثات</span>
                      <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {reportCount} بلاغ مفتوح
                      </span>
                    </div>
                    <ul className="space-y-2.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      <li className="space-y-0.5">
                        <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                          تحديث التقرير التحليلي (55 ص)
                        </div>
                        <p style={{ color: "var(--text-muted)" }}>
                          تم دمج ملحق امتحانات 2019 وتوثيق 72 امتحاناً عبر 10 مواد.
                        </p>
                      </li>
                      <li className="space-y-0.5">
                        <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                          ملاحظة مجلد السكاشن
                        </div>
                        <p style={{ color: "var(--text-muted)" }}>
                          مجلد 04-السكاشن فارغ حالياً؛ سكاشن الميكانيكا موجودة داخل مجلد Mechanics.
                        </p>
                      </li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => switchTab("admin")}
                      className="w-full py-1.5 text-[12px] font-medium ds-btn-secondary cursor-pointer"
                    >
                      فتح سجل العمليات
                    </button>
                  </div>
                )}
              </div>

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-[6px] ds-btn-ghost cursor-pointer"
                aria-label={theme === "light" ? "التبديل إلى الوضع الداكن" : "التبديل إلى الوضع الفاتح"}
                title={theme === "light" ? "Midnight Navy" : "Warm Ivory"}
              >
                {theme === "light" ? (
                  <Moon className="w-[18px] h-[18px]" strokeWidth={1.65} />
                ) : (
                  <Sun className="w-[18px] h-[18px]" strokeWidth={1.65} />
                )}
              </button>

              {/* Access badge / Menu */}
              <button
                type="button"
                onClick={() => switchTab("admin")}
                className="hidden sm:inline-flex items-center gap-1.5 ps-2 pe-2.5 py-1 rounded-[6px] border text-[12px] cursor-pointer"
                style={{
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border)",
                  color: "var(--text-secondary)",
                }}
                aria-label="دخول مفتوح للطلاب — فتح لوحة الإدارة"
              >
                <User className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>دخول مفتوح</span>
              </button>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            {/* Exam-Night 80/20 Focus Drawer */}
            <AnimatePresence>
              {examNight && (
                <motion.section
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-[8px] border border-s-[3px] p-5 space-y-4 no-print"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                    borderInlineStartColor: "var(--gold)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: "var(--border)" }}>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone="gold" icon={<Zap className="w-3 h-3" />}>
                          وضع ليلة الامتحان — قاعدة 80/20
                        </StatusBadge>
                        <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                          مرجع: صفحة 51 من التقرير التحليلي · محفوظ محلياً بدون تسجيل
                        </span>
                      </div>
                      <h2 className="text-[18px] font-semibold">
                        خطة المراجعة السريعة للمواد العشرة
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="mono text-[13px] font-semibold tabular" style={{ color: "var(--text-primary)" }}>
                        {cramCompletedCount} / {EXAM_NIGHT_PLAN_10.length} مكتمل
                      </span>
                      <button
                        type="button"
                        onClick={() => setExamNight(false)}
                        className="px-3 py-1.5 text-[12px] font-medium ds-btn-secondary cursor-pointer"
                      >
                        إغلاق
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 gap-x-6 gap-y-2">
                    {EXAM_NIGHT_PLAN_10.map((item) => {
                      const checked = !!cramDone[item.subjectId];
                      return (
                        <div
                          key={item.subjectId}
                          className="flex items-start gap-3 py-2.5 border-b"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <button
                            type="button"
                            onClick={() => toggleCramItem(item.subjectId)}
                            className="mt-0.5 shrink-0 cursor-pointer"
                            aria-label={`تمت مراجعة ${item.name}`}
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4" style={{ color: "var(--success)" }} strokeWidth={1.75} />
                            ) : (
                              <Square className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.6} />
                            )}
                          </button>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSubject(item.subjectId);
                                  switchTab("topics");
                                }}
                                className={cn(
                                  "text-[14px] font-semibold hover:underline cursor-pointer",
                                  checked && "line-through opacity-65"
                                )}
                              >
                                {item.name}{" "}
                                <span className="mono text-[12px] font-normal" style={{ color: "var(--text-muted)" }}>
                                  {item.code}
                                </span>
                              </button>
                              <span className="mono text-[12px]" style={{ color: "var(--gold-deep)" }}>
                                {item.yieldScore}%
                              </span>
                            </div>
                            <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                              {item.focus}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            {/* Page Content Transition */}
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {tab === "overview" && (
                  <OverviewView
                    onNavigateTab={switchTab}
                    onSelectSubject={(id) => {
                      setSelectedSubject(id);
                      switchTab("topics");
                    }}
                    onOpenStudy={(m) => {
                      setStudyMode(m);
                      switchTab("study");
                    }}
                    onOpenExamNight={() => openExamNight(true)}
                    onOpenTopicEvidence={openTopicEvidence}
                    onOpenMaterialEvidence={openMaterialEvidence}
                    onQuickSearch={handleQuickSearch}
                  />
                )}
                {tab === "study" && (
                  <StudyHubView
                    initialMode={studyMode}
                    onOpenTopicEvidence={openTopicEvidence}
                    onSelectSubject={(id) => {
                      setSelectedSubject(id);
                      switchTab("topics");
                    }}
                  />
                )}
                {tab === "archive" && (
                  <ArchiveVaultView
                    onOpenMaterial={openMaterialEvidence}
                    initialQuery={vaultQuery}
                  />
                )}
                {tab === "analytics" && (
                  <AnalyticsStudioView
                    onSelectSubject={(id) => {
                      setSelectedSubject(id);
                      switchTab("topics");
                    }}
                  />
                )}
                {tab === "topics" && (
                  <SubjectDossiersView
                    selectedSubjectId={selectedSubject}
                    onSelectSubject={(id) => setSelectedSubject(id)}
                    onOpenTopicEvidence={openTopicEvidence}
                    onOpenMaterial={openMaterialEvidence}
                  />
                )}
                {tab === "admin" && <AdminOpsView />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Refined Editorial Footer */}
          <footer
            className="border-t mt-8 no-print"
            style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
          >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
              <span>
                {ARCHIVE_META.platformName} — {ARCHIVE_META.institution} · آخر تحديث: {ARCHIVE_META.updatedAt}
              </span>
              <span className="mono">
                72 EXAMS · 10 SUBJECTS · {DRIVE_MATERIALS.length} DOCUMENTS
              </span>
            </div>
          </footer>
        </div>

        {/* Document & Evidence Viewer */}
        <EvidenceViewerModal
          target={evidence}
          onClose={() => setEvidence(null)}
          onJumpToMaterial={openMaterialEvidence}
          analysisMaster={analysisMaster}
        />

        {/* cmdk Global Command Palette */}
        <AnimatePresence>
          {cmdOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
              style={{ background: "rgba(10, 18, 28, 0.56)" }}
              onClick={() => setCmdOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl rounded-[8px] border overflow-hidden"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "var(--shadow-popover)",
                }}
              >
                <Command label="البحث الشامل في الأرشيف">
                  <div
                    className="flex items-center gap-2.5 px-4 py-3 border-b"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <Search className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} strokeWidth={1.7} />
                    <Command.Input
                      autoFocus
                      value={cmdSearch}
                      onValueChange={setCmdSearch}
                      placeholder="ابحث عن مادة، كود مقرر، فكرة امتحانية، أو ملف PDF…"
                      className="w-full bg-transparent outline-none text-[14px]"
                      style={{ color: "var(--text-primary)" }}
                    />
                    <button
                      type="button"
                      onClick={() => setCmdOpen(false)}
                      className="p-1 rounded-[4px] ds-btn-ghost cursor-pointer"
                      aria-label="إغلاق البحث"
                    >
                      <X className="w-4 h-4" strokeWidth={1.7} />
                    </button>
                  </div>

                  <Command.List className="max-h-96 overflow-y-auto p-2 space-y-2 text-[13px]">
                    <Command.Empty className="py-8 text-center text-[13px]" style={{ color: "var(--text-muted)" }}>
                      لا توجد نتائج مطابقة لهذا البحث.
                    </Command.Empty>

                    <Command.Group heading="المواد الدراسية" className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                      {SUBJECTS.map((s) => (
                        <Command.Item
                          key={s.id}
                          value={`${s.nameAr} ${s.nameEn} ${s.code} ${s.oldCode ?? ""} ${s.examiners}`}
                          onSelect={() => {
                            setSelectedSubject(s.id);
                            switchTab("topics");
                            setCmdOpen(false);
                          }}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <span className="font-medium">{s.nameAr}</span>
                          <span className="mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                            {s.code}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>

                    <Command.Group heading="الأفكار والموضوعات" className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                      {ALL_TOPICS.map((t) => {
                        const s = SUBJECTS.find((x) => x.id === t.subjectId);
                        return (
                          <Command.Item
                            key={t.id}
                            value={`${t.title} ${t.note ?? ""} ${t.samplePrompt ?? ""} ${s?.nameAr ?? ""}`}
                            onSelect={() => {
                              if (s) openTopicEvidence(t, s);
                              setCmdOpen(false);
                            }}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
                            style={{ color: "var(--text-primary)" }}
                          >
                            <span className="truncate font-medium">{t.title}</span>
                            <span className="mono text-[11px] shrink-0" style={{ color: "var(--text-muted)" }}>
                              {s?.nameAr} · {t.count}/{t.outOf}
                            </span>
                          </Command.Item>
                        );
                      })}
                    </Command.Group>

                    <Command.Group heading="الوثائق المفهرسة (Drive)" className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                      {DRIVE_MATERIALS.map((m) => (
                        <Command.Item
                          key={m.id}
                          value={`${m.title} ${m.originalName} ${m.catalogCode} ${m.folder}`}
                          onSelect={() => {
                            openMaterialEvidence(m, 1);
                            setCmdOpen(false);
                          }}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <span className="truncate font-medium">{m.title}</span>
                          <span className="text-[11px] shrink-0" style={{ color: "var(--text-muted)" }}>
                            {getMaterialTypeMeta(m.type).label}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  </Command.List>
                </Command>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
