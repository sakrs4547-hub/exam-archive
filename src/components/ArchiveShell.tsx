"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Zap,
  Moon,
  ScrollText,
  BookMarked,
  CheckSquare,
  Square,
  X,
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
import { EvidenceViewerModal, type EvidenceTarget } from "./EvidenceViewerModal";

type TabId = "overview" | "archive" | "analytics" | "topics" | "study" | "admin";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "الرئيسية والمرصد" },
  { id: "topics", label: "المواد (10)" },
  { id: "study", label: "ذاكر" },
  { id: "archive", label: "خزانة الأرشيف" },
  { id: "analytics", label: "استوديو التحليلات" },
  { id: "admin", label: "الأدمن" },
];

const CRAM_KEY = "archive_exam_night_checked_v1";
const THEME_KEY = "archive_theme_v1";

export function ArchiveShell({ initialTab = "overview" }: { initialTab?: TabId }) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [theme, setTheme] = useState<"navy" | "ivory">("navy");
  const [examNight, setExamNight] = useState(false);
  const [cramDone, setCramDone] = useState<Record<string, boolean>>({});
  const [selectedSubject, setSelectedSubject] = useState("phy1");
  const [studyMode, setStudyMode] = useState<"plan" | "flash" | "top20">("plan");
  const [vaultQuery, setVaultQuery] = useState("");
  const [evidence, setEvidence] = useState<EvidenceTarget | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [liveCount, setLiveCount] = useState(0);

  const analysisMaster = useMemo(
    () => DRIVE_MATERIALS.find((m) => m.type === "analysis"),
    []
  );

  // Hydrate theme, exam-night progress, and live event count
  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "ivory" || savedTheme === "navy") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    try {
      const savedCram = localStorage.getItem(CRAM_KEY);
      if (savedCram) setCramDone(JSON.parse(savedCram));
    } catch {
      // ignore
    }
    setLiveCount(getLocalTelemetry().length);
    trackEvent("page_view", "tab", initialTab);

    const onTel = () => setLiveCount(getLocalTelemetry().length);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setEvidence(null);
      }
    };
    window.addEventListener("archive-telemetry-updated", onTel);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("archive-telemetry-updated", onTel);
      window.removeEventListener("keydown", onKey);
    };
  }, [initialTab]);

  useEffect(() => {
    document.body.classList.toggle("exam-night", examNight);
  }, [examNight]);

  const toggleTheme = () => {
    const next = theme === "navy" ? "ivory" : "navy";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  };

  const switchTab = (next: TabId) => {
    setTab(next);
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
  const cramCircumference = 88;
  const cramOffset = cramCircumference * (1 - cramCompletedCount / EXAM_NIGHT_PLAN_10.length);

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
      `${t.title} ${t.note} ${t.samplePrompt ?? ""}`.toLowerCase().includes(ql)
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

    setCmdQuery(q);
    setCmdOpen(true);
  };

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const matchedSubjects = SUBJECTS.filter(
      (s) =>
        !q ||
        `${s.nameAr} ${s.nameEn} ${s.code} ${s.oldCode ?? ""} ${s.examiners}`.toLowerCase().includes(q)
    ).slice(0, 4);
    const matchedTopics = q
      ? ALL_TOPICS.filter((t) =>
          `${t.title} ${t.note} ${t.samplePrompt ?? ""}`.toLowerCase().includes(q)
        ).slice(0, 6)
      : ALL_TOPICS.filter((t) => t.priority === "guaranteed").slice(0, 4);
    const matchedFiles = DRIVE_MATERIALS.filter(
      (m) =>
        !q ||
        `${m.title} ${m.originalName} ${m.catalogCode} ${m.folder}`.toLowerCase().includes(q)
    ).slice(0, 6);
    return { matchedSubjects, matchedTopics, matchedFiles };
  }, [cmdQuery]);

  return (
    <>
      {/* Sticky Header */}
      <header className="arc-header sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => switchTab("overview")}
            className="flex items-center gap-3 min-w-0 text-right cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
              style={{ background: "var(--brand-soft)", borderColor: "var(--line-strong)" }}
            >
              <BookMarked className="w-5 h-5" style={{ color: "var(--brand)" }} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                  {ARCHIVE_META.platformName}
                </h1>
                <span className="hidden sm:inline-flex mono text-xs px-2 py-0.5 rounded-md chip-brand">
                  HIET · KM
                </span>
              </div>
              <p className="text-xs truncate" style={{ color: "var(--ink-muted)" }}>
                {ARCHIVE_META.institution}
              </p>
            </div>
          </button>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition hover:scale-[1.02] cursor-pointer"
              style={{ background: "var(--bg-surface)", borderColor: "var(--line)", color: "var(--ink)" }}
              title="بدّل بين الكحلي التحليلي والعاجي الأرشيفي"
            >
              {theme === "navy" ? (
                <>
                  <ScrollText className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
                  <span className="hidden sm:inline">أرشيفي عاجي</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
                  <span className="hidden sm:inline">كحلي تحليلي</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition hover:scale-[1.02] cursor-pointer"
              style={{ background: "var(--bg-surface)", borderColor: "var(--line)", color: "var(--ink-muted)" }}
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">بحث فوري</span>
              <kbd
                className="hidden md:inline mono text-[11px] px-1.5 py-0.5 rounded border"
                style={{ background: "var(--bg-deep)", borderColor: "var(--line)", color: "var(--ink-soft)" }}
              >
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => openExamNight()}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition hover:scale-[1.03] cursor-pointer"
              style={{
                background: examNight ? "var(--c-exam)" : "var(--c-exam-bg)",
                borderColor: "color-mix(in srgb, var(--c-exam) 45%, transparent)",
                color: examNight ? "#fff" : "var(--c-exam)",
              }}
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ليلة الامتحان</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab("admin")}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition hover:scale-[1.03] cursor-pointer"
              style={{ background: "var(--brand-soft)", borderColor: "var(--line-strong)", color: "var(--brand)" }}
            >
              <span
                className="w-2 h-2 rounded-full pulse-ring inline-block"
                style={{ background: "var(--c-both)", color: "var(--c-both)" }}
              />
              <span className="hidden sm:inline">الأدمن</span>
              <span
                className="mono text-[11px] px-1.5 rounded-full tabular"
                style={{ background: "var(--bg-deep)", color: "var(--ink)" }}
              >
                {liveCount}
              </span>
            </button>
          </div>
        </div>

        {/* Animated Nav Tabs */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center justify-between gap-3">
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap py-0.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className="relative px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  style={{ color: active ? "var(--brand-ink)" : "var(--ink-muted)" }}
                >
                  {active && (
                    <motion.span
                      layoutId="active-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl -z-10"
                      style={{
                        background: "var(--brand)",
                        boxShadow: "0 6px 20px -6px var(--brand-glow)",
                      }}
                    />
                  )}
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div
            className="hidden lg:flex items-center gap-3 text-xs shrink-0"
            style={{ color: "var(--ink-muted)" }}
          >
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "var(--c-lecture)" }} />
              محاضرة
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "var(--c-section)" }} />
              سكشن / شيت
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "var(--c-both)" }} />
              تحليل / نموذج
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "var(--c-exam)" }} />
              امتحان
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 py-5 space-y-6 flex-1">
        {/* Exam-Night 80/20 Checklist */}
        <AnimatePresence>
          {examNight && (
            <motion.section
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="exam-night-card rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip-exam text-xs px-2.5 py-0.5 rounded-full font-extrabold">
                      ⚡ وضع ليلة الامتحان — قاعدة 80/20 (صفحة 51)
                    </span>
                    <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      تقدمك محفوظ تلقائياً على جهازك بدون تسجيل
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold">
                    أعلى عائد في كل مادة من المواد العشرة
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl border"
                    style={{ background: "var(--bg-deep)", borderColor: "var(--line)" }}
                  >
                    <svg width="34" height="34" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--line)" strokeWidth="4" />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="var(--c-exam)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={cramCircumference}
                        strokeDashoffset={cramOffset}
                        transform="rotate(-90 18 18)"
                        style={{ transition: "stroke-dashoffset 0.4s ease" }}
                      />
                    </svg>
                    <span className="mono text-sm font-extrabold tabular">
                      {cramCompletedCount}/{EXAM_NIGHT_PLAN_10.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExamNight(false)}
                    className="text-xs px-3 py-2 rounded-xl border font-bold cursor-pointer"
                    style={{ background: "var(--bg-surface-2)", borderColor: "var(--line)" }}
                  >
                    إغلاق
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {EXAM_NIGHT_PLAN_10.map((item) => {
                  const checked = !!cramDone[item.subjectId];
                  return (
                    <div
                      key={item.subjectId}
                      className="rounded-xl p-3.5 border flex items-start gap-3 transition"
                      style={{
                        background: checked ? "var(--c-both-bg)" : "var(--bg-deep)",
                        borderColor: checked ? "var(--c-both)" : "var(--line)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCramItem(item.subjectId)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={`تمت مراجعة ${item.name}`}
                      >
                        {checked ? (
                          <CheckSquare className="w-5 h-5" style={{ color: "var(--c-both)" }} />
                        ) : (
                          <Square className="w-5 h-5" style={{ color: "var(--ink-soft)" }} />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubject(item.subjectId);
                              switchTab("topics");
                            }}
                            className={cn(
                              "text-sm font-extrabold hover:underline cursor-pointer",
                              checked && "line-through opacity-75"
                            )}
                          >
                            {item.name} <span className="mono text-xs opacity-70">{item.code}</span>
                          </button>
                          <span className="mono text-[11px] chip-exam px-2 py-0.5 rounded font-bold tabular">
                            عائد {item.yieldScore}%
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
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

        {/* Active View */}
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
      </main>

      {/* Footer */}
      <footer
        className="max-w-7xl mx-auto w-full px-3 sm:px-6 py-5 mt-6 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ borderColor: "var(--line)", color: "var(--ink-soft)" }}
      >
        <span>
          {ARCHIVE_META.platformName} — {ARCHIVE_META.institution} · بيانات حقيقية محدثة {ARCHIVE_META.updatedAt}
        </span>
        <span className="mono">
          {ARCHIVE_META.totalAnalyzedExams} EXAMS · {DRIVE_MATERIALS.length} DRIVE FILES · RTL · DUAL-THEME
        </span>
      </footer>

      {/* Evidence Viewer Modal */}
      <EvidenceViewerModal
        target={evidence}
        onClose={() => setEvidence(null)}
        onJumpToMaterial={openMaterialEvidence}
        analysisMaster={analysisMaster}
      />

      {/* Command Palette */}
      <AnimatePresence>
        {cmdOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-3"
            style={{ background: "rgba(2,6,14,0.74)", backdropFilter: "blur(8px)" }}
            onClick={() => setCmdOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-2xl w-full max-w-2xl overflow-hidden border"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--line-strong)",
                boxShadow: "0 30px 80px -20px rgba(0,0,0,0.85)",
              }}
            >
              <div
                className="flex items-center gap-2.5 px-4 py-3.5 border-b"
                style={{ borderColor: "var(--line)" }}
              >
                <Search className="w-4 h-4 shrink-0" style={{ color: "var(--brand)" }} />
                <input
                  autoFocus
                  type="text"
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="ابحث في المواد الـ 10، الموضوعات المتكررة، و67 ملف Drive..."
                  className="w-full bg-transparent outline-none text-sm"
                  style={{ color: "var(--ink)" }}
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="p-1 rounded-lg border cursor-pointer"
                  style={{ borderColor: "var(--line)", color: "var(--ink-soft)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto p-2 space-y-3 text-xs">
                {cmdResults.matchedSubjects.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-2.5 font-bold" style={{ color: "var(--ink-soft)" }}>
                      المواد
                    </div>
                    {cmdResults.matchedSubjects.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSubject(s.id);
                          switchTab("topics");
                          setCmdOpen(false);
                        }}
                        className="w-full text-right px-3 py-2 rounded-xl flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
                      >
                        <span className="font-bold">{s.nameAr}</span>
                        <span className="mono chip-brand px-2 py-0.5 rounded">{s.code}</span>
                      </button>
                    ))}
                  </div>
                )}

                {cmdResults.matchedTopics.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-2.5 font-bold" style={{ color: "var(--ink-soft)" }}>
                      الموضوعات والأفكار
                    </div>
                    {cmdResults.matchedTopics.map((t) => {
                      const s = SUBJECTS.find((x) => x.id === t.subjectId);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            if (s) openTopicEvidence(t, s);
                            setCmdOpen(false);
                          }}
                          className="w-full text-right px-3 py-2 rounded-xl flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
                        >
                          <span className="font-bold truncate">{t.title}</span>
                          <span className="mono chip-exam px-2 py-0.5 rounded shrink-0">
                            {s?.nameAr} · {t.count}/{t.outOf}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {cmdResults.matchedFiles.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-2.5 font-bold" style={{ color: "var(--ink-soft)" }}>
                      ملفات Google Drive
                    </div>
                    {cmdResults.matchedFiles.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          openMaterialEvidence(m, 1);
                          setCmdOpen(false);
                        }}
                        className="w-full text-right px-3 py-2 rounded-xl flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
                      >
                        <span className="font-bold truncate">{m.title}</span>
                        <span className={cn(getMaterialTypeMeta(m.type).chipClass, "px-2 py-0.5 rounded shrink-0")}>
                          {getMaterialTypeMeta(m.type).label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
