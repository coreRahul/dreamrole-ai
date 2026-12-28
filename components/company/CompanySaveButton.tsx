'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark, BookmarkCheck } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

interface CompanySaveButtonProps {
  slug: string
  companyName: string
  initialSaved: boolean
  /** If true, clicking redirects to login instead of saving */
  requiresAuth: boolean
}

export function CompanySaveButton({
  slug,
  companyName,
  initialSaved,
  requiresAuth,
}: CompanySaveButtonProps) {
  const router  = useRouter()
  const [saved, setSaved]     = useState(initialSaved)
  const [loading, setLoading] = useState(false)

  async function toggle() {
    if (requiresAuth) {
      router.push(`/auth/login?redirectTo=/companies/${slug}`)
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/companies/${slug}`, {
        method: saved ? 'DELETE' : 'POST',
      })
      if (res.ok) setSaved(!saved)
    } catch {
      // silent fail
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      aria-label={saved ? `Unsave ${companyName}` : `Save ${companyName}`}
      className={cn(
        'flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
        saved
          ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
          : 'bg-gray-100 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600',
        loading && 'opacity-50 cursor-not-allowed'
      )}
    >
      {saved
        ? <><BookmarkCheck className="h-4 w-4" /> Saved</>
        : <><Bookmark className="h-4 w-4" /> Save company</>
      }
    </button>
  )
}
