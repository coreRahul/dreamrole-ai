import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import type { RoadmapStatus } from '@/types/roadmap'

type Params = { params: Promise<{ itemId: string }> }

const VALID_STATUSES: RoadmapStatus[] = ['not_started', 'in_progress', 'completed']

interface UpdateBody {
  status: RoadmapStatus
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { itemId } = await params

  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Parse body
  let body: UpdateBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { status } = body
  if (!status || !VALID_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: 'status must be one of: not_started, in_progress, completed.' },
      { status: 400 }
    )
  }

  const admin = await createAdminClient()

  // Verify the roadmap item exists AND belongs to this user
  const { data: existing } = await admin
    .from('roadmap_items')
    .select('id, user_id')
    .eq('id', itemId)
    .eq('user_id', user.id)
    .single()

  if (!existing) {
    return NextResponse.json(
      { error: 'Roadmap item not found or not accessible.' },
      { status: 404 }
    )
  }

  // Update the status
  const { data: updated, error } = await admin
    .from('roadmap_items')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', itemId)
    .eq('user_id', user.id)
    .select('*')
    .single()

  if (error || !updated) {
    console.error('[roadmap/status] Update error:', error?.message)
    return NextResponse.json(
      { error: 'Could not update progress. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ item: updated })
}
