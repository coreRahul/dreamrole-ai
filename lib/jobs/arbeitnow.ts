/**
 * Arbeitnow Public API client — GENERAL JOB DISCOVERY FEED ONLY
 *
 * Endpoint: https://www.arbeitnow.com/api/job-board-api
 * Auth: None required
 *
 * IMPORTANT: Arbeitnow is a general feed. Listings are NOT attributed
 * to saved companies. company_slug is always null for these results.
 * Used only on the general /jobs browse page.
 */

import type { JobSource } from '@/types/job'

export interface ArbeitnowRawJob {
  slug: string
  company_name: string
  title: string
  description: string            // HTML
  tags: string[]
  job_types: string[]
  location: string
  remote: boolean
  url: string
  created_at: string             // ISO 8601
}

export interface ArbeitnowResponse {
  data: ArbeitnowRawJob[]
  links: { next?: string }
}

const BASE = 'https://www.arbeitnow.com/api/job-board-api'
const TIMEOUT_MS = 10_000

export const SOURCE: JobSource = 'arbeitnow'

export async function fetchArbeitnowJobs(page = 1): Promise<ArbeitnowRawJob[]> {
  const url = `${BASE}?page=${page}`

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next:   { revalidate: 0 },
    })

    if (!res.ok) {
      console.error(`[arbeitnow] HTTP ${res.status}`)
      return []
    }

    const data: ArbeitnowResponse = await res.json()
    return data.data ?? []

  } catch (err) {
    console.error('[arbeitnow] fetch failed:', err)
    return []
  }
}
