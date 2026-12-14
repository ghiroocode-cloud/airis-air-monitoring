import { animate, useReducedMotion } from 'framer-motion'
import { Wind } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { HourlyDataPoint } from '../types/airQuality'
import { formatMetricValue, getIndicatorStyle } from '../utils/airIndicator'

interface AnimatedNumberProps {
  value: number | null
  decimals?: number
  duration?: number
}

export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 0.85,
}: AnimatedNumberProps) {
  const shouldReduceMotion = useReducedMotion()
  const [display, setDisplay] = useState<number>(0)
  const prevValueRef = useRef<number>(0)

  useEffect(() => {
    if (value === null || Number.isNaN(value)) {
      prevValueRef.current = 0
      return
    }
    if (shouldReduceMotion) {
      prevValueRef.current = value
      return
    }

    const from = prevValueRef.current
    const controls = animate(from, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        prevValueRef.current = latest
        setDisplay(latest)
      },
      onComplete() {
        prevValueRef.current = value
        setDisplay(value)
      },
    })

    return () => {
      controls.stop()
    }
  }, [value, duration, shouldReduceMotion])

  if (value === null || Number.isNaN(value)) {
    return <>—</>
  }

  const shown = shouldReduceMotion ? value : display
  return <>{formatMetricValue(shown, decimals)}</>
}

interface AqiStatusCardProps {
  current: HourlyDataPoint
  compact?: boolean
}

export function AqiStatusCard({
  current,
  compact = false,
}: AqiStatusCardProps) {
  const indicatorStyle = getIndicatorStyle(current.indicator)
  const hasAqi = current.aqi !== null && !Number.isNaN(current.aqi)
  const hasPm25 = current.pm25 !== null && !Number.isNaN(current.pm25)
  const formattedClock = current.timeLabel.replace(':', '.')

  return (
    <div
      role="region"
      aria-label={`Indeks Kualitas Udara: ${current.indicator}`}
      className={`airis-glass-aqi relative overflow-hidden rounded-2xl border border-white/45 text-white ${indicatorStyle.cardGradient} ${
        compact ? 'p-4' : 'px-5 py-4 sm:px-6 sm:py-5'
      }`}
    >
      {/* Efek kilau diagonal kartu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0.08)_38%,rgba(255,255,255,0)_62%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full bg-white/15 blur-2xl"
      />

      <div className="relative z-10 flex items-center justify-between gap-3 [text-shadow:0_1px_1px_rgba(15,23,42,0.12)]">
        <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.01em] text-white/95 sm:text-[13px]">
          <Wind
            className="h-4 w-4 shrink-0 text-white/90"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Indeks Kualitas Udara</span>
        </p>
        <span className="text-xs font-medium text-white/90">PM2.5</span>
      </div>

      <div
        className={`relative z-10 flex items-center justify-between gap-3 [text-shadow:0_1px_2px_rgba(15,23,42,0.14)] ${
          compact ? 'mt-3' : 'mt-3.5 sm:gap-5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div
            className={`flex shrink-0 flex-col items-center justify-center rounded-xl border border-white/45 bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-md ${
              compact ? 'min-w-[60px] px-2.5 py-2' : 'min-w-[76px] px-3.5 py-2.5'
            }`}
          >
            <span
              className={`font-bold leading-none tracking-[-0.02em] tabular-nums ${
                compact ? 'text-[24px]' : 'text-[28px] sm:text-[32px]'
              } ${hasAqi ? 'text-white' : 'text-white/75'}`}
            >
              <AnimatedNumber value={current.aqi} decimals={0} />
            </span>
            <span className="mt-1 text-[10px] font-semibold tracking-wider text-white/90 uppercase">
              AQI
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-white/85">Status</p>
            <p
              className={`truncate font-bold leading-tight tracking-[-0.02em] text-white ${
                compact ? 'text-[22px]' : 'text-[26px] sm:text-[32px]'
              }`}
            >
              {current.indicator}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {hasPm25 ? (
            <p className="flex items-baseline justify-end gap-1.5 tabular-nums">
              <span
                className={`font-bold leading-none tracking-[-0.02em] text-white ${
                  compact ? 'text-[24px]' : 'text-[28px] sm:text-[34px]'
                }`}
              >
                <AnimatedNumber value={current.pm25} decimals={1} />
              </span>
              <span className="text-xs font-medium text-white/90 sm:text-sm">
                µg/m³
              </span>
            </p>
          ) : (
            <span
              className={`font-bold leading-none text-white/75 tabular-nums ${
                compact ? 'text-[24px]' : 'text-[28px] sm:text-[34px]'
              }`}
            >
              —
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 mt-3.5 border-t border-white/25 pt-2.5">
        <p className="text-[11px] font-medium text-white/90 tabular-nums [text-shadow:0_1px_1px_rgba(15,23,42,0.1)]">
          Pembaruan terakhir: {current.dayName}, {current.dateLabel}{' '}
          {formattedClock} WIB
        </p>
      </div>
    </div>
  )
}