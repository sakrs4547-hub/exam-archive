import { z } from "zod";

export const MaterialTypeSchema = z.enum([
  "exam",
  "lecture",
  "section",
  "sheet",
  "answer_key",
  "analysis",
  "summary",
]);
export type MaterialType = z.infer<typeof MaterialTypeSchema>;

export const SubjectIdSchema = z.enum([
  "phy1",
  "phy2",
  "math1",
  "math2",
  "mech1",
  "mech2",
  "draw1",
  "draw2",
  "eng",
  "hist",
  "all",
]);
export type SubjectId = z.infer<typeof SubjectIdSchema>;

export const DriveMaterialSchema = z.object({
  id: z.string(),
  driveId: z.string(),
  subjectId: SubjectIdSchema,
  folder: z.string(),
  catalogCode: z.string(),
  type: MaterialTypeSchema,
  title: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().nonnegative(),
  year: z.number().int(),
  round: z.enum(["first", "second", "midterm", "sample"]),
  pageCount: z.number().int().positive().nullable(),
  sha256: z.string().nullable(),
  verifiedStatus: z.enum(["verified", "linked", "draft"]),
  published: z.boolean(),
  driveViewUrl: z.string().url(),
  drivePreviewUrl: z.string().url(),
});
export type DriveMaterial = z.infer<typeof DriveMaterialSchema>;

export const RecurringTopicSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  title: z.string(),
  count: z.number().int().nonnegative(),
  outOf: z.number().int().positive(),
  years: z.array(z.string()),
  yearMatrix: z.record(z.string(), z.number().min(0).max(3)), // 0=absent, 1=appeared, 2=core/multi, 3=verbatim repeat
  priority: z.enum(["guaranteed", "high", "medium", "rare", "dropped"]),
  syllabusStatus: z.enum(["current", "deprecated", "new_2026", "returned_2019"]),
  note: z.string().optional(),
  trap: z.string().optional(),
  analysisPage: z.number().int().positive(),
  samplePrompt: z.string().optional(),
  linkedMaterialIds: z.array(z.string()).optional(),
});
export type RecurringTopic = z.infer<typeof RecurringTopicSchema>;

export const ExamFormatRowSchema = z.object({
  year: z.string(),
  duration: z.string(),
  totalMarks: z.number(),
  examiner: z.string(),
  structure: z.string(),
  note: z.string().optional(),
});
export type ExamFormatRow = z.infer<typeof ExamFormatRowSchema>;

export const VerbatimRepeatSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  title: z.string(),
  repeatCount: z.string(),
  years: z.string(),
  excerpt: z.string(),
  analysisPage: z.number().int().positive(),
  trap: z.string().optional(),
  tag: z.enum(["verbatim", "template", "bundle", "numeric_change"]),
  linkedMaterialId: z.string().optional(),
});
export type VerbatimRepeat = z.infer<typeof VerbatimRepeatSchema>;

export const SubjectProfileSchema = z.object({
  id: z.string(),
  code: z.string(),
  oldCode: z.string().optional(),
  nameAr: z.string(),
  nameEn: z.string(),
  group: z.enum(["physics", "math", "mechanics", "drawing", "humanities"]),
  colorKey: z.enum(["lecture", "section", "both", "exam"]),
  term: z.string(),
  analyzedExams: z.number().int().positive(),
  examiners: z.string(),
  tfidfPairs: z.number().int().nonnegative(),
  analysisPageStart: z.number().int().positive(),
  analysisPageEnd: z.number().int().positive(),
  latestMarks: z.number().int().positive(),
  previousMarks: z.number().int().positive(),
  examNightFocus: z.string(),
  shiftSummary: z.string(),
  predictionNext: z.string(),
  supplement2019: z.string().optional(),
  driveFolder: z.string(),
  examFormats: z.array(ExamFormatRowSchema),
  rareItems: z.array(z.string()),
  topics: z.array(RecurringTopicSchema),
  verbatimRepeats: z.array(VerbatimRepeatSchema),
});
export type SubjectProfile = z.infer<typeof SubjectProfileSchema>;

export const TrackEventTypeSchema = z.enum([
  "page_view",
  "file_open",
  "file_download",
  "heatmap_click",
  "search",
  "search_zero",
  "mode_exam_night",
  "compare_years",
  "citation_jump",
  "issue_report",
  "subject_filter",
]);
export type TrackEventType = z.infer<typeof TrackEventTypeSchema>;

export const TrackEventPayloadSchema = z.object({
  event_type: TrackEventTypeSchema,
  entity_type: z.enum(["material", "topic", "question", "tab", "tool", "subject"]),
  entity_id: z.string().max(120),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  device: z.enum(["mobile", "desktop"]),
  visitor_id: z.string().min(4).max(64),
  session_id: z.string().min(4).max(64),
});
export type TrackEventPayload = z.infer<typeof TrackEventPayloadSchema>;

export const IssueReportPayloadSchema = z.object({
  material_id: z.string().max(120).optional(),
  subject_id: z.string().max(40).optional(),
  page_number: z.number().int().positive().max(1000).optional(),
  category: z.enum(["broken_link", "wrong_data", "missing_file", "typo", "other"]),
  note: z.string().min(3).max(800),
  visitor_id: z.string().min(4).max(64).optional(),
});
export type IssueReportPayload = z.infer<typeof IssueReportPayloadSchema>;
