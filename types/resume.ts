// ─────────────────────────────────────────────
// Resume types — shared across the Resume Analyzer and Skill Gap features
// ─────────────────────────────────────────────

/** Metadata for an uploaded resume file (the file itself lives in Supabase Storage) */
export type ResumeUpload = {
  id: string
  user_id: string
  /** Original filename as the user named it */
  file_name: string
  /** Path in Supabase Storage: resumes/{user_id}/{timestamp}_{filename} */
  storage_path: string
  file_size_bytes: number
  uploaded_at: string
  /** Only one resume is active at a time. Uploading a new one sets the old one to false. */
  is_active: boolean
}

/** A single work experience entry extracted from a resume */
export type ExtractedExperience = {
  title: string
  company: string
  duration: string
  description?: string
}

/** A single education entry extracted from a resume */
export type ExtractedEducation = {
  degree: string
  institution: string
  year: string
  field?: string
}

/**
 * The result of an AI analysis of a resume.
 * Scores are 0–100. All three scores are always present after a successful analysis.
 * feedback_text is role-specific when target_company_slug and target_role are set.
 */
export type ResumeAnalysis = {
  id: string
  user_id: string
  resume_id: string
  /** Company the analysis was scoped to — null if no target was set */
  target_company_slug: string | null
  /** Job role the analysis was scoped to — null if no target was set */
  target_role: string | null
  /** Skills found in the resume */
  extracted_skills: string[]
  /** Work experience entries parsed from the resume */
  extracted_experience: ExtractedExperience[]
  /** Education entries parsed from the resume */
  extracted_education: ExtractedEducation[]
  /**
   * How complete the resume is as a document (0–100).
   * Considers: contact info, summary, experience, education, skills, projects.
   */
  score_completeness: number
  /**
   * How well the resume skills match the target role (0–100).
   * Only meaningful when target_role is set. Defaults to 0 if no target.
   */
  score_skill_match: number
  /**
   * How well-presented the resume is (0–100).
   * Considers: clarity, structure, use of action verbs, quantified achievements.
   */
  score_presentation: number
  /** AI-generated written feedback. Role-specific when target is set. */
  feedback_text: string
  analyzed_at: string
}

/** Accepted MIME types for resume uploads */
export type ResumeMimeType =
  | 'application/pdf'
  | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/** Validation result for a resume file before uploading */
export type ResumeFileValidation =
  | { valid: true }
  | { valid: false; error: string }
