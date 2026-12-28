/**
 * Lever Public Postings API client
 *
 * Endpoint: https://jobs.lever.co/v0/postings/{company}?mode=json
 * ?mode=json is REQUIRED — without it Lever may return HTML
 * Auth: None required
 * Response: [...] (bare array, NOT wrapped in an object)
 */

import type { JobSource } from '@/types/job'

export interface LeverRawJob {
  id: string
  text: string                      // job title
  hostedUrl: string                 // original posting link
  createdAt: number                 // Unix timestamp in milliseconds
  categories: {
    location?: string
    commitment?: string             // e.g. "Full-time"
    team?: string                   // department / role type
  }
  description?: string              // HTML description
  descriptionPlain?: string         // plain text — preferred for AI processing
  salaryRange?: {
    min?: number
    max?: number
    currency?: string
    interval?: string
  } | null
}

const BASE = 'https://jobs.lever.co/v0/postings'
const TIMEOUT_MS = 10_000

export const SOURCE: JobSource = 'lever'

export async function fetchLeverJobs(companySlug: string): Promise<LeverRawJob[]> {
  const url = `${BASE}/${companySlug}?mode=json`

  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next:   { revalidate: 0 },
      })

      if (res.status === 404) return []

      if (res.status >= 500 && attempt < 2) {
        await delay(attempt === 0 ? 1000 : 3000)
        continue
      }

      if (!res.ok) {
        console.error(`[lever] ${companySlug} → HTTP ${res.status}`)
        return []
      }

      // Lever returns a bare array — not { jobs: [...] }
      const data: LeverRawJob[] = await res.json()
      return Array.isArray(data) ? data : []

    } catch (err) {
      if (attempt < 2) {
        await delay(attempt === 0 ? 1000 : 3000)
        continue
      }
      console.error(`[lever] ${companySlug} fetch failed:`, err)
      return []
    }
  }

  return []
}

function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}
