/**
 * Normalizes raw responses from Greenhouse, Lever, and Arbeitnow
 * into the standard internal Job format.
 *
 * Rules:
 * - Any field not available from the source is set to null
 * - Null fields must be displayed as "Not disclosed" in the UI — never blank
 * - Salary is taken verbatim from the source — never estimated
 */

import type { Job, JobSource, WorkArrangement } from '@/types/job'
import type { GreenhouseRawJob } from './greenhouse'
import type { LeverRawJob } from './lever'
import type { ArbeitnowRawJob } from './arbeitnow'

/** Returns "Not disclosed" for null/undefined/empty strings in display contexts */
export function displayValue(value: string | null | undefined): string {
  if (value === null || value === undefined || value.trim() === '') {
    return 'Not disclosed'
  }
  return value
}

/** Strips HTML tags from a description string, leaving plain text */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// ── Greenhouse ───────────────────────────────────────────────────────────────

export function normalizeGreenhouseJob(
  raw: GreenhouseRawJob,
  companySlug: string,
  companyName: string
): Omit<Job, 'id' | 'fetched_at' | 'expires_at'> {
  // Build salary string from pay_range if available
  let salary_raw: string | null = null
  if (raw.pay_range?.min_cents && raw.pay_range?.max_cents) {
    const currency = raw.pay_range.currency ?? 'USD'
    const min = Math.round(raw.pay_range.min_cents / 100).toLocaleString()
    const max = Math.round(raw.pay_range.max_cents / 100).toLocaleString()
    salary_raw = `${currency} ${min} – ${max}`
  }

  const descriptionRaw = raw.content ? stripHtml(raw.content) : ''

  return {
    external_id:      String(raw.id),
    company_slug:     companySlug,
    source:           'greenhouse' as JobSource,
    title:            raw.title,
    company_name:     companyName,
    location:         raw.location?.name ?? null,
    work_arrangement: null,       // Greenhouse does not provide this field
    salary_raw,
    experience_raw:   null,       // Extracted by AI from description
    description_raw:  descriptionRaw,
    extracted_skills: [],         // Populated by AI after fetch
    original_url:     raw.absolute_url,
    posted_at:        raw.first_published ?? raw.updated_at ?? null,
  }
}

// ── Lever ────────────────────────────────────────────────────────────────────

function inferWorkArrangement(commitment?: string, location?: string): WorkArrangement {
  const text = `${commitment ?? ''} ${location ?? ''}`.toLowerCase()
  if (text.includes('remote')) return 'remote'
  if (text.includes('hybrid')) return 'hybrid'
  if (text.includes('onsite') || text.includes('on-site') || text.includes('in office')) return 'onsite'
  return null
}

export function normalizeLeverJob(
  raw: LeverRawJob,
  companySlug: string,
  companyName: string
): Omit<Job, 'id' | 'fetched_at' | 'expires_at'> {
  let salary_raw: string | null = null
  if (raw.salaryRange?.min && raw.salaryRange?.max) {
    const currency = raw.salaryRange.currency ?? 'USD'
    const interval = raw.salaryRange.interval ? ` / ${raw.salaryRange.interval}` : ''
    salary_raw = `${currency} ${raw.salaryRange.min.toLocaleString()} – ${raw.salaryRange.max.toLocaleString()}${interval}`
  }

  const descriptionRaw = raw.descriptionPlain
    ? raw.descriptionPlain
    : raw.description
      ? stripHtml(raw.description)
      : ''

  return {
    external_id:      raw.id,
    company_slug:     companySlug,
    source:           'lever' as JobSource,
    title:            raw.text,
    company_name:     companyName,
    location:         raw.categories?.location ?? null,
    work_arrangement: inferWorkArrangement(raw.categories?.commitment, raw.categories?.location),
    salary_raw,
    experience_raw:   null,
    description_raw:  descriptionRaw,
    extracted_skills: [],
    original_url:     raw.hostedUrl,
    // createdAt is Unix ms — convert to ISO string
    posted_at:        raw.createdAt ? new Date(raw.createdAt).toISOString() : null,
  }
}

// ── Arbeitnow ────────────────────────────────────────────────────────────────

export function normalizeArbeitnowJob(
  raw: ArbeitnowRawJob
): Omit<Job, 'id' | 'fetched_at' | 'expires_at'> {
  return {
    external_id:      raw.slug,
    company_slug:     null,         // Always null — Arbeitnow is a general feed
    source:           'arbeitnow' as JobSource,
    title:            raw.title,
    company_name:     raw.company_name,
    location:         raw.location || null,
    work_arrangement: raw.remote ? 'remote' : null,
    salary_raw:       null,         // Arbeitnow does not provide salary
    experience_raw:   null,
    description_raw:  stripHtml(raw.description),
    extracted_skills: [],
    original_url:     raw.url,
    posted_at:        raw.created_at ?? null,
  }
}
