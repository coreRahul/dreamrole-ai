import { NextResponse, type NextRequest } from 'next/server'
import { getJobById } from '@/lib/jobs/fetcher'

type Params = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const job = await getJobById(id)
  if (!job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 })
  return NextResponse.json({ job })
}
