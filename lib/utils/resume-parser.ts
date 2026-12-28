/**
 * Resume text extraction utility
 *
 * Extracts plain text from PDF and DOCX resume files.
 * Returns the extracted text as a string for AI analysis.
 *
 * Libraries:
 * - pdf-parse v2.x  — exports { PDFParse } (class-based API)
 * - mammoth          — exports { extractRawText }
 */

import type { ResumeMimeType } from '@/types/resume'

export const ACCEPTED_MIME_TYPES: ResumeMimeType[] = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

/** Validates a resume file before uploading */
export function validateResumeFile(
  file: File
): { valid: true } | { valid: false; error: string } {
  if (!ACCEPTED_MIME_TYPES.includes(file.type as ResumeMimeType)) {
    return { valid: false, error: 'Only PDF and DOCX files are supported.' }
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File must be under 5 MB.' }
  }
  return { valid: true }
}

/**
 * Extracts plain text from a resume file buffer.
 * Called server-side only after the file is uploaded to Supabase Storage.
 */
export async function extractTextFromResume(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  if (mimeType === 'application/pdf') {
    return extractFromPDF(buffer)
  }

  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractFromDOCX(buffer)
  }

  throw new Error(`Unsupported file type: ${mimeType}`)
}

async function extractFromPDF(buffer: Buffer): Promise<string> {
  // pdf-parse v2.x exports PDFParse as a named class
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PDFParse } = require('pdf-parse')
  const parser = new PDFParse()
  const result = await parser.parse(buffer)
  return result?.text ?? ''
}

async function extractFromDOCX(buffer: Buffer): Promise<string> {
  // mammoth ships its own types — extractRawText returns { value: string }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mammoth = require('mammoth')
  const result = await mammoth.extractRawText({ buffer })
  return result?.value ?? ''
}
