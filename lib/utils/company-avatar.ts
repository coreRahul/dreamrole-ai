/**
 * Generates initials and a consistent background color from a company name.
 * The same company name always produces the same color — derived from the name,
 * not random — so it looks consistent across page loads and users.
 */

/** Extract up to 2 initials from a company name */
export function getCompanyInitials(name: string): string {
  if (!name?.trim()) return '?'

  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, '') // strip punctuation
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) return '?'
  if (words.length === 1) {
    // Single word: use first two letters (e.g. "Stripe" → "ST")
    return words[0].substring(0, 2).toUpperCase()
  }
  // Multiple words: first letter of first two words (e.g. "Open AI" → "OA")
  return (words[0][0] + words[1][0]).toUpperCase()
}

/**
 * Tailwind background + text color pairs.
 * 10 options — chosen for good contrast and professional appearance.
 */
const COLOR_PAIRS = [
  { bg: 'bg-indigo-600',  text: 'text-white' },
  { bg: 'bg-violet-600',  text: 'text-white' },
  { bg: 'bg-blue-600',    text: 'text-white' },
  { bg: 'bg-sky-500',     text: 'text-white' },
  { bg: 'bg-teal-600',    text: 'text-white' },
  { bg: 'bg-emerald-600', text: 'text-white' },
  { bg: 'bg-orange-500',  text: 'text-white' },
  { bg: 'bg-rose-600',    text: 'text-white' },
  { bg: 'bg-pink-600',    text: 'text-white' },
  { bg: 'bg-amber-500',   text: 'text-white' },
]

/**
 * Returns a color pair derived deterministically from the company name.
 * "Stripe" will always get the same color on every device and session.
 */
export function getCompanyColor(name: string): { bg: string; text: string } {
  if (!name?.trim()) return COLOR_PAIRS[0]

  // Simple hash: sum of char codes, then mod by number of color options
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % COLOR_PAIRS.length
  }
  return COLOR_PAIRS[hash]
}
