import { cn } from '@/lib/utils/cn'

type BadgeVariant =
  | 'default'
  | 'critical'
  | 'important'
  | 'nice_to_have'
  | 'matched'
  | 'source'
  | 'remote'
  | 'hybrid'
  | 'onsite'

interface BadgeProps {
  children: React.ReactNode
  variant?: BadgeVariant
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  default:      'bg-gray-100 text-gray-700',
  critical:     'bg-red-100 text-red-700',
  important:    'bg-orange-100 text-orange-700',
  nice_to_have: 'bg-gray-100 text-gray-600',
  matched:      'bg-green-100 text-green-700',
  source:       'bg-blue-50 text-blue-600',
  remote:       'bg-teal-100 text-teal-700',
  hybrid:       'bg-purple-100 text-purple-700',
  onsite:       'bg-gray-100 text-gray-700',
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
