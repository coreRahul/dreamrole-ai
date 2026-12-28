/**
 * Greenhouse Public Job Board API client
 *
 * Endpoint: https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs
 * Parameters: ?content=true&pay_transparency=true
 * Auth: None required
 * Response: { jobs: [...] }
 */

import type { JobSource } from '@/types/job'

export interface GreenhouseRawJob {
  id: number
  title: string
  updated_at: string
  first_published: string | null
  location: { name: string } | null
  absolute_url: string
  content?: string            // HTML description — only present with ?content=true
  pay_range?: {
    min_cents: number | null
    max_cents: number | null
    currency: string | null
  } | null
}

export interface GreenhouseResponse {
  jobs: GreenhouseRawJob[]
}

const BASE = 'https://boards-api.greenhouse.io/v1/boards'
const TIMEOUT_MS = 10_000

export const SOURCE: JobSource = 'greenhouse'

export async function fetchGreenhouseJobs(boardToken: string): Promise<GreenhouseRawJob[]> {
  const url = `${BASE}/${boardToken}/jobs?content=true&pay_transparency=true`

  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next:   { revalidate: 0 },   // never cache at fetch level — we cache in DB
      })

      // 404 means the company is not on Greenhouse — do not retry
      if (res.status === 404) return []

      // 5xx — retry with backoff
      if (res.status >= 500 && attempt < 2) {
        await delay(attempt === 0 ? 1000 : 3000)
        continue
      }

      if (!res.ok) {
        console.error(`[greenhouse] ${boardToken} → HTTP ${res.status}`)
        return []
      }

      const data: GreenhouseResponse = await res.json()
      return data.jobs ?? []

    } catch (err) {
      if (attempt < 2) {
        await delay(attempt === 0 ? 1000 : 3000)
        continue
      }
      console.error(`[greenhouse] ${boardToken} fetch failed:`, err)
      return []
    }
  }

  return []
}

function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}
