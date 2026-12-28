/**
 * Central Gemini AI client
 *
 * ALL Gemini API calls go through this file.
 * - Model is read from GEMINI_MODEL env var — never hardcoded
 * - Errors are caught and classified here — callers get typed errors
 * - API key stays server-side only
 *
 * SDK: @google/genai v3.x
 * Usage: new GoogleGenAI({ apiKey }) then ai.models.generateContent(...)
 */

import { GoogleGenAI } from '@google/genai'

// ── Error types ───────────────────────────────────────────────────────────────

export class GeminiRateLimitError extends Error {
  constructor() {
    super('Analysis temporarily unavailable — please try again in a moment.')
    this.name = 'GeminiRateLimitError'
  }
}

export class GeminiModelNotFoundError extends Error {
  constructor(model: string) {
    super(`Gemini model "${model}" is not available. Update the GEMINI_MODEL environment variable.`)
    this.name = 'GeminiModelNotFoundError'
  }
}

export class GeminiServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GeminiServiceError'
  }
}

// ── Client factory ────────────────────────────────────────────────────────────

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey === 'placeholder' || apiKey === 'your_gemini_api_key_here') {
    throw new GeminiServiceError('GEMINI_API_KEY is not configured.')
  }
  return new GoogleGenAI({ apiKey })
}

function getModel(): string {
  return process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite'
}

// ── Core call with error handling ─────────────────────────────────────────────

/**
 * Send a prompt to Gemini and return the text response.
 * Retries once on 500 errors. Never retries on 429 or 404.
 */
export async function callGemini(prompt: string): Promise<string> {
  const model = getModel()

  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      const ai       = getClient()
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      })

      const text = response.text ?? ''
      return text

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)

      // 429 — rate limit exceeded
      if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
        throw new GeminiRateLimitError()
      }

      // 404 — model not found (deprecated or wrong name)
      if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
        throw new GeminiModelNotFoundError(model)
      }

      // 500 — retry once
      if (attempt === 0 && (msg.includes('500') || msg.toLowerCase().includes('server'))) {
        await new Promise<void>((r) => setTimeout(r, 2000))
        continue
      }

      throw new GeminiServiceError(`Gemini request failed: ${msg}`)
    }
  }

  throw new GeminiServiceError('Gemini request failed after retry.')
}

// ── User-facing error message helper ─────────────────────────────────────────

export function geminiErrorMessage(err: unknown): string {
  if (err instanceof GeminiRateLimitError) {
    return 'Analysis temporarily unavailable. Please try again in a moment.'
  }
  if (err instanceof GeminiModelNotFoundError) {
    return 'AI service unavailable. Please contact support.'
  }
  if (err instanceof GeminiServiceError && err.message.includes('GEMINI_API_KEY')) {
    return 'AI features are not configured yet.'
  }
  return 'Something went wrong. Please try again.'
}
