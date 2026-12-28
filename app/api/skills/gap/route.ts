import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getJobsForCompany } from '@/lib/jobs/fetcher'
import { computeSkillGap } from '@/lib/skills/gap-analyzer'

interface GapRequestBody {
  analysisId:        string
  targetCompanySlug: string
  targetRole:        string
}

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Parse body
  let body: GapRequestBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { analysisId, targetCompanySlug, targetRole } = body
  if (!analysisId || !targetCompanySlug || !targetRole) {
    return NextResponse.json(
      { error: 'analysisId, targetCompanySlug, and targetRole are all required.' },
      { status: 400 }
    )
  }

  const admin = await createAdminClient()

  // Load resume analysis — verify ownership
  const { data: analysis, error: analysisError } = await admin
    .from('resume_analyses')
    .select('id, user_id, extracted_skills')
    .eq('id', analysisId)
    .eq('user_id', user.id)
    .single()

  if (analysisError || !analysis) {
    return NextResponse.json({ error: 'Resume analysis not found.' }, { status: 404 })
  }

  const resumeSkills: string[] = analysis.extracted_skills ?? []

  // Fetch job listings for the target company (uses cache)
  const { jobs } = await getJobsForCompany(targetCompanySlug)

  if (jobs.length === 0) {
    return NextResponse.json(
      { error: `No job listings found for this company. Add it to your saved companies and try again.` },
      { status: 404 }
    )
  }

  // Filter jobs by target role (fuzzy match on title)
  const roleLower  = targetRole.toLowerCase()
  const matchedJobs = jobs.filter((j) =>
    j.title.toLowerCase().includes(roleLower) ||
    roleLower.split(' ').some((word) => j.title.toLowerCase().includes(word))
  )

  // If no fuzzy match, fall back to all listings (better than empty)
  const jobsToAnalyze = matchedJobs.length > 0 ? matchedJobs : jobs

  // Compute gap
  const gap = computeSkillGap(resumeSkills, jobsToAnalyze)

  // Store result — delete any existing gap for the same analysis+company+role first
  await admin
    .from('skill_gap_results')
    .delete()
    .eq('user_id', user.id)
    .eq('analysis_id', analysisId)
    .eq('target_company_slug', targetCompanySlug)
    .eq('target_role', targetRole)

  const { data: gapRow, error: insertError } = await admin
    .from('skill_gap_results')
    .insert({
      user_id:              user.id,
      analysis_id:          analysisId,
      target_company_slug:  targetCompanySlug,
      target_role:          targetRole,
      matched_skills:       gap.matched_skills,
      missing_skills:       gap.missing_skills,
      match_percentage:     gap.match_percentage,
    })
    .select('*')
    .single()

  if (insertError || !gapRow) {
    console.error('[skills/gap] DB insert error:', insertError?.message)
    return NextResponse.json(
      { error: 'Could not save gap results. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({
    gapResult: gapRow,
    jobsAnalyzed: jobsToAnalyze.length,
    usedFallback: matchedJobs.length === 0,
  })
}
