import { NextResponse, type NextRequest } from 'next/server'
import { getJobsForCompany } from '@/lib/jobs/fetcher'
import { extractSkillsBatch } from '@/lib/ai/extract-skills'
import { createAdminClient } from '@/lib/supabase/server'

type Params = { params: Promise<{ slug: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { slug } = await params

  const { jobs, fromCache, source, message } = await getJobsForCompany(slug)

  if (jobs.length === 0) {
    return NextResponse.json({
      jobs: [],
      fromCache,
      source,
      message: message ?? 'No listings found for this company.',
    })
  }

  // Extract skills for jobs that don't have them yet (new fetches only)
  if (!fromCache) {
    const jobsNeedingSkills = jobs.filter((j) => j.extracted_skills.length === 0)

    if (jobsNeedingSkills.length > 0) {
      const descriptions = jobsNeedingSkills.map((j) => j.description_raw)
      const skillsArrays = await extractSkillsBatch(descriptions)

      // Update extracted_skills in the cache table
      const supabase = await createAdminClient()
      await Promise.all(
        jobsNeedingSkills.map((job, i) => {
          const skills = skillsArrays[i]
          if (skills.length === 0) return Promise.resolve()
          return supabase
            .from('job_listings_cache')
            .update({ extracted_skills: skills })
            .eq('id', job.id)
        })
      )

      // Merge extracted skills back into the response
      jobsNeedingSkills.forEach((job, i) => {
        job.extracted_skills = skillsArrays[i]
      })
    }
  }

  return NextResponse.json({ jobs, fromCache, source })
}
