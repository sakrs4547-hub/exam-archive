import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  BookOpen,
  ClipboardList,
  KeyRound,
  FileBarChart2,
  FileSpreadsheet,
  Info,
  Sparkles,
  History,
  Calculator,
  MinusCircle,
  Link2,
} from "lucide-react";
import type { MaterialType } from "@/lib/schema";
import { cn } from "@/lib/utils";

/* =====================================================================
 * StatusBadge — NEVER relies on color alone (always icon + text)
 * ===================================================================== */
export type SemanticTone = "neutral" | "gold" | "steel" | "success" | "danger";

export function StatusBadge({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: SemanticTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<SemanticTone, React.CSSProperties> = {
    neutral: {
      background: "var(--slate-soft)",
      color: "var(--slate-muted)",
      borderColor: "var(--border)",
    },
    gold: {
      background: "var(--gold-soft)",
      color: "var(--gold-deep)",
      borderColor: "color-mix(in srgb, var(--gold) 38%, transparent)",
    },
    steel: {
      background: "var(--steel-soft)",
      color: "var(--steel)",
      borderColor: "color-mix(in srgb, var(--steel) 35%, transparent)",
    },
    success: {
      background: "var(--success-soft)",
      color: "var(--success)",
      borderColor: "color-mix(in srgb, var(--success) 35%, transparent)",
    },
    danger: {
      background: "var(--danger-soft)",
      color: "var(--danger)",
      borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)",
    },
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] border text-[12px] font-medium whitespace-nowrap leading-snug",
        className
      )}
      style={styles[tone]}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

/* =====================================================================
 * EpistemicTag — Clearly distinguishes Historical / Calculated / Inferred
 * ===================================================================== */
