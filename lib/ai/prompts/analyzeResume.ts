/**
 * Prompt template for analyzing a resume with Gemini.
 *
 * Returns structured JSON that maps directly to the ResumeAnalysis type.
 * When a target role and company are provided, scores and feedback
 * are specific to that role — not generic advice.
 */

export interface AnalyzeResumePromptParams {
  resumeText: string
  targetRole?: string | null
  targetCompany?: string | null
}

export function buildAnalyzeResumePrompt({
  resumeText,
  targetRole,
  targetCompany,
}: AnalyzeResumePromptParams): string {
  const targetContext =
    targetRole && targetCompany
      ? `The candidate is targeting the role of "${targetRole}" at "${targetCompany}". Score and tailor feedback specifically for this role.`
      : targetRole
        ? `The candidate is targeting the role of "${targetRole}". Score and tailor feedback for this role.`
        : 'No specific target role provided. Score and give general career feedback.'

  // Truncate resume text to avoid exceeding token limits
  const truncatedResume = resumeText.slice(0, 6000)

  return `You are an expert career coach and technical recruiter analyzing a resume.

${targetContext}

Analyze the resume below and return ONLY valid JSON matching this exact structure.
No explanation, no markdown, no code blocks — just the raw JSON object.

Required JSON structure:
{
  "extracted_skills": ["skill1", "skill2"],
  "extracted_experience": [
    {"title": "Job Title", "company": "Company Name", "duration": "Jan 2022 - Present", "description": "Brief summary"}
  ],
  "extracted_education": [
    {"degree": "B.S. Computer Science", "institution": "University Name", "year": "2021", "field": "Computer Science"}
  ],
  "score_completeness": 75,
  "score_skill_match": 60,
  "score_presentation": 80,
  "feedback_text": "2-3 paragraphs of specific, actionable feedback."
}

Scoring guidelines (0-100):
- score_completeness: Does the resume have all key sections? (contact info, summary, experience, education, skills, projects = 100%)
- score_skill_match: How well do the candidate's skills match the target role? (0 if no target role provided)
- score_presentation: Is the resume clear, well-structured, uses action verbs, and quantifies achievements?

Feedback guidelines:
- Be specific — reference actual content from the resume
- If a target role is provided, tell the candidate what skills are missing for that role
- Keep feedback constructive and actionable, not generic
- 2-3 short paragraphs maximum

Resume text:
${truncatedResume}`
}
