'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Spinner } from '@/components/ui/Spinner'

interface AuthGuardProps {
  children: React.ReactNode
  /** Where to redirect if not authenticated. Defaults to /auth/login */
  redirectTo?: string
}

/**
 * Client-side auth guard.
 *
 * Wraps page content that requires a logged-in user.
 * Shows a spinner while checking auth state, then either renders
 * the children or redirects to the login page.
 *
 * Note: middleware.ts handles server-side protection — this component
 * provides an extra client-side check and loading state to prevent
 * a flash of unauthenticated content.
 */
export function AuthGuard({ children, redirectTo = '/auth/login' }: AuthGuardProps) {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading')

  useEffect(() => {
    // Client created inside the effect only — never during render/prerender
    const supabase = createClient()

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setStatus('authenticated')
      } else {
        setStatus('unauthenticated')
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setStatus('authenticated')
        } else {
          setStatus('unauthenticated')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status === 'unauthenticated') {
      const currentPath = window.location.pathname
      router.push(`${redirectTo}?redirectTo=${encodeURIComponent(currentPath)}`)
    }
  }, [status, redirectTo, router])

  if (status === 'loading') {
    return <Spinner fullPage size="lg" />
  }

  if (status === 'unauthenticated') {
    // Render nothing while redirect is in progress
    return null
  }

  return <>{children}</>
}
