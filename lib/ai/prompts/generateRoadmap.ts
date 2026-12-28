/**
 * Prompt template for generating a personalized career roadmap.
 *
 * Takes the user's missing skills (with priorities) and returns an ordered
 * learning plan where every resource is genuinely FREE:
 * freeCodeCamp, Coursera free audit, MDN Web Docs, official documentation,
 * YouTube. Paid platforms are explicitly prohibited.
 */

import type { MissingSkill } from '@/types/roadmap'

interface GenerateRoadmapPromptParams {
  missingSkills: MissingSkill[]
  targetRole?:    string | null
  targetCompany?: string | null
}

export function buildGenerateRoadmapPrompt({
  missingSkills,
  targetRole,
  targetCompany,
}: GenerateRoadmapPromptParams): string {
  const targetContext = targetRole
    ? `The candidate is preparing for the role of "${targetRole}"${targetCompany ? ` at "${targetCompany}"` : ''}.`
    : 'The candidate is preparing for a general tech career.'

  const skillsJson = JSON.stringify(
    missingSkills.map((s) => ({
      skill:    s.skill,
      priority: s.priority,
    })),
    null,
    2
  )

  return `You are a career coach creating a personalized learning roadmap for a student.

${targetContext}

Below is a JSON list of skills the candidate is missing, ranked by priority:
- "critical" skills must be learned first
- "important" skills come next
- "nice_to_have" skills come last

Missing skills:
${skillsJson}

Create an ordered learning roadmap. Return ONLY valid JSON matching this exact structure.
No explanation, no markdown, no code blocks — just the raw JSON array.

Required JSON structure:
[
  {
    "skill_name": "SQL",
    "priority": "critical",
    "estimated_hours": 20,
    "order_index": 1,
    "resources": [
      {
        "title": "SQL Tutorial — Full Course for Beginners",
        "url": "https://www.youtube.com/results?search_query=sql+full+course",
        "platform": "YouTube"
      },
      {
        "title": "PostgreSQL Official Tutorial",
        "url": "https://www.postgresql.org/docs/current/tutorial.html",
        "platform": "Official Docs"
      }
    ]
  }
]

Rules:
1. One roadmap item per missing skill — do not invent skills that were not provided
2. order_index starts at 1 and increases sequentially (critical skills get the lowest numbers)
3. estimated_hours must be a realistic number between 5 and 100
4. Each item must include 2 to 4 resources
5. Resources must be FREE — use only these platforms:
   - freeCodeCamp (freecodecamp.org)
   - Coursera free audit (coursera.org)
   - MDN Web Docs (developer.mozilla.org)
   - Official documentation sites (e.g., docs.python.org, react.dev)
   - YouTube (youtube.com)
6. NEVER recommend paid platforms (Udemy, Pluralsight, DataCamp, LinkedIn Learning, etc.)
7. Resource URLs should point to the platform's relevant search or topic page — do not invent deep links that may not exist
8. Preserve each skill's original priority value exactly as provided`
}
