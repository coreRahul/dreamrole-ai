'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bookmark, BookmarkCheck, Building2, MapPin } from 'lucide-react'
import { CompanyAvatar } from './CompanyAvatar'
import { cn } from '@/lib/utils/cn'

interface CompanyCardProps {
  slug: string
  name: string
  industry?: string | null
  headquarters?: string | null
  source?: string | null
  /** Whether the current user has already saved this company */
  initialSaved?: boolean
  /** If false, hide the save button (e.g. on dashboard where it's already saved) */
  showSave?: boolean
}

export function CompanyCard({
  slug,
  name,
  industry,
  headquarters,
  source,
  initialSaved = false,
  showSave = true,
}: CompanyCardProps) {
  const [saved, setSaved]     = useState(initialSaved)
  const [loading, setLoading] = useState(false)

  async function toggleSave(e: React.MouseEvent) {
    // Prevent the card link from triggering
    e.preventDefault()
    e.stopPropagation()

    setLoading(true)
    try {
      const method = saved ? 'DELETE' : 'POST'
      const res = await fetch(`/api/companies/${slug}`, { method })
      if (res.ok) {
        setSaved(!saved)
      }
    } catch {
      // Silent fail — the UI stays optimistic
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="group relative bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200">
      <Link href={`/companies/${slug}`} className="block p-5">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <CompanyAvatar companyName={name} size="md" />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
              {name}
            </h3>

            {industry && (
              <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                <Building2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{industry}</span>
              </div>
            )}

            {headquarters && (
              <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{headquarters}</span>
              </div>
            )}

            {source && (
              <span className="mt-2 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                {source}
              </span>
            )}
          </div>

          {/* Save button */}
          {showSave && (
            <button
              onClick={toggleSave}
              disabled={loading}
              aria-label={saved ? `Unsave ${name}` : `Save ${name}`}
              className={cn(
                'shrink-0 p-2 rounded-lg transition-colors',
                saved
                  ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                  : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50',
                loading && 'opacity-50 cursor-not-allowed'
              )}
            >
              {saved
                ? <BookmarkCheck className="h-4 w-4" />
                : <Bookmark className="h-4 w-4" />
              }
            </button>
          )}
        </div>
      </Link>
    </div>
  )
}
