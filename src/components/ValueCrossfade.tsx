import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { duration, ease } from '../utils/motion'

interface ValueCrossfadeProps {
  /** Kunci perubahan nilai (mis. angka terformat). */
  valueKey: string
  children: ReactNode
  /** Matikan crossfade untuk dataset besar (mis. rentang 30 hari). */
  disabled?: boolean
  className?: string
}

/**
 * Crossfade angka tanpa count-up; nilai lama dan baru ditumpuk di sel grid agar layout stabil.
 */
export function ValueCrossfade({
  valueKey,
  children,
  disabled = false,
  className = '',
}: ValueCrossfadeProps) {
  const shouldReduce = useReducedMotion()

  if (disabled) {
    return <span className={className}>{children}</span>
  }

  return (
    <span className={`inline-grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span
          key={valueKey}
          className="[grid-area:1/1]"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={
            shouldReduce
              ? { duration: duration.reduced }
              : { duration: duration.base, ease: ease.out }
          }
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
