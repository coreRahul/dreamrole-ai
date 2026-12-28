import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { buildGenerateRoadmapPrompt } from '@/lib/ai/prompts/generateRoadmap'
import { callGemini, geminiErrorMessage } from '@/lib/ai/gemini'
import type { MissingSkill, LearningResource, RoadmapStatus, SkillPriority } from '@/types/roadmap'

interface GenerateRequestBody {
  gapResultId: string
}

interface GeminiRoadmapItem {
  skill_name:      string
  priority:        SkillPriority
  estimated_hours: number
  order_index:     number
  resources:       LearningResource[]
}

const VALID_PRIORITIES: SkillPriority[] = ['critical', 'important', 'nice_to_have']

function parseRoadmapResponse(raw: string): GeminiRoadmapItem[] | null {
  if (!raw?.trim()) return null

  // Strip markdown code blocks if present
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned)
    if (!Array.isArray(parsed) || parsed.length === 0) return null

    // Validate and sanitize each item
    const items: GeminiRoadmapItem[] = []
    parsed.forEach((item) => {
      if (
        typeof item?.skill_name === 'string' &&
        item.skill_name.trim() &&
        typeof item?.estimated_hours === 'number' &&
        Array.isArray(item?.resources)
      ) {
        items.push({
          skill_name:      item.skill_name.trim(),
          priority:        VALID_PRIORITIES.includes(item.priority)
            ? item.priority
            : 'nice_to_have',
          estimated_hours: Math.max(5, Math.min(100, Math.round(item.estimated_hours))),
          order_index:     typeof item.order_index === 'number' ? item.order_index : items.length + 1,
          resources:       (item.resources as LearningResource[])
            .filter((r) => typeof r?.title === 'string' && typeof r?.url === 'string')
            .slice(0, 4),
        })
      }
    })

    return items.length > 0 ? items.sort((a, b) => a.order_index - b.order_index) : null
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

  // Parse body
  let body: GenerateRequestBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { gapResultId } = body
  if (!gapResultId) {
    return NextResponse.json({ error: 'gapResultId is required.' }, { status: 400 })
  }

  const admin = await createAdminClient()

  // Load gap result — verify ownership
  const { data: gapResult, error: gapError } = await admin
    .from('skill_gap_results')
    .select('id, user_id, target_company_slug, target_role, missing_skills')
    .eq('id', gapResultId)
    .eq('user_id', user.id)
    .single()

  if (gapError || !gapResult) {
    return NextResponse.json(
      { error: 'Skill gap result not found. Run the Skill Gap Analyzer first.' },
      { status: 404 }
    )
  }

  const missingSkills: MissingSkill[] = gapResult.missing_skills ?? []
  if (!Array.isArray(missingSkills) || missingSkills.length === 0) {
    return NextResponse.json(
      { error: 'No missing skills found in the gap result — nothing to build a roadmap from.' },
      { status: 422 }
    )
  }

  // Resolve company name for prompt context
  const { data: mapping } = await admin
    .from('company_job_board_mappings')
    .select('company_name')
    .eq('company_slug', gapResult.target_company_slug)
    .single()
  const companyName = mapping?.company_name ?? null

  // Build prompt and call Gemini
  const prompt = buildGenerateRoadmapPrompt({
    missingSkills,
    targetRole:    gapResult.target_role,
    targetCompany: companyName,
  })

  let roadmapItems: GeminiRoadmapItem[] | null = null
  try {
    const raw = await callGemini(prompt)
    roadmapItems = parseRoadmapResponse(raw)

    // Retry once if parsing failed
    if (!roadmapItems) {
      const raw2 = await callGemini(prompt)
      roadmapItems = parseRoadmapResponse(raw2)
    }
  } catch (err) {
    const statusCode = err instanceof Error && err.message.includes('429') ? 429 : 500
    return NextResponse.json({ error: geminiErrorMessage(err) }, { status: statusCode })
  }

  if (!roadmapItems) {
    return NextResponse.json(
      { error: 'AI roadmap generation returned an unexpected response. Please try again.' },
      { status: 500 }
    )
  }

  // Regenerate clean: delete existing roadmap items for this gap result
  await admin
    .from('roadmap_items')
    .delete()
    .eq('user_id', user.id)
    .eq('gap_result_id', gapResultId)

  // Insert new roadmap items
  const rows = roadmapItems.map((item, idx) => ({
    user_id:         user.id,
    gap_result_id:   gapResultId,
    skill_name:      item.skill_name,
    priority:        item.priority,
    estimated_hours: item.estimated_hours,
    resources:       item.resources,
    status:          'not_started' as RoadmapStatus,
    order_index:     idx + 1,
  }))

  const { data: insertedRows, error: insertError } = await admin
    .from('roadmap_items')
    .insert(rows)
    .select('*')
    .order('order_index', { ascending: true })

  if (insertError || !insertedRows) {
    console.error('[roadmap/generate] DB insert error:', insertError?.message)
    return NextResponse.json(
      { error: 'Could not save roadmap. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ items: insertedRows })
}
