/** Shared Learning Hub types for the admin workspace. Mirrors migrations 0011 and 0012. */

export type ModuleStatus = "draft" | "published" | "archived";
export type LessonStatus = "draft" | "submitted" | "published" | "archived";
export type ApprovalStatus = "draft" | "pending_review" | "approved" | "rejected";
export type StaffRole = "tutor" | "reviewer" | "both";

export type LearningModule = {
  id: string;
  title: string;
  description: string | null;
  program_slug: string | null;
  sort_order: number;
  status: ModuleStatus;
  price_kes: number | null;
  currency: string;
  created_at: string;
  updated_at: string;
};

export type Lesson = {
  id: string;
  module_id: string;
  class_id: string | null;
  title: string;
  content: string | null;
  sort_order: number;
  status: LessonStatus;
  approval_status: ApprovalStatus;
  created_by: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
};
