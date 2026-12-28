import { cn } from '@/lib/utils/cn'
import { getCompanyInitials, getCompanyColor } from '@/lib/utils/company-avatar'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

interface CompanyAvatarProps {
  companyName: string
  size?: AvatarSize
  className?: string
}

const sizeClasses: Record<AvatarSize, { container: string; text: string }> = {
  xs: { container: 'h-7 w-7',   text: 'text-xs font-semibold' },
  sm: { container: 'h-9 w-9',   text: 'text-xs font-bold' },
  md: { container: 'h-11 w-11', text: 'text-sm font-bold' },
  lg: { container: 'h-14 w-14', text: 'text-base font-bold' },
  xl: { container: 'h-20 w-20', text: 'text-xl font-bold' },
}

/**
 * Displays a company's initials in a colored circle.
 * No external logo API — always works, never breaks.
 * Color and initials are deterministic: same name = same appearance everywhere.
 */
export function CompanyAvatar({ companyName, size = 'md', className }: CompanyAvatarProps) {
  const initials = getCompanyInitials(companyName)
  const { bg, text } = getCompanyColor(companyName)
  const { container, text: textSize } = sizeClasses[size]

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-xl shrink-0',
        bg,
        text,
        container,
        textSize,
        className
      )}
      aria-label={`${companyName} logo`}
      title={companyName}
    >
      {initials}
    </div>
  )
}
