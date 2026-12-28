import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { MaterialType } from "./schema";
import type { SemanticTone } from "@/components/ui/Primitives";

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
  return `${sha.slice(0, 8)}…${sha.slice(-4)}`;
}

export function getMaterialTypeMeta(type: MaterialType): {
  label: string;
  labelEn: string;
  tone: SemanticTone;
} {
  switch (type) {
    case "exam":
      return { label: "ورقة امتحان", labelEn: "EXAM", tone: "danger" };
    case "lecture":
      return { label: "محاضرة", labelEn: "LECTURE", tone: "steel" };
    case "section":
      return { label: "سكشن", labelEn: "SECTION", tone: "gold" };
    case "sheet":
      return { label: "شيت / بنك أسئلة", labelEn: "SHEET", tone: "gold" };
    case "answer_key":
      return { label: "نموذج إجابة", labelEn: "KEY", tone: "success" };
    case "analysis":
      return { label: "التقرير التحليلي", labelEn: "MASTER", tone: "success" };
    case "summary":
      return { label: "ملخص", labelEn: "SUMMARY", tone: "neutral" };
  }
}

export function getRoundLabel(round: string): string {
  switch (round) {
    case "first":
      return "الترم الأول";
    case "second":
      return "الترم الثاني";
    case "midterm":
      return "ميدترم";
    default:
      return "مرجع عام";
  }
}

export function getPriorityMeta(priority: string): {
  label: string;
  tone: SemanticTone;
} {
  switch (priority) {
    case "guaranteed":
      return { label: "شبه مؤكد", tone: "danger" };
    case "high":
      return { label: "أولوية عالية", tone: "gold" };
    case "medium":
      return { label: "متكرر", tone: "steel" };
    case "dropped":
      return { label: "اختفى مؤخراً", tone: "neutral" };
    default:
      return { label: "نادر", tone: "neutral" };
  }
}
