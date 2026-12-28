import { NextResponse, type NextRequest } from 'next/server'
import { extractSkillsFromDescription } from '@/lib/ai/extract-skills'
import { geminiErrorMessage } from '@/lib/ai/gemini'

export async function POST(request: NextRequest) {
  try {
    const { description } = await request.json()
    if (!description || typeof description !== 'string') {
      return NextResponse.json({ error: 'description is required.' }, { status: 400 })
    }
    const skills = await extractSkillsFromDescription(description)
    return NextResponse.json({ skills })
  } catch (err) {
    return NextResponse.json(
      { error: geminiErrorMessage(err) },
      { status: 500 }
    )
  }
}
