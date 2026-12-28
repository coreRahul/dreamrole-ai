// ─────────────────────────────────────────────
// Company types — shared across Company Explorer, Comparison, and Dashboard
// ─────────────────────────────────────────────

/** A company as shown in search results and profile pages */
export type Company = {
  /** URL-safe identifier — e.g. "stripe", "airbnb" */
  slug: string
  /** Display name — e.g. "Stripe", "Airbnb" */
  name: string
  /** Industry category — null if unknown */
  industry: string | null
  /** Headquarters city/country — null if unknown */
  headquarters: string | null
}

/**
 * A row in company_job_board_mappings.
 * Maps a company slug to its known Greenhouse and/or Lever board identifiers.
 * At least one of greenhouse_slug or lever_slug must be non-null for job fetching to work.
 */
export type CompanyMapping = {
  id: string
  company_slug: string
  company_name: string
  /** The board_token used in the Greenhouse API — null if company is not on Greenhouse */
  greenhouse_slug: string | null
  /** The company identifier used in the Lever API — null if company is not on Lever */
  lever_slug: string | null
  updated_at: string
}

/** A company saved to a user's dashboard */
export type SavedCompany = {
  id: string
  user_id: string
  company_name: string
  company_slug: string
  industry: string | null
  headquarters: string | null
  saved_at: string
}

/**
 * Per-company data in the Company Comparison view.
 * Built by aggregating job listings from Greenhouse or Lever for a specific role.
 */
export type CompanyComparisonData = {
  company_slug: string
  company_name: string
  /** All unique skills required across matching listings */
  required_skills: string[]
  /** Experience level as stated in listings, or null */
  experience_level: string | null
  /** Salary range as stated in listings, or null */
  salary: string | null
  /** Most common location across listings, or null */
  location: string | null
  /** Most common work arrangement across listings, or null */
  work_arrangement: WorkArrangement
  /** Source job posting URLs used to build this comparison */
  source_urls: string[]
  /** Number of listings found for this role at this company */
  listing_count: number
}

// Re-export WorkArrangement here so comparison consumers don't need to import from job.ts
import type { WorkArrangement } from './job'
export type { WorkArrangement }
