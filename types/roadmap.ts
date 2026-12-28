// ─────────────────────────────────────────────
// Roadmap and Skill Gap types — shared across Skill Gap Analyzer and Career Roadmap
// ─────────────────────────────────────────────

/** How critical a missing skill is — determined by frequency across job listings */
export type SkillPriority = 'critical' | 'important' | 'nice_to_have'

/** Progress state of a single roadmap learning step */
export type RoadmapStatus = 'not_started' | 'in_progress' | 'completed'

/** A single free learning resource linked from a roadmap step */
export type LearningResource = {
  /** Short title of the resource — e.g. "SQL for Beginners" */
  title: string
  /** Direct URL to the free resource */
  url: string
  /**
   * Platform name — e.g. "freeCodeCamp", "Coursera (free audit)", "MDN Web Docs",
   * "YouTube", "Official Docs"
   */
  platform: string
}

/** A single step in a user's personalized career roadmap */
export type RoadmapItem = {
  id: string
  user_id: string
  /** The skill_gap_results row this roadmap was generated from */
  gap_result_id: string
  /** Name of the skill to learn */
  skill_name: string
  /** How critical this skill is */
  priority: SkillPriority
  /** Rough learning time in hours */
  estimated_hours: number
  /** Free learning resources for this skill */
  resources: LearningResource[]
  /** Current progress state */
  status: RoadmapStatus
  /** Display position (0-indexed, ascending) */
  order_index: number
  created_at: string
  updated_at: string
}

/**
 * A single missing skill with its priority and how commonly it appears
 * across the analyzed job listings.
 */
export type MissingSkill = {
  skill: string
  priority: SkillPriority
  /**
   * Number of job listings (out of the total analyzed) that require this skill.
   * Used to rank missing skills — higher frequency = shown first.
   */
  frequency: number
}

/**
 * The computed gap between what a user has and what a target role requires.
 * Stored in skill_gap_results and used as input for roadmap generation.
 */
export type SkillGapResult = {
  id: string
  user_id: string
  /** The resume_analyses row this gap was computed from */
  analysis_id: string
  target_company_slug: string
  target_role: string
  /** Skills the user has that appear in the job listings */
  matched_skills: string[]
  /**
   * Skills required by the job listings that are not in the user's resume.
   * Sorted by frequency descending. Priority assigned by frequency threshold.
   */
  missing_skills: MissingSkill[]
  /**
   * Percentage of required job skills the user already has (0–100).
   * matched_skills.length / total_unique_job_skills * 100, rounded.
   */
  match_percentage: number
  computed_at: string
}

/** Summary of roadmap progress for dashboard display */
export type RoadmapProgress = {
  total: number
  completed: number
  in_progress: number
  not_started: number
  /** 0–100, derived from completed/total */
  percentage: number
}
