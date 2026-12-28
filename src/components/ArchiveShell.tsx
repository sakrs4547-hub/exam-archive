"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import { Command } from "cmdk";
import {
  Search,
  Sun,
  Moon,
  Menu,
  X,
  CheckSquare,
  Square,
  Zap,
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
import { OverviewView } from "./OverviewView";
import { ArchiveVaultView } from "./ArchiveVaultView";
import { AnalyticsStudioView } from "./AnalyticsStudioView";
import { SubjectDossiersView } from "./SubjectDossiersView";
import { StudyHubView } from "./StudyHubView";
import { AdminOpsView } from "./AdminOpsView";
import { AdminAuthGate } from "./AdminAuthGate";
import { EvidenceViewerModal, type EvidenceTarget } from "./EvidenceViewerModal";

export type TabId =
  | "overview"
  | "archive"
  | "topics"
  | "analytics"
  | "study"
  | "admin";

const NAV_ITEMS: { id: TabId; label: string; count?: string }[] = [
  { id: "overview", label: "الصفحة الأولى" },
  { id: "archive", label: "الأرشيف", count: String(DRIVE_MATERIALS.length) },
  { id: "topics", label: "المواد", count: "10" },
  { id: "analytics", label: "التحليلات" },
  { id: "study", label: "ذاكر" },
  { id: "admin", label: "الإدارة" },
];

const CRAM_KEY = "archive_exam_night_checked_v1";
const THEME_KEY = "archive_theme_v3";

export function ArchiveShell({ initialTab = "overview" }: { initialTab?: TabId }) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [examNight, setExamNight] = useState(false);
  const [cramDone, setCramDone] = useState<Record<string, boolean>>({});
  const [selectedSubject, setSelectedSubject] = useState("phy1");
  const [studyMode, setStudyMode] = useState<"plan" | "flash" | "top20" | "mock">("plan");
  const [vaultQuery, setVaultQuery] = useState("");
  const [evidence, setEvidence] = useState<EvidenceTarget | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdSearch, setCmdSearch] = useState("");
  const [liveCount, setLiveCount] = useState(0);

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
    try {
      const savedCram = localStorage.getItem(CRAM_KEY);
      if (savedCram) setCramDone(JSON.parse(savedCram));
    } catch {
      // ignore
    }

    const syncCounts = () => setLiveCount(getLocalTelemetry().length);
    syncCounts();
    trackEvent("page_view", "tab", initialTab);

    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileNavOpen(false);
        setEvidence(null);
      }
    };

    window.addEventListener("archive-telemetry-updated", syncCounts);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("archive-telemetry-updated", syncCounts);
      window.removeEventListener("keydown", onKey);
    };
  }, [initialTab]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  };

  const switchTab = (next: TabId) => {
    setTab(next);
    setMobileNavOpen(false);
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Top Archival Folio Strip (Classic Publishing Header) */}
        <div
          className="border-b text-[12px] no-print"
          style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-9 flex items-center justify-between gap-4">
            <span className="truncate">
              <strong style={{ color: "var(--text-primary)" }}>الإصدار ٢٠٢٦</strong>
              <span className="mx-2 opacity-40">|</span>
              {ARCHIVE_META.institution}
            </span>
            <span className="hidden sm:flex items-center gap-3 shrink-0 mono text-[11px]">
              <span>2019 — 2026</span>
              <span className="opacity-40">·</span>
              <span>دخول مفتوح بدون تسجيل</span>
            </span>
          </div>
        </div>

        {/* Sticky Editorial Masthead + Navigation */}
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-md no-print"
          style={{
            background: "color-mix(in srgb, var(--bg-canvas) 92%, transparent)",
            borderColor: "var(--border-strong)",
          }}
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            {/* Brand Wordmark */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 -ms-1.5 cursor-pointer"
                aria-label="فتح القائمة"
              >
                <Menu className="w-5 h-5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => switchTab("overview")}
                className="text-start cursor-pointer group"
              >
                <span className="font-display text-[24px] sm:text-[26px] font-bold tracking-tight leading-none block">
                  المَرصَد
                </span>
              </button>
            </div>

            {/* Clean Inline Editorial Navigation */}
            <nav
              aria-label="التنقل الرئيسي"
              className="hidden lg:flex items-center gap-7 text-[14px]"
            >
              {NAV_ITEMS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className="relative py-5 transition-colors cursor-pointer whitespace-nowrap inline-flex items-baseline gap-1.5"
                    style={{
                      color: active ? "var(--text-primary)" : "var(--text-muted)",
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span>{item.label}</span>
                    {item.count && (
                      <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {item.count}
                      </span>
                    )}
                    {item.id === "admin" && liveCount > 0 && (
                      <span className="mono text-[11px]" style={{ color: "var(--gold-deep)" }}>
                        ({liveCount})
                      </span>
                    )}
                    {active && (
                      <motion.span
                        layoutId="editorial-nav-underline"
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute bottom-0 start-0 end-0 h-[2px]"
                        style={{ background: "var(--text-primary)" }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Minimal Utilities */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] cursor-pointer transition-colors hover:opacity-75"
                style={{ color: "var(--text-secondary)" }}
                aria-label="بحث شامل"
              >
                <Search className="w-4 h-4" strokeWidth={1.65} />
                <span className="hidden sm:inline mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                  ⌘K
                </span>
              </button>

              <span className="h-4 w-px" style={{ background: "var(--border-strong)" }} aria-hidden="true" />

              <button
                type="button"
                onClick={() => openExamNight()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium cursor-pointer transition-colors"
                style={{
                  color: examNight ? "var(--danger)" : "var(--text-primary)",
                }}
                aria-pressed={examNight}
              >
                <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">ليلة الامتحان</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-1.5 cursor-pointer transition-opacity hover:opacity-70"
                aria-label={theme === "light" ? "التبديل إلى الوضع الداكن" : "التبديل إلى الوضع الفاتح"}
              >
                {theme === "light" ? (
                  <Moon className="w-4 h-4" strokeWidth={1.65} />
                ) : (
                  <Sun className="w-4 h-4" strokeWidth={1.65} />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 lg:hidden flex"
              style={{ background: "rgba(10,18,28,0.5)" }}
              onClick={() => setMobileNavOpen(false)}
            >
              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-[270px] max-w-[85vw] h-full p-6 flex flex-col justify-between border-e"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "var(--shadow-drawer)",
                }}
              >
                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--border)" }}>
                    <span className="font-display text-[22px] font-bold">المَرصَد</span>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className="p-1 cursor-pointer"
                      aria-label="إغلاق القائمة"
                    >
                      <X className="w-5 h-5" strokeWidth={1.6} />
                    </button>
                  </div>
                  <nav className="space-y-1">
                    {NAV_ITEMS.map((item) => {
                      const active = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => switchTab(item.id)}
                          className="w-full py-3 border-b flex items-center justify-between text-[15px] cursor-pointer"
                          style={{
                            borderColor: "var(--border)",
                            color: active ? "var(--text-primary)" : "var(--text-muted)",
                            fontWeight: active ? 600 : 400,
                          }}
                        >
                          <span>{item.label}</span>
                          {item.count && <span className="mono text-[12px]">{item.count}</span>}
                        </button>
                      );
                    })}
                  </nav>
                </div>
                <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                  72 امتحاناً · 10 مواد · 67 وثيقة
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Exam-Night 80/20 Inline Sheet */}
        <AnimatePresence>
          {examNight && (
            <motion.section
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-b no-print"
              style={{ background: "var(--bg-surface)", borderColor: "var(--border-strong)" }}
            >
              <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[24px] font-bold">
                      ورقة ليلة الامتحان (قاعدة 80/20)
                    </h2>
                    <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                      مأخوذة مباشرة من صفحة 51 بالتقرير — علاماتك تتحفظ على جهازك من غير تسجيل.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[13px]">
                    <span className="mono font-semibold tabular">
                      {cramCompletedCount} / {EXAM_NIGHT_PLAN_10.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExamNight(false)}
                      className="underline underline-offset-4 cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      طي الورقة
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
                  {EXAM_NIGHT_PLAN_10.map((item) => {
                    const checked = !!cramDone[item.subjectId];
                    return (
                      <div
                        key={item.subjectId}
                        className="py-3 border-t flex items-start gap-3"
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
                            <Square className="w-4 h-4" style={{ color: "var(--text-muted)" }} strokeWidth={1.5} />
                          )}
                        </button>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSubject(item.subjectId);
                                switchTab("topics");
                              }}
                              className={cn(
                                "text-[14px] font-semibold hover:underline cursor-pointer",
                                checked && "line-through opacity-60"
                              )}
                            >
                              {item.name}
                            </button>
                            <span className="mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                              {item.code} · {item.yieldScore}%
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
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Main Content — Full width editorial canvas so Overview can break into full-bleed Midnight Navy bands */}
        <main className="flex-1 w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === "overview" ? (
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
              ) : (
                <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 sm:py-10">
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
                  {tab === "admin" && (
                    <AdminAuthGate>
                      <AdminOpsView />
                    </AdminAuthGate>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet Archival Colophon Footer */}
        <footer className="border-t mt-12 no-print" style={{ borderColor: "var(--border-strong)" }}>
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-baseline justify-between gap-4 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
            <div className="space-y-1">
              <div className="font-display text-[19px] font-bold" style={{ color: "var(--text-primary)" }}>
                المَرصَد الأكاديمي
              </div>
              <p>
                أرشيف مستقل لطلاب {ARCHIVE_META.institution} — جميع الأرقام موثّقة من أوراق الامتحانات الأصلية والتقرير التحليلي (55 صفحة).
              </p>
            </div>
            <div className="mono text-[11px] flex flex-wrap items-center gap-4">
              <button type="button" onClick={() => switchTab("archive")} className="hover:underline cursor-pointer">
                ARCHIVE (67)
              </button>
              <button type="button" onClick={() => switchTab("analytics")} className="hover:underline cursor-pointer">
                ANALYTICS
              </button>
              <button type="button" onClick={() => switchTab("admin")} className="hover:underline cursor-pointer">
                ADMIN
              </button>
              <span>DEC 2026</span>
            </div>
          </div>
        </footer>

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
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl rounded-[6px] border overflow-hidden"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "var(--shadow-popover)",
                }}
              >
                <Command label="البحث الشامل">
                  <div className="flex items-center gap-2.5 px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
                    <Search className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} strokeWidth={1.65} />
                    <Command.Input
                      autoFocus
                      value={cmdSearch}
                      onValueChange={setCmdSearch}
                      placeholder="ابحث عن مادة، سؤال، كود، أو ملف PDF…"
                      className="w-full bg-transparent outline-none text-[14px]"
                      style={{ color: "var(--text-primary)" }}
                    />
                    <button
                      type="button"
                      onClick={() => setCmdOpen(false)}
                      className="p-1 cursor-pointer"
                      aria-label="إغلاق"
                    >
                      <X className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                  </div>
                  <Command.List className="max-h-96 overflow-y-auto p-2 space-y-2 text-[13px]">
                    <Command.Empty className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
                      لا توجد نتائج مطابقة.
                    </Command.Empty>
                    <Command.Group heading="المواد الدراسية" className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
                      {SUBJECTS.map((s) => (
                        <Command.Item
                          key={s.id}
                          value={`${s.nameAr} ${s.nameEn} ${s.code} ${s.oldCode ?? ""}`}
                          onSelect={() => {
                            setSelectedSubject(s.id);
                            switchTab("topics");
                            setCmdOpen(false);
                          }}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
                        >
                          <span className="font-medium">{s.nameAr}</span>
                          <span className="mono text-[11.5px]" style={{ color: "var(--text-muted)" }}>{s.code}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                    <Command.Group heading="الأفكار والموضوعات" className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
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
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
                          >
                            <span className="truncate font-medium">{t.title}</span>
                            <span className="mono text-[11px] shrink-0" style={{ color: "var(--text-muted)" }}>
                              {s?.nameAr} · {t.count}/{t.outOf}
                            </span>
                          </Command.Item>
                        );
                      })}
                    </Command.Group>
                    <Command.Group heading="الوثائق الأصلية" className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
                      {DRIVE_MATERIALS.map((m) => (
                        <Command.Item
                          key={m.id}
                          value={`${m.title} ${m.originalName} ${m.catalogCode} ${m.folder}`}
                          onSelect={() => {
                            openMaterialEvidence(m, 1);
                            setCmdOpen(false);
                          }}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] cursor-pointer data-[selected=true]:bg-[var(--bg-subtle)]"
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
