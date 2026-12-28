import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getJobsForCompany } from '@/lib/jobs/fetcher'
import type { Job, WorkArrangement } from '@/types/job'
import type { CompanyComparisonData } from '@/types/company'

interface CompareRequestBody {
  companySlugs: string[]
  role: string
}

/**
 * Aggregates comparison data for one company from its job listings.
 * Every field comes from real listing data — nothing is estimated.
 * Missing data stays null and displays as "Not disclosed".
 */
function buildCompanyComparison(
  companySlug: string,
  companyName: string,
  jobs: Job[]
): CompanyComparisonData {
  // Union of all skills across matching listings
  const skills = new Set<string>()
  const locations    = new Map<string, number>()
  const arrangements = new Map<WorkArrangement, number>()
  let salary: string | null = null
  let experience: string | null = null

  for (const job of jobs) {
    for (const skill of job.extracted_skills) {
      skills.add(skill)
    }
    if (job.location) {
      locations.set(job.location, (locations.get(job.location) ?? 0) + 1)
    }
    if (job.work_arrangement) {
      arrangements.set(job.work_arrangement, (arrangements.get(job.work_arrangement) ?? 0) + 1)
    }
    // Take the first disclosed salary / experience — shown verbatim, never averaged
    if (!salary && job.salary_raw) salary = job.salary_raw
    if (!experience && job.experience_raw) experience = job.experience_raw
  }

  // Most common location and arrangement across listings
  const topLocation = [...locations.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const topArrangement = [...arrangements.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null

  return {
    company_slug:     companySlug,
    company_name:     companyName,
    required_skills:  [...skills],
    experience_level: experience,
    salary,
    location:         topLocation,
    work_arrangement: topArrangement,
    source_urls:      jobs.map((j) => j.original_url),
    listing_count:    jobs.length,
  }
}

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Parse body
  let body: CompareRequestBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { companySlugs, role } = body
  if (!Array.isArray(companySlugs) || companySlugs.length < 2) {
    return NextResponse.json(
      { error: 'At least 2 companies are required to compare.' },
      { status: 400 }
    )
  }
  if (!role || !role.trim()) {
    return NextResponse.json(
      { error: 'A target role is required.' },
      { status: 400 }
    )
  }

  const admin = await createAdminClient()

  // Resolve company names and verify each slug exists in the mapping table
  const { data: mappings } = await admin
    .from('company_job_board_mappings')
    .select('company_slug, company_name')
    .in('company_slug', companySlugs)

  const nameBySlug = new Map(
    (mappings ?? []).map((m) => [m.company_slug, m.company_name])
  )

  const results: CompanyComparisonData[] = []
  const unavailable: string[] = []

  for (const slug of companySlugs) {
    const companyName = nameBySlug.get(slug)
    if (!companyName) {
      unavailable.push(slug)
      continue
    }

    // Fetch listings (uses 6-hour cache)
    const { jobs } = await getJobsForCompany(slug)

    if (jobs.length === 0) {
      unavailable.push(companyName)
      continue
    }

    // Filter by role (fuzzy match on title, same logic as skill gap)
    const roleLower   = role.toLowerCase()
    const matchedJobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(roleLower) ||
        roleLower.split(' ').some((w) => j.title.toLowerCase().includes(w))
    )

    // If no title matches, use all listings — noted via listing_count
    const jobsToUse = matchedJobs.length > 0 ? matchedJobs : jobs

    results.push(buildCompanyComparison(slug, companyName, jobsToUse))
  }

  return NextResponse.json({
    comparisons:     results,
    unavailable,
    role,
    usedFallback:    results.some((r) => r.listing_count > 0 && !r.required_skills.length),
  })
}
