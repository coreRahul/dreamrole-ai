/**
 * Extracts required skills from a job description using Gemini.
 *
 * Returns an empty array on any error — skill extraction is best-effort.
 * The job listing is still shown without skills rather than failing entirely.
 */

import { callGemini, GeminiRateLimitError, GeminiModelNotFoundError } from './gemini'
import { buildExtractSkillsPrompt } from './prompts/extractSkills'

/**
 * Parse Gemini's JSON response into a string array.
 * Handles both clean JSON arrays and responses wrapped in markdown code blocks.
 */
function parseSkillsResponse(raw: string): string[] {
  if (!raw?.trim()) return []

  // Strip markdown code blocks if present (e.g. ```json ... ```)
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned)
    if (Array.isArray(parsed)) {
      return parsed
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
        .slice(0, 15)
    }
  } catch {
    // Fall through to empty array
  }

  return []
}

export async function extractSkillsFromDescription(description: string): Promise<string[]> {
  if (!description?.trim() || description.length < 50) return []

  try {
    const prompt = buildExtractSkillsPrompt(description)
    const raw    = await callGemini(prompt)
    const skills = parseSkillsResponse(raw)
    return skills
  } catch (err) {
    // Rate limit and model errors are logged but don't throw —
    // the job listing is still usable without extracted skills
    if (err instanceof GeminiRateLimitError) {
      console.warn('[extract-skills] Rate limit hit — returning empty skills')
    } else if (err instanceof GeminiModelNotFoundError) {
      console.error('[extract-skills] Model not found:', err.message)
    } else {
      console.error('[extract-skills] Error:', err)
    }
    return []
  }
}

/**
 * Extract skills for multiple job descriptions in parallel.
 * Caps concurrency at 3 to avoid overwhelming the free-tier rate limit.
 */
export async function extractSkillsBatch(
  descriptions: string[]
): Promise<string[][]> {
  const CONCURRENCY = 3
  const results: string[][] = new Array(descriptions.length).fill([])

  for (let i = 0; i < descriptions.length; i += CONCURRENCY) {
    const batch = descriptions.slice(i, i + CONCURRENCY)
    const batchResults = await Promise.all(
      batch.map((d) => extractSkillsFromDescription(d))
    )
    batchResults.forEach((r, j) => { results[i + j] = r })

    // Brief pause between batches to respect rate limits
    if (i + CONCURRENCY < descriptions.length) {
      await new Promise<void>((r) => setTimeout(r, 500))
    }
  }

  return results
}
