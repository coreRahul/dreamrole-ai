/**
 * Skill Gap Analyzer
 *
 * Compares skills from a user's resume against skills required by real job listings.
 * Returns matched skills, missing skills with priorities, and a match percentage.
 *
 * Priority thresholds:
 * - Critical:     skill appears in > 50% of listings
 * - Important:    skill appears in 20–50% of listings
 * - Nice to have: skill appears in < 20% of listings
 */

import type { Job } from '@/types/job'
import type { MissingSkill, SkillPriority } from '@/types/roadmap'

export interface ComputedGap {
  matched_skills:   string[]
  missing_skills:   MissingSkill[]
  match_percentage: number
  total_job_skills: number
}

/** Normalize a skill string for comparison — lowercase, trimmed */
function normalize(skill: string): string {
  return skill.toLowerCase().trim()
}

/**
 * Assign priority based on how often a skill appears across all analyzed listings.
 * @param frequency  Number of listings that require this skill
 * @param total      Total number of listings analyzed
 */
function assignPriority(frequency: number, total: number): SkillPriority {
  if (total === 0) return 'nice_to_have'
  const ratio = frequency / total
  if (ratio > 0.5)  return 'critical'
  if (ratio >= 0.2) return 'important'
  return 'nice_to_have'
}

/**
 * Computes the skill gap between a user's resume skills and job listing requirements.
 *
 * @param resumeSkills  Skills extracted from the user's resume
 * @param jobs          Job listings to compare against (must have extracted_skills populated)
 */
export function computeSkillGap(
  resumeSkills: string[],
  jobs: Job[]
): ComputedGap {
  // Only consider jobs that have AI-extracted skills
  const jobsWithSkills = jobs.filter((j) => j.extracted_skills.length > 0)

  if (jobsWithSkills.length === 0) {
    return {
      matched_skills:   [],
      missing_skills:   [],
      match_percentage: 0,
      total_job_skills: 0,
    }
  }

  // Build a frequency map: skill (normalized) → count of listings requiring it
  const frequencyMap = new Map<string, { original: string; count: number }>()

  for (const job of jobsWithSkills) {
    // Deduplicate skills within a single listing before counting
    const seen = new Set<string>()
    for (const skill of job.extracted_skills) {
      const key = normalize(skill)
      if (seen.has(key)) continue
      seen.add(key)

      if (frequencyMap.has(key)) {
        frequencyMap.get(key)!.count++
      } else {
        frequencyMap.set(key, { original: skill, count: 1 })
      }
    }
  }

  // Build a normalized set of resume skills for O(1) lookup
  const resumeNormalized = new Set(resumeSkills.map(normalize))

  const matched: string[]      = []
  const missing: MissingSkill[] = []

  for (const [key, { original, count }] of frequencyMap) {
    if (resumeNormalized.has(key)) {
      matched.push(original)
    } else {
      missing.push({
        skill:    original,
        priority: assignPriority(count, jobsWithSkills.length),
        frequency: count,
      })
    }
  }

  // Sort missing skills: by priority (critical first), then by frequency descending
  const priorityOrder: Record<SkillPriority, number> = {
    critical:     0,
    important:    1,
    nice_to_have: 2,
  }

  missing.sort((a, b) => {
    const pd = priorityOrder[a.priority] - priorityOrder[b.priority]
    return pd !== 0 ? pd : b.frequency - a.frequency
  })

  const totalUniqueJobSkills = frequencyMap.size
  const matchPct = totalUniqueJobSkills === 0
    ? 0
    : Math.round((matched.length / totalUniqueJobSkills) * 100)

  return {
    matched_skills:   matched,
    missing_skills:   missing,
    match_percentage: matchPct,
    total_job_skills: totalUniqueJobSkills,
  }
}
