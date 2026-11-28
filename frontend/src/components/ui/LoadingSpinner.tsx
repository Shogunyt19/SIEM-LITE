import { clsx } from 'clsx'

interface Props {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function LoadingSpinner({ size = 'md', className }: Props) {
  const sizeClass = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
  }[size]

  return (
    <div className={clsx('flex items-center justify-center', className)}>
      <div
        className={clsx(
          sizeClass,
          'rounded-full border-siem-border border-t-siem-accent animate-spin'
        )}
      />
    </div>
  )
}
