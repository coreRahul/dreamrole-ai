import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() ?? ''

  // Require at least 2 characters to avoid expensive full-table scans
  if (q.length < 2) {
    return NextResponse.json({ companies: [] })
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('company_job_board_mappings')
    .select('company_slug, company_name, greenhouse_slug, lever_slug')
    .ilike('company_name', `%${q}%`)
    .order('company_name', { ascending: true })
    .limit(10)

  if (error) {
    console.error('[company search] Supabase error:', error.message)
    return NextResponse.json(
      { error: 'Search temporarily unavailable. Please try again.' },
      { status: 500 }
    )
  }

  const companies = (data ?? []).map((row) => ({
    slug:         row.company_slug,
    name:         row.company_name,
    // Derive a readable source label for display
    source:       row.greenhouse_slug ? 'Greenhouse' : 'Lever',
    industry:     null as string | null,   // Phase 4 — not stored yet; nullable
    headquarters: null as string | null,
  }))

  return NextResponse.json({ companies })
}
