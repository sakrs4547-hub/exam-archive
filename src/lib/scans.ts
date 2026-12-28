import rawManifest from "@/data/scan-manifest.json";

export interface ScanPlate {
  page: number;
  src: string;
}

export const SCAN_MANIFEST: Record<string, ScanPlate[]> =
  rawManifest as Record<string, ScanPlate[]>;

export const SUBJECT_ANALYSIS_SCAN: Record<string, string> = {
  phy1: "/scans/analysis-phy1.webp",
  phy2: "/scans/analysis-phy2.webp",
  math1: "/scans/analysis-math1.webp",
  math2: "/scans/analysis-math2.webp",
  mech1: "/scans/analysis-mech1.webp",
  mech2: "/scans/analysis-mech2.webp",
  draw1: "/scans/analysis-draw1.webp",
  draw2: "/scans/analysis-draw2.webp",
  eng: "/scans/analysis-eng.webp",
  hist: "/scans/analysis-hist.webp",
};

export const MATERIAL_SCAN_BY_CODE: Record<string, string> = {
  "ANL-MASTER-55": "/scans/analysis-cover.webp",
  "EXM-2019-SUP": "/scans/exam-2019.webp",
  "EXM-2020-T1": "/scans/exam-2020.webp",
  "EXM-2022-T1": "/scans/exam-2022.webp",
  "EXM-2023-T1": "/scans/exam-2023.webp",
  "EXM-2024-T1": "/scans/exam-2024.webp",
  "EXM-2025-T1": "/scans/exam-2025.webp",
  "EXM-2026-T1A": "/scans/exam-2026.webp",
  "EXM-2026-T1B": "/scans/exam-2026_2.webp",
};

export const FEATURED_EXAM_SCANS = [
  {
    code: "EXM-2026-T1A",
    label: "ميكانيكا (1) · BAS031",
    date: "يناير 2026",
    src: "/scans/exam-2026.webp",
  },
  {
    code: "EXM-2025-T1",
    label: "رياضيات (2) · PHM012",
    date: "يناير 2025",
    src: "/scans/exam-2025.webp",
  },
  {
    code: "EXM-2026-T1B",
    label: "رياضيات (1) · BAS001",
    date: "يناير 2026",
    src: "/scans/exam-2026_2.webp",
  },
];

export const ALL_EXAM_CONTACT_SHEET = [
  { code: "EXM-2019-SUP", year: "2019", pages: 130, note: "ملحق ترم ثانٍ", src: "/scans/exam-2019.webp" },
  { code: "EXM-2020-T1", year: "2020/21", pages: 25, note: "ترم أول", src: "/scans/exam-2020.webp" },
  { code: "EXM-2022-T1", year: "2021/22", pages: 60, note: "ترم أول", src: "/scans/exam-2022.webp" },
  { code: "EXM-2023-T1", year: "2022/23", pages: 58, note: "ترم أول", src: "/scans/exam-2023.webp" },
  { code: "EXM-2024-T1", year: "2023/24", pages: 121, note: "ترم أول + صيفي", src: "/scans/exam-2024.webp" },
  { code: "EXM-2025-T1", year: "2024/25", pages: 57, note: "ترم أول", src: "/scans/exam-2025.webp" },
  { code: "EXM-2026-T1A", year: "2025/26", pages: 58, note: "الجزء الأول", src: "/scans/exam-2026.webp" },
  { code: "EXM-2026-T1B", year: "2025/26", pages: 57, note: "الجزء الثاني", src: "/scans/exam-2026_2.webp" },
];
