import { motion } from 'framer-motion'
import { HOVER_COLOR_TRANSITION, TAP_PRESS, spring } from '../utils/motion'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

interface SegmentedToggleProps<T extends string> {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Wajib unik per grup toggle agar thumb tidak melompat antar grup. */
  layoutId: string
  ariaLabel: string
  /** Grid 3 kolom selebar kontainer (dipakai pemilih parameter TrendChart). */
  fullWidth?: boolean
  buttonClassName?: string
  className?: string
}

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  fullWidth = false,
  buttonClassName = 'px-3 py-1',
  className = '',
}: SegmentedToggleProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`${
        fullWidth ? 'grid grid-cols-3 gap-1' : 'inline-flex'
      } rounded-full bg-[#F1F5F9] p-1 ${className}`}
    >
      {options.map((option) => {
        const isActive = value === option.value
        return (
          <motion.button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={isActive}
            whileTap={TAP_PRESS}
            className={`relative cursor-pointer rounded-full text-xs ${HOVER_COLOR_TRANSITION} ${buttonClassName} ${
              isActive
                ? 'font-semibold text-[#0F172A]'
                : 'font-medium text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={spring.snappy}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-white shadow-2xs"
              />
            )}
            <span className="relative">{option.label}</span>
          </motion.button>
        )
      })}
    </div>
  )
}
