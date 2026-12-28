/**
 * Central job fetching utility
 *
 * Implements the cache-first strategy:
 * 1. Check job_listings_cache — return if fresh (< 6 hours old)
 * 2. If stale/missing: fetch from Greenhouse/Lever, normalize, store, return
 *
 * Arbeitnow (general feed) is fetched separately via fetchGeneralFeed().
 * It is never used for company-specific lookups.
 */

import { createAdminClient } from '@/lib/supabase/server'
import { fetchGreenhouseJobs } from './greenhouse'
import { fetchLeverJobs } from './lever'
import { fetchArbeitnowJobs } from './arbeitnow'
import {
  normalizeGreenhouseJob,
  normalizeLeverJob,
  normalizeArbeitnowJob,
} from './normalizer'
import type { Job } from '@/types/job'

const CACHE_TTL_HOURS = 6

// ── Company-specific job fetch ────────────────────────────────────────────────

export type FetchResult = {
  jobs: Job[]
  fromCache: boolean
  source: 'greenhouse' | 'lever' | 'none'
  message?: string
}

export async function getJobsForCompany(companySlug: string): Promise<FetchResult> {
  const supabase = await createAdminClient()

  // 1. Check cache ────────────────────────────────────────────────────────────
  const { data: cached } = await supabase
    .from('job_listings_cache')
    .select('*')
    .eq('company_slug', companySlug)
    .gt('expires_at', new Date().toISOString())
    .order('posted_at', { ascending: false })
    .limit(100)

  if (cached && cached.length > 0) {
    return { jobs: cached as Job[], fromCache: true, source: cached[0].source as 'greenhouse' | 'lever' }
  }

  // 2. Look up mapping ────────────────────────────────────────────────────────
  const { data: mapping } = await supabase
    .from('company_job_board_mappings')
    .select('company_slug, company_name, greenhouse_slug, lever_slug')
    .eq('company_slug', companySlug)
    .single()

  if (!mapping) {
    return { jobs: [], fromCache: false, source: 'none', message: 'Company not found in mapping table.' }
  }

  // 3. Fetch from source ──────────────────────────────────────────────────────
  let rawJobs: ReturnType<typeof normalizeGreenhouseJob>[] = []
  let source: 'greenhouse' | 'lever' | 'none' = 'none'

  if (mapping.greenhouse_slug) {
    const raw = await fetchGreenhouseJobs(mapping.greenhouse_slug)
    if (raw.length > 0) {
      rawJobs = raw.map((j) => normalizeGreenhouseJob(j, mapping.company_slug, mapping.company_name))
      source  = 'greenhouse'
    }
  }

  if (source === 'none' && mapping.lever_slug) {
    const raw = await fetchLeverJobs(mapping.lever_slug)
    if (raw.length > 0) {
      rawJobs = raw.map((j) => normalizeLeverJob(j, mapping.company_slug, mapping.company_name))
      source  = 'lever'
    }
  }

  if (rawJobs.length === 0) {
    return {
      jobs: [],
      fromCache: false,
      source: 'none',
      message: `No listings found for ${mapping.company_name} on ${mapping.greenhouse_slug ? 'Greenhouse' : 'Lever'}.`,
    }
  }

  // 4. Store in cache ─────────────────────────────────────────────────────────
  const now      = new Date()
  const expiresAt = new Date(now.getTime() + CACHE_TTL_HOURS * 60 * 60 * 1000).toISOString()
  const fetchedAt = now.toISOString()

  const rows = rawJobs.map((j) => ({
    ...j,
    fetched_at: fetchedAt,
    expires_at: expiresAt,
  }))

  // Upsert by (external_id, source) — avoids duplicates on re-fetch
  const { error: upsertError } = await supabase
    .from('job_listings_cache')
    .upsert(rows, { onConflict: 'external_id,source', ignoreDuplicates: false })

  if (upsertError) {
    console.error('[fetcher] cache upsert error:', upsertError.message)
  }

  // Re-fetch from cache so we get DB-generated IDs back
  const { data: fresh } = await supabase
    .from('job_listings_cache')
    .select('*')
    .eq('company_slug', companySlug)
    .gt('expires_at', new Date().toISOString())
    .order('posted_at', { ascending: false })
    .limit(100)

  return { jobs: (fresh ?? []) as Job[], fromCache: false, source }
}

// ── General feed (Arbeitnow only) ─────────────────────────────────────────────

export async function getGeneralFeed(): Promise<Job[]> {
  const supabase = await createAdminClient()

  // Check cache for Arbeitnow listings (company_slug IS NULL)
  const { data: cached } = await supabase
    .from('job_listings_cache')
    .select('*')
    .is('company_slug', null)
    .eq('source', 'arbeitnow')
    .gt('expires_at', new Date().toISOString())
    .order('posted_at', { ascending: false })
    .limit(50)

  if (cached && cached.length > 0) return cached as Job[]

  // Fetch fresh from Arbeitnow
  const raw      = await fetchArbeitnowJobs(1)
  if (raw.length === 0) return []

  const now       = new Date()
  const expiresAt = new Date(now.getTime() + CACHE_TTL_HOURS * 60 * 60 * 1000).toISOString()
  const fetchedAt = now.toISOString()

  const rows = raw.map((j) => ({
    ...normalizeArbeitnowJob(j),
    fetched_at: fetchedAt,
    expires_at: expiresAt,
  }))

  await supabase
    .from('job_listings_cache')
    .upsert(rows, { onConflict: 'external_id,source', ignoreDuplicates: false })

  const { data: fresh } = await supabase
    .from('job_listings_cache')
    .select('*')
    .is('company_slug', null)
    .eq('source', 'arbeitnow')
    .gt('expires_at', new Date().toISOString())
    .order('posted_at', { ascending: false })
    .limit(50)

  return (fresh ?? []) as Job[]
}

// ── Single job lookup ─────────────────────────────────────────────────────────

export async function getJobById(id: string): Promise<Job | null> {
  const supabase = await createAdminClient()
  const { data } = await supabase
    .from('job_listings_cache')
    .select('*')
    .eq('id', id)
    .single()
  return (data as Job) ?? null
}
