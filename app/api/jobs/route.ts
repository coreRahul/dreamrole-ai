import { NextResponse, type NextRequest } from 'next/server'
import { getGeneralFeed } from '@/lib/jobs/fetcher'

export async function GET(_request: NextRequest) {
  const jobs = await getGeneralFeed()
  return NextResponse.json({ jobs })
}
