import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { MaterialType } from "./schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function shortSha(sha: string | null): string {
  if (!sha) return "غير مفحوص";
  return `${sha.slice(0, 6)}…${sha.slice(-4)}`;
}

export function getMaterialTypeMeta(type: MaterialType): {
  label: string;
  labelEn: string;
  chipClass: string;
  spineClass: string;
  colorVar: string;
} {
  switch (type) {
    case "exam":
      return {
        label: "امتحان",
        labelEn: "EXAM",
        chipClass: "chip-exam",
        spineClass: "spine-exam",
        colorVar: "var(--c-exam)",
      };
    case "lecture":
      return {
        label: "محاضرة",
        labelEn: "LEC",
        chipClass: "chip-lecture",
        spineClass: "spine-lecture",
        colorVar: "var(--c-lecture)",
      };
    case "section":
      return {
        label: "سكشن",
        labelEn: "SEC",
        chipClass: "chip-section",
        spineClass: "spine-section",
        colorVar: "var(--c-section)",
      };
    case "sheet":
      return {
        label: "شيت / بنك أسئلة",
        labelEn: "SHEET",
        chipClass: "chip-section",
        spineClass: "spine-section",
        colorVar: "var(--c-section)",
      };
    case "answer_key":
      return {
        label: "نموذج إجابة",
        labelEn: "KEY",
        chipClass: "chip-both",
        spineClass: "spine-analysis",
        colorVar: "var(--c-both)",
      };
    case "analysis":
      return {
        label: "الملف التحليلي",
        labelEn: "MASTER",
        chipClass: "chip-both",
        spineClass: "spine-analysis",
        colorVar: "var(--c-both)",
      };
    case "summary":
      return {
        label: "ملخص",
        labelEn: "SUM",
        chipClass: "chip-brand",
        spineClass: "spine-lecture",
        colorVar: "var(--brand)",
      };
  }
}

export function getRoundLabel(round: string): string {
  switch (round) {
    case "first":
      return "ترم أول";
    case "second":
      return "ترم ثانٍ";
    case "midterm":
      return "ميدترم";
    default:
      return "مرجع شامل";
  }
}

export function getPriorityMeta(priority: string): {
  label: string;
  chipClass: string;
} {
  switch (priority) {
    case "guaranteed":
      return { label: "شبه مؤكد", chipClass: "chip-exam" };
    case "high":
      return { label: "أولوية عالية", chipClass: "chip-section" };
    case "medium":
      return { label: "متكرر", chipClass: "chip-lecture" };
    case "dropped":
      return { label: "اختفى مؤخراً", chipClass: "chip-muted" };
    default:
      return { label: "نادر", chipClass: "chip-muted" };
  }
}
