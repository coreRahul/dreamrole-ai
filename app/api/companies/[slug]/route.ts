import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Params = { params: Promise<{ slug: string }> }

// POST /api/companies/[slug] — save a company to the user's dashboard
export async function POST(_request: NextRequest, { params }: Params) {
  const { slug } = await params
  const supabase  = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Confirm the company exists in our mapping table
  const { data: mapping, error: mappingError } = await supabase
    .from('company_job_board_mappings')
    .select('company_slug, company_name')
    .eq('company_slug', slug)
    .single()

  if (mappingError || !mapping) {
    return NextResponse.json(
      { error: 'Company not found. It may not be in our supported list yet.' },
      { status: 404 }
    )
  }

  // Upsert — safe to call multiple times without duplicating
  const { error } = await supabase
    .from('saved_companies')
    .upsert(
      {
        user_id:      user.id,
        company_slug: mapping.company_slug,
        company_name: mapping.company_name,
      },
      { onConflict: 'user_id,company_slug', ignoreDuplicates: true }
    )

  if (error) {
    console.error('[save company] Supabase error:', error.message)
    return NextResponse.json(
      { error: 'Could not save company. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ saved: true, slug })
}

// DELETE /api/companies/[slug] — remove a saved company
export async function DELETE(_request: NextRequest, { params }: Params) {
  const { slug } = await params
  const supabase  = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const { error } = await supabase
    .from('saved_companies')
    .delete()
    .eq('user_id', user.id)
    .eq('company_slug', slug)

  if (error) {
    console.error('[unsave company] Supabase error:', error.message)
    return NextResponse.json(
      { error: 'Could not remove company. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ saved: false, slug })
}

// GET /api/companies/[slug] — check if the current user has saved this company
export async function GET(_request: NextRequest, { params }: Params) {
  const { slug } = await params
  const supabase  = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ saved: false })
  }

  const { data } = await supabase
    .from('saved_companies')
    .select('id')
    .eq('user_id', user.id)
    .eq('company_slug', slug)
    .maybeSingle()

  return NextResponse.json({ saved: !!data })
}
