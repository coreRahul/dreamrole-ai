import { cn } from '@/lib/utils/cn'

interface CardProps {
  children: React.ReactNode
  className?: string
  /** Make the card horizontally padded and vertically spaced */
  padded?: boolean
}

export function Card({ children, className, padded = true }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 shadow-sm',
        padded && 'p-6',
        className
      )}
    >
      {children}
    </div>
  )
}

/** Thin divider line for use inside a Card */
export function CardDivider({ className }: { className?: string }) {
  return <div className={cn('border-t border-gray-100 -mx-6 my-4', className)} />
}
