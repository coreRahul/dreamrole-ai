import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Job } from '@/types/job'

/**
 * GET /api/salary
 *
 * Returns ONLY job listings where the original posting explicitly disclosed
 * salary data (salary_raw is non-null). Listings without disclosed salary
 * are excluded entirely — never estimated, averaged, or padded with placeholders.
 *
 * Optional query params:
 *   ?company=slug    filter to one company
 *   ?arrangement=remote|hybrid|onsite
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const companySlug   = searchParams.get('company')
  const arrangement   = searchParams.get('arrangement')

  const supabase = await createClient()

  let query = supabase
    .from('job_listings_cache')
    .select('*')
    // Core rule: only rows where the source disclosed salary
    .not('salary_raw', 'is', null)
    .gt('expires_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // include slightly stale cache too
    .order('posted_at', { ascending: false })
    .limit(100)

  if (companySlug) {
    query = query.eq('company_slug', companySlug)
  }
  if (arrangement === 'remote' || arrangement === 'hybrid' || arrangement === 'onsite') {
    query = query.eq('work_arrangement', arrangement)
  }

  const { data, error } = await query

  if (error) {
    console.error('[salary route] Supabase error:', error.message)
    return NextResponse.json(
      { error: 'Salary data is temporarily unavailable. Please try again.' },
      { status: 500 }
    )
  }

  const jobs = (data ?? []) as Job[]

  return NextResponse.json({
    jobs,
    totalCount: jobs.length,
    // Honest disclosure of coverage — helps the UI explain why lists may be short
    disclosureNote: jobs.length === 0
      ? 'No listings currently include disclosed salary data. Salary information only appears when a company states it in the original posting.'
      : undefined,
  })
}
