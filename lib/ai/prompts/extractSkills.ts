/**
 * Prompt template for extracting required skills from a job description.
 * Instructs Gemini to return ONLY valid JSON — no markdown, no explanation.
 */

export function buildExtractSkillsPrompt(jobDescription: string): string {
  // Truncate to 4000 chars to stay well within token limits
  const truncated = jobDescription.slice(0, 4000)

  return `You are a technical recruiter analyzing a job description to extract required skills.

Return ONLY a valid JSON array of skill strings. No explanation, no markdown, no code blocks.
Each skill should be a concise term (1-4 words). Include technical skills, tools, languages, frameworks, and methodologies.
Exclude soft skills like "communication" or "teamwork".
Limit to 15 skills maximum. If fewer than 15 are mentioned, return only those found.

Example output format:
["Python", "SQL", "React", "TypeScript", "System Design", "REST APIs", "Docker", "AWS"]

Job description:
${truncated}`
}
