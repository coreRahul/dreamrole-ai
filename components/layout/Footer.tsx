'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export function Footer() {
  // Compute the year on the client only — avoids reading the clock
  // during server prerendering, which Next.js 16 disallows.
  const [year, setYear] = useState<number | null>(null)

  useEffect(() => {
    setYear(new Date().getFullYear())
  }, [])

  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-600 text-white text-xs font-bold">D</div>
            <span className="text-sm font-semibold text-gray-700">DreamRole AI</span>
          </div>
          <p className="text-xs text-gray-400 text-center">Job data sourced from Greenhouse and Lever. All listings link to original postings.</p>
          <nav className="flex items-center gap-4 text-xs text-gray-400">
            <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy</Link>
            <Link href="/terms"   className="hover:text-gray-600 transition-colors">Terms</Link>
            <span>© {year ?? ''} DreamRole AI</span>
          </nav>
        </div>
      </div>
    </footer>
  )
}