export function EpistemicTag({
  kind,
}: {
  kind: "historical" | "calculated" | "inferred";
}) {
  if (kind === "historical") {
    return (
      <StatusBadge tone="steel" icon={<History className="w-3 h-3" />}>
        بيانات تاريخية
      </StatusBadge>
    );
  }
  if (kind === "calculated") {
    return (
      <StatusBadge tone="success" icon={<Calculator className="w-3 h-3" />}>
        إحصائية محسوبة
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="gold" icon={<Sparkles className="w-3 h-3" />}>
      استنتاج تحليلي (غير مؤكد)
    </StatusBadge>
  );
}

/* =====================================================================
 * PriorityBadge — Restrained semantic status with icon + label
 * ===================================================================== */
export function PriorityBadge({ priority }: { priority: string }) {
  switch (priority) {
    case "guaranteed":
      return (
        <StatusBadge tone="danger" icon={<CheckCircle2 className="w-3 h-3" />}>
          شبه مؤكد
        </StatusBadge>
      );
    case "high":
      return (
        <StatusBadge tone="gold" icon={<AlertTriangle className="w-3 h-3" />}>
          أولوية عالية
        </StatusBadge>
      );
    case "medium":
      return (
        <StatusBadge tone="steel" icon={<Clock className="w-3 h-3" />}>
          متكرر
        </StatusBadge>
      );
    case "dropped":
      return (
        <StatusBadge tone="neutral" icon={<MinusCircle className="w-3 h-3" />}>
          اختفى مؤخراً
        </StatusBadge>
      );
    default:
      return (
        <StatusBadge tone="neutral" icon={<Info className="w-3 h-3" />}>
          نادر
        </StatusBadge>
      );
  }
}

/* =====================================================================
 * IntegrityBadge — Verified SHA-256 vs Drive-linked
 * ===================================================================== */
export function IntegrityBadge({ verified }: { verified: boolean }) {
  if (verified) {
    return (
      <StatusBadge tone="success" icon={<CheckCircle2 className="w-3 h-3" />}>
        موثّق SHA-256
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="neutral" icon={<Link2 className="w-3 h-3" />}>
      مرتبط بـ Drive
    </StatusBadge>
  );
}

/* =====================================================================
 * DocThumbnail — Refined archival cover miniature for every document
 * ===================================================================== */
export function DocThumbnail({
  type,
  code,
  year,
  compact = false,
}: {
  type: MaterialType;
  code: string;
  year?: number;
  compact?: boolean;
}) {
  const iconMap: Record<MaterialType, React.ReactNode> = {
    exam: <FileText className="w-4 h-4" />,
    lecture: <BookOpen className="w-4 h-4" />,
    section: <ClipboardList className="w-4 h-4" />,
    sheet: <FileSpreadsheet className="w-4 h-4" />,
    answer_key: <KeyRound className="w-4 h-4" />,
    analysis: <FileBarChart2 className="w-4 h-4" />,
    summary: <FileText className="w-4 h-4" />,
  };

  const stripeColor: Record<MaterialType, string> = {
    exam: "var(--danger)",
    lecture: "var(--steel)",
    section: "var(--gold)",
    sheet: "var(--gold)",
    answer_key: "var(--success)",
    analysis: "var(--action)",
    summary: "var(--steel)",
  };

  if (compact) {
    return (
      <div
        className="w-9 h-11 rounded-[4px] border shrink-0 flex flex-col items-center justify-center relative overflow-hidden"
        style={{
          background: "var(--paper)",
          borderColor: "var(--border-strong)",
          color: "var(--text-secondary)",
        }}
        aria-hidden="true"
      >
        <span
          className="absolute top-0 bottom-0 right-0 w-[3px]"
          style={{ background: stripeColor[type] }}
        />
        {iconMap[type]}
      </div>
    );
  }

  return (
    <div
      className="w-16 h-20 rounded-[4px] border shrink-0 p-2 flex flex-col justify-between relative overflow-hidden"
      style={{
        background: "var(--paper)",
        borderColor: "var(--border-strong)",
        color: "var(--text-primary)",
      }}
      aria-hidden="true"
    >
      <span
        className="absolute top-0 right-0 left-0 h-[3px]"
        style={{ background: stripeColor[type] }}
      />
      <div className="flex items-center justify-between pt-0.5" style={{ color: "var(--text-muted)" }}>
        {iconMap[type]}
        {year ? <span className="mono text-[10px]">{String(year).slice(-2)}</span> : null}
      </div>
      <div className="space-y-1">
        <div className="h-[2px] w-full rounded" style={{ background: "var(--paper-rule)" }} />
        <div className="h-[2px] w-3/4 rounded" style={{ background: "var(--paper-rule)" }} />
      </div>
      <div className="mono text-[9px] font-semibold truncate" style={{ color: "var(--text-muted)" }}>
        {code.split("-")[0]}
      </div>
    </div>
  );
}

/* =====================================================================
 * SectionHeader — Editorial heading with subtitle and right action
 * ===================================================================== */
export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4 pb-4 border-b",
        className
      )}
      style={{ borderColor: "var(--border)" }}
    >
      <div className="space-y-1 min-w-0">
        {eyebrow && (
          <div
            className="mono text-[12px] font-medium tracking-wide"
            style={{ color: "var(--gold-deep)" }}
          >
            {eyebrow}
          </div>
        )}
        <h2
          className="font-display text-[28px] sm:text-[32px] font-bold tracking-tight leading-snug"
          style={{ color: "var(--text-primary)" }}
        >
          {title}
        </h2>
        {description && (
          <p className="text-[14px] max-w-2xl" style={{ color: "var(--text-muted)" }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

/* =====================================================================
 * DataPanel — Restrained Paper/Navy surface with 1px neutral border
 * ===================================================================== */
export function DataPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("rounded-[8px] border", className)}
      style={{
        background: "var(--bg-surface)",
        borderColor: "var(--border)",
      }}
    >
      {children}
    </div>
  );
}

/* =====================================================================
 * EmptyState — Purposeful calm empty state
 * ===================================================================== */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <DataPanel className="p-10 text-center space-y-3">
      <div
        className="w-10 h-10 mx-auto rounded-md border flex items-center justify-center"
        style={{
          background: "var(--bg-subtle)",
          borderColor: "var(--border)",
          color: "var(--text-muted)",
        }}
      >
        {icon}
      </div>
      <h3 className="text-[16px] font-semibold" style={{ color: "var(--text-primary)" }}>
        {title}
      </h3>
      <p className="text-[13px] max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
        {description}
      </p>
      {action && <div className="pt-1">{action}</div>}
    </DataPanel>
  );
}

/* =====================================================================
 * InlineNotice — Subtle contextual notice banner
 * ===================================================================== */
export function InlineNotice({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: "neutral" | "gold" | "danger" | "success";
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const borderAccent: Record<string, string> = {
    neutral: "var(--border-strong)",
    gold: "var(--gold)",
    danger: "var(--danger)",
    success: "var(--success)",
  };
  return (
    <div
      className={cn(
        "rounded-[6px] border border-s-[3px] px-4 py-3 text-[13px] flex items-start gap-2.5 leading-relaxed",
        className
      )}
      style={{
        background: "var(--bg-surface)",
        borderColor: "var(--border)",
        borderInlineStartColor: borderAccent[tone],
        color: "var(--text-secondary)",
      }}
    >
      {icon && (
        <span className="shrink-0 mt-0.5" style={{ color: borderAccent[tone] }}>
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
