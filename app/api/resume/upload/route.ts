import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '@/lib/utils/resume-parser'

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Parse multipart form data
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data.' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 })
  }

  // Validate file type
  if (!ACCEPTED_MIME_TYPES.includes(file.type as typeof ACCEPTED_MIME_TYPES[number])) {
    return NextResponse.json(
      { error: 'Only PDF and DOCX files are supported.' },
      { status: 400 }
    )
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: 'File must be under 5 MB.' },
      { status: 400 }
    )
  }

  // Build a unique storage path: resumes/{userId}/{timestamp}_{filename}
  const timestamp   = Date.now()
  const safeName    = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${user.id}/${timestamp}_${safeName}`

  // Upload to Supabase Storage
  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await supabase.storage
    .from('resumes')
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert:      false,
    })

  if (uploadError) {
    console.error('[resume/upload] Storage error:', uploadError.message)
    return NextResponse.json(
      { error: 'File upload failed. Please try again.' },
      { status: 500 }
    )
  }

  // Deactivate any previous active resume for this user
  const admin = await createAdminClient()
  await admin
    .from('resume_uploads')
    .update({ is_active: false })
    .eq('user_id', user.id)
    .eq('is_active', true)

  // Insert metadata row
  const { data: resumeRow, error: dbError } = await admin
    .from('resume_uploads')
    .insert({
      user_id:         user.id,
      file_name:       file.name,
      storage_path:    storagePath,
      file_size_bytes: file.size,
      is_active:       true,
    })
    .select('id, file_name, storage_path, uploaded_at')
    .single()

  if (dbError || !resumeRow) {
    console.error('[resume/upload] DB error:', dbError?.message)
    return NextResponse.json(
      { error: 'Could not save resume metadata. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({
    resumeId:    resumeRow.id,
    fileName:    resumeRow.file_name,
    storagePath: resumeRow.storage_path,
    uploadedAt:  resumeRow.uploaded_at,
  })
}
