export type UserRole = "learner" | "parent" | "csi_sponsor" | "admin";

export type SubscriptionTier =
  | "free"
  | "pro_monthly"
  | "pro_annual"
  | "csi_sponsored";

export type SupportedLanguage =
  | "English"
  | "Afrikaans"
  | "isiZulu"
  | "Setswana"
  | "isiXhosa";

export interface School {
  id: string;
  name: string;
  emis_number: string;
  province: string;
  district: string;
  quintile: number;
  arena_points: number;
  active_csi_seats: number;
}

export interface UniversityDegree {
  id: string;
  university_code: string;
  university_name: string;
  degree_name: string;
  faculty: string;
  min_aps: number;
  exclude_life_orientation: boolean;
  requires_nbt: boolean;
  subject_requirements: Record<string, number>;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  school_id: string | null;
  target_degree_id: string | null;
  subscription_tier: SubscriptionTier;
  preferred_language: SupportedLanguage;
  parent_link_code: string;
  linked_learner_id: string | null;
  arena_xp: number;
  streak_days: number;
  last_active_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface NscSubjectMark {
  name: string;
  mark: number;
  isCompulsory: boolean;
}

export interface LearnerApsProfile {
  id: string;
  learner_id: string;
  subjects: NscSubjectMark[];
  computed_aps: number;
  admission_probability: number;
  updated_at: string;
}

export interface RubricStep {
  code: "[M]" | "[CA]" | "[A]";
  description: string;
  marks: number;
}

export interface DbeQuestion {
  id: string;
  subject: string;
  paper_number: 1 | 2;
  topic: string;
  year: number;
  session: "November" | "May/June" | "Exemplar";
  question_number: string;
  question_markdown: string;
  diagram_svg: string | null;
  max_marks: number;
  rubric_steps: RubricStep[];
  high_yield_weight: number;
}

export interface GhostEvaluationResult {
  verdict: "correct" | "partial" | "incorrect";
  dbe_code: "[M]" | "[CA]" | "[A]";
  marks_awarded: number;
  max_marks: number;
  line_analysis: Array<{
    step: string;
    status: "valid" | "error" | "missing";
    code: "[M]" | "[CA]" | "[A]";
    note: string;
  }>;
  socratic_hint: string;
  spoken_feedback: string;
  engine: "gemini-multimodal" | "deterministic-fallback";
  duration_ms: number;
}
