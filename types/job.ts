// ─────────────────────────────────────────────
// Job types — shared across all job-related features
// ─────────────────────────────────────────────

/** Which external API this job listing came from */
export type JobSource = 'greenhouse' | 'lever' | 'arbeitnow'

/** Work arrangement options. null means the source did not disclose it. */
export type WorkArrangement = 'remote' | 'hybrid' | 'onsite' | null

/**
 * The standard internal job format.
 * All three external APIs (Greenhouse, Lever, Arbeitnow) are normalized into this shape
 * before being stored in job_listings_cache or returned to the frontend.
 *
 * Fields that are null were not disclosed in the original listing.
 * The UI must display null values as "Not disclosed" — never blank.
 */
export type Job = {
  /** Internal database UUID */
  id: string
  /** ID as it came from the external source API */
  external_id: string
  /**
   * The company this job belongs to (matches company_job_board_mappings.company_slug).
   * null for Arbeitnow listings — they are general feed items, not company-specific.
   */
  company_slug: string | null
  /** Where the listing came from */
  source: JobSource
  /** Job title — always present */
  title: string
  /** Company name as provided by the source */
  company_name: string
  /** Job location — null if not disclosed */
  location: string | null
  /** Work arrangement — null if not disclosed */
  work_arrangement: WorkArrangement
  /** Salary exactly as stated in the listing — null if not disclosed */
  salary_raw: string | null
  /** Experience requirement exactly as stated — null if not disclosed */
  experience_raw: string | null
  /** Full job description (HTML or plain text from the source) */
  description_raw: string
  /** Skills extracted by AI from the job description */
  extracted_skills: string[]
  /** Direct link to the original posting — always present */
  original_url: string
  /** When the job was posted (ISO 8601) — null if not provided by source */
  posted_at: string | null
  /** When we fetched this listing from the source (ISO 8601) */
  fetched_at: string
  /** When the cache entry expires (fetched_at + 6 hours, ISO 8601) */
  expires_at: string
}

/** A job listing as displayed in the UI — all null fields shown as "Not disclosed" */
export type JobDisplayFields = {
  title: string
  company_name: string
  source: JobSource
  location: string
  work_arrangement: string
  salary: string
  experience: string
  skills: string[]
  original_url: string
  posted_at: string
}

/** Filter options for the jobs browse page */
export type JobFilters = {
  source?: JobSource
  work_arrangement?: WorkArrangement
  role_type?: string
}
