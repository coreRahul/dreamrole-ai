import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { extractTextFromResume } from '@/lib/utils/resume-parser'
import { buildAnalyzeResumePrompt } from '@/lib/ai/prompts/analyzeResume'
import { callGemini, geminiErrorMessage } from '@/lib/ai/gemini'

interface AnalyzeResumeBody {
  resumeId: string
  targetRole?: string
  targetCompanySlug?: string
}

interface GeminiAnalysisResult {
  extracted_skills: string[]
  extracted_experience: Array<{ title: string; company: string; duration: string; description?: string }>
  extracted_education: Array<{ degree: string; institution: string; year: string; field?: string }>
  score_completeness: number
  score_skill_match: number
  score_presentation: number
  feedback_text: string
}

function parseAnalysisResponse(raw: string): GeminiAnalysisResult | null {
  if (!raw?.trim()) return null

  // Strip markdown code blocks if present
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned)
    // Validate required fields exist
    if (
      !Array.isArray(parsed.extracted_skills) ||
      typeof parsed.score_completeness !== 'number'
    ) {
      return null
    }
    return parsed as GeminiAnalysisResult
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Parse request body
  let body: AnalyzeResumeBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { resumeId, targetRole, targetCompanySlug } = body
  if (!resumeId) {
    return NextResponse.json({ error: 'resumeId is required.' }, { status: 400 })
  }

  const admin = await createAdminClient()

  // Load resume metadata — verify ownership
  const { data: resumeRow, error: resumeError } = await admin
    .from('resume_uploads')
    .select('id, user_id, storage_path, file_name')
    .eq('id', resumeId)
    .eq('user_id', user.id)       // RLS-equivalent: ensure ownership
    .single()

  if (resumeError || !resumeRow) {
    return NextResponse.json({ error: 'Resume not found.' }, { status: 404 })
  }

  // Download file from Supabase Storage
  const { data: fileData, error: downloadError } = await supabase.storage
    .from('resumes')
    .download(resumeRow.storage_path)

  if (downloadError || !fileData) {
    console.error('[resume/analyze] Download error:', downloadError?.message)
    return NextResponse.json(
      { error: 'Could not retrieve resume file. Please try uploading again.' },
      { status: 500 }
    )
  }

  // Determine MIME type from file name
  const mimeType = resumeRow.file_name.endsWith('.pdf')
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

  // Extract text from file
  let resumeText: string
  try {
    const buffer = Buffer.from(await fileData.arrayBuffer())
    resumeText   = await extractTextFromResume(buffer, mimeType)
  } catch (err) {
    console.error('[resume/analyze] Text extraction error:', err)
    return NextResponse.json(
      { error: 'Could not read resume content. Please ensure the file is not password-protected.' },
      { status: 422 }
    )
  }

  if (!resumeText || resumeText.trim().length < 100) {
    return NextResponse.json(
      { error: 'Resume appears to be empty or unreadable. Please try a different file.' },
      { status: 422 }
    )
  }

  // Resolve target company name from slug if provided
  let targetCompanyName: string | null = null
  if (targetCompanySlug) {
    const { data: mapping } = await admin
      .from('company_job_board_mappings')
      .select('company_name')
      .eq('company_slug', targetCompanySlug)
      .single()
    targetCompanyName = mapping?.company_name ?? null
  }

  // Build prompt and call Gemini
  const prompt = buildAnalyzeResumePrompt({
    resumeText,
    targetRole:    targetRole ?? null,
    targetCompany: targetCompanyName,
  })

  let analysisResult: GeminiAnalysisResult | null = null
  try {
    const raw = await callGemini(prompt)
    analysisResult = parseAnalysisResponse(raw)

    // Retry once if parsing failed
    if (!analysisResult) {
      const raw2 = await callGemini(prompt)
      analysisResult = parseAnalysisResponse(raw2)
    }
  } catch (err) {
    const statusCode = err instanceof Error && err.message.includes('429') ? 429 : 500
    return NextResponse.json({ error: geminiErrorMessage(err) }, { status: statusCode })
  }

  if (!analysisResult) {
    return NextResponse.json(
      { error: 'AI analysis returned an unexpected response. Please try again.' },
      { status: 500 }
    )
  }

  // Clamp scores to 0-100
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

  // Store analysis in database
  const { data: analysisRow, error: insertError } = await admin
    .from('resume_analyses')
    .insert({
      user_id:              user.id,
      resume_id:            resumeId,
      target_company_slug:  targetCompanySlug ?? null,
      target_role:          targetRole ?? null,
      extracted_skills:     analysisResult.extracted_skills,
      extracted_experience: analysisResult.extracted_experience,
      extracted_education:  analysisResult.extracted_education,
      score_completeness:   clamp(analysisResult.score_completeness),
      score_skill_match:    clamp(analysisResult.score_skill_match),
      score_presentation:   clamp(analysisResult.score_presentation),
      feedback_text:        analysisResult.feedback_text,
    })
    .select('*')
    .single()

  if (insertError || !analysisRow) {
    console.error('[resume/analyze] DB insert error:', insertError?.message)
    return NextResponse.json(
      { error: 'Could not save analysis. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ analysis: analysisRow })
}
