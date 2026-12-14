import { animate, motion, useReducedMotion } from 'framer-motion'
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts'
import { formatMetricValue } from '../utils/airIndicator'

export interface SparklinePoint {
  idx: number
  label: string
  value: number | null
}

export interface ThresholdSegment {
  flex: number
  color: string
}

export interface ThresholdBarConfig {
  markerPercent: number
  markerLabel: string | null
  segments: ThresholdSegment[]
}

interface MetricCardProps {
  label: string
  subtitle?: string
  value: string
  numericValue?: number | null
  decimals?: number
  unit: string
  isNull: boolean
  badgeLabel?: string
  badgeClassName?: string
  deltaText?: string
  deltaClassName?: string
  sparklineData?: SparklinePoint[]
  sparklineColor?: string
  sparklineTimeLabels?: [string, string, string]
  thresholdBar?: ThresholdBarConfig
  referenceText?: string
  compact?: boolean
  isSelected?: boolean
  isRevealed?: boolean
  animIndex?: number
  onSelect?: () => void
  selectTitle?: string
}

interface SparklineTooltipPayloadItem {
  value?: number | null
  payload?: SparklinePoint
}

interface SparklineGlassTooltipProps {
  active?: boolean
  payload?: SparklineTooltipPayloadItem[]
  unit: string
  decimals: number
  color: string
  compact?: boolean
}

function SparklineGlassTooltip({
  active,
  payload,
  unit,
  decimals,
  color,
  compact = false,
}: SparklineGlassTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]
  const rawVal = item.value
  const point = item.payload
  if (rawVal === null || rawVal === undefined || Number.isNaN(rawVal)) {
    return null
  }

  const timeText = point?.label ? point.label.replace(':', '.') : ''

  return (
    <div
      className={`airis-glass-panel pointer-events-none whitespace-nowrap rounded-xl ring-1 ring-[#0F172A]/8 ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      }`}
    >
      {timeText && (
        <p className="text-[9px] leading-none font-medium text-[#475569] tabular-nums">
          {timeText} WIB
        </p>
      )}
      <div className="mt-1 flex items-center gap-1.5 leading-none tabular-nums">
        <span
          aria-hidden="true"
          className="airis-aura-dot !h-1.5 !w-1.5 shrink-0"
          style={{ '--aura-color': color } as CSSProperties}
        />
        <span
          className={`font-bold text-[#0F172A] ${
            compact ? 'text-[11px]' : 'text-xs'
          }`}
        >
          {formatMetricValue(rawVal, decimals)}
        </span>
        <span className="text-[10px] font-medium text-[#475569]">{unit}</span>
      </div>
    </div>
  )
}

interface CountUpValueProps {
  numericValue?: number | null
  fallbackText: string
  decimals: number
  active: boolean
  delay: number
}

function CountUpValue({
  numericValue,
  fallbackText,
  decimals,
  active,
  delay,
}: CountUpValueProps) {
  const shouldReduceMotion = useReducedMotion()
  const hasNumeric =
    numericValue !== undefined &&
    numericValue !== null &&
    !Number.isNaN(numericValue)
  const [display, setDisplay] = useState<number>(0)
  const prevValueRef = useRef<number>(0)
  const hasRevealedOnceRef = useRef<boolean>(false)

  useEffect(() => {
    if (!hasNumeric || !active) return
    if (shouldReduceMotion) {
      prevValueRef.current = numericValue
      hasRevealedOnceRef.current = true
      return
    }

    const from = hasRevealedOnceRef.current ? prevValueRef.current : 0
    const startDelay = hasRevealedOnceRef.current ? 0 : delay
    hasRevealedOnceRef.current = true

    const controls = animate(from, numericValue, {
      duration: 0.85,
      delay: startDelay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        prevValueRef.current = latest
        setDisplay(latest)
      },
      onComplete() {
        prevValueRef.current = numericValue
        setDisplay(numericValue)
      },
    })

    return () => {
      controls.stop()
    }
  }, [active, delay, hasNumeric, numericValue, shouldReduceMotion])

  if (!hasNumeric) return <>{fallbackText}</>
  if (shouldReduceMotion) return <>{formatMetricValue(numericValue, decimals)}</>
  if (!active) return <>{formatMetricValue(0, decimals)}</>
  return <>{formatMetricValue(display, decimals)}</>
}

export function MetricCard({
  label,
  subtitle,
  value,
  numericValue,
  decimals = 0,
  unit,
  isNull,
  badgeLabel,
  badgeClassName,
  deltaText,
  deltaClassName,
  sparklineData = [],
  sparklineColor = '#D97706',
  sparklineTimeLabels,
  thresholdBar,
  referenceText,
  compact = false,
  isSelected = false,
  isRevealed = true,
  animIndex = 0,
  onSelect,
  selectTitle,
}: MetricCardProps) {
  const shouldReduceMotion = useReducedMotion()

  const { hasSparkline, yDomain, baselineSparkData } = useMemo(() => {
    const vals = sparklineData
      .map((p) => p.value)
      .filter((v): v is number => v !== null && !Number.isNaN(v))

    if (vals.length < 2) {
      return {
        hasSparkline: false,
        yDomain: [0, 1] as [number, number],
        baselineSparkData: sparklineData,
      }
    }

    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const mid = (min + max) / 2
    const pad =
      max === min ? Math.max(Math.abs(min) * 0.1, 1) : (max - min) * 0.12

    const flat = sparklineData.map((p) => ({
      ...p,
      value: p.value !== null && !Number.isNaN(p.value) ? mid : null,
    }))

    return {
      hasSparkline: true,
      yDomain: [min - pad, max + pad] as [number, number],
      baselineSparkData: flat,
    }
  }, [sparklineData])

  const activeSparkData =
    isRevealed || shouldReduceMotion ? sparklineData : baselineSparkData

  const clampedMarker = thresholdBar
    ? Math.min(96, Math.max(4, thresholdBar.markerPercent))
    : 0
  const clampedLabelPos = thresholdBar
    ? Math.min(88, Math.max(12, thresholdBar.markerPercent))
    : 0

  const cardDelay = compact ? 0 : animIndex * 0.055
  const barDelay = compact ? 0.06 : 0.16 + animIndex * 0.055

  const baseCardClass = `relative flex w-full flex-col justify-between rounded-xl border bg-white text-left transition-colors duration-200 hover:z-20 hover:shadow-[0_14px_30px_-10px_rgba(15,23,42,0.12)] ${
    compact ? 'p-3' : 'p-4 sm:p-5'
  } ${
    isSelected
      ? 'border-[#0F766E] ring-1 ring-[#0F766E]/25'
      : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
  } ${
    onSelect
      ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]'
      : ''
  }`

  const cardMotionProps = {
    initial: shouldReduceMotion
      ? false
      : { opacity: 0, y: compact ? 8 : 18 },
    animate: isRevealed
      ? { opacity: 1, y: 0 }
      : { opacity: 0, y: compact ? 8 : 18 },
    transition: {
      duration: 0.48,
      delay: cardDelay,
      ease: [0.16, 1, 0.3, 1] as const,
    },
    whileHover: shouldReduceMotion
      ? undefined
      : {
          scale: compact ? 1.018 : 1.024,
          y: compact ? -2 : -3,
          transition: { type: 'spring' as const, stiffness: 360, damping: 24 },
        },
    whileTap:
      onSelect && !shouldReduceMotion
        ? { scale: 0.99, transition: { duration: 0.1 } }
        : undefined,
  }

  const cardBody = compact ? (
    <>
      <div>
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-xs font-bold tracking-[-0.01em] text-[#0F172A]">
            {label}
          </span>
          {badgeLabel && (
            <span
              className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-semibold ${badgeClassName ?? ''}`}
            >
              {badgeLabel}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 text-[10px] leading-tight text-[#64748B]">
            {subtitle}
          </p>
        )}
      </div>

      <div className="my-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 shrink-0 leading-none">
          <span
            className={`text-[17px] font-bold tracking-[-0.02em] tabular-nums ${
              isNull ? 'text-[#94A3B8]' : 'text-[#0F172A]'
            }`}
          >
            <CountUpValue
              numericValue={numericValue}
              fallbackText={value}
              decimals={decimals}
              active={isRevealed}
              delay={cardDelay}
            />
          </span>
          {!isNull && (
            <span className="ml-1 text-[10px] font-medium text-[#64748B]">
              {unit}
            </span>
          )}
        </div>

        {hasSparkline && (
          <div className="relative h-7 w-[60px] shrink-0 cursor-crosshair">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={activeSparkData}
                margin={{ top: 4, right: 3, bottom: 4, left: 3 }}
              >
                <YAxis hide domain={yDomain} />
                <Tooltip
                  cursor={{
                    stroke: sparklineColor,
                    strokeWidth: 1,
                    strokeDasharray: '2 2',
                    strokeOpacity: 0.45,
                  }}
                  allowEscapeViewBox={{ x: true, y: true }}
                  position={{ x: -28, y: -44 }}
                  wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                  content={
                    <SparklineGlassTooltip
                      unit={unit}
                      decimals={decimals}
                      color={sparklineColor}
                      compact
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={sparklineColor}
                  strokeWidth={1.75}
                  dot={false}
                  activeDot={{
                    r: 3.5,
                    fill: sparklineColor,
                    stroke: '#FFFFFF',
                    strokeWidth: 2,
                  }}
                  connectNulls
                  isAnimationActive={!shouldReduceMotion}
                  animationDuration={750}
                  animationEasing="ease-in-out"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {thresholdBar && (
        <div className="pt-1.5">
          <div className="relative mb-2 h-3">
            {thresholdBar.markerLabel && (
              <motion.span
                initial={
                  shouldReduceMotion
                    ? false
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                animate={
                  isRevealed
                    ? { left: `${clampedLabelPos}%`, x: '-50%', opacity: 1 }
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                transition={{
                  duration: 0.85,
                  delay: barDelay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute bottom-0 whitespace-nowrap text-[9px] leading-none font-semibold text-[#334155] tabular-nums"
              >
                {thresholdBar.markerLabel}
              </motion.span>
            )}
          </div>
          <div className="relative flex h-1.5 w-full overflow-visible">
            <motion.div
              initial={shouldReduceMotion ? false : { scaleX: 0 }}
              animate={isRevealed ? { scaleX: 1 } : { scaleX: 0 }}
              transition={{
                duration: 0.65,
                delay: barDelay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex h-full w-full origin-left gap-0.5 rounded-full"
            >
              {thresholdBar.segments.map((seg, i) => (
                <span
                  key={i}
                  style={{ flex: seg.flex, backgroundColor: seg.color }}
                  className={`h-full ${i === 0 ? 'rounded-l-full' : ''} ${
                    i === thresholdBar.segments.length - 1
                      ? 'rounded-r-full'
                      : ''
                  }`}
                />
              ))}
            </motion.div>
            {!isNull && (
              <motion.span
                initial={
                  shouldReduceMotion
                    ? false
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                animate={
                  isRevealed
                    ? { left: `${clampedMarker}%`, x: '-50%', opacity: 1 }
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                transition={{
                  duration: 0.85,
                  delay: barDelay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute -top-[2px] -bottom-[2px] w-[2px] rounded-full bg-[#0F172A]"
              />
            )}
          </div>
        </div>
      )}
    </>
  ) : (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-[-0.015em] text-[#0F172A]">
              {label}
            </h3>
            {onSelect && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#CCFBF1] text-[#0F766E]'
                    : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                Grafik
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
          )}
        </div>
        {badgeLabel && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClassName ?? ''}`}
          >
            {badgeLabel}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0 shrink-0">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-3xl font-bold tracking-[-0.03em] tabular-nums ${
                isNull ? 'text-[#94A3B8]' : 'text-[#0F172A]'
              }`}
            >
              <CountUpValue
                numericValue={numericValue}
                fallbackText={value}
                decimals={decimals}
                active={isRevealed}
                delay={cardDelay}
              />
            </span>
            {!isNull && (
              <span className="text-sm font-medium text-[#64748B]">{unit}</span>
            )}
          </div>
          {deltaText && (
            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
              transition={{
                duration: 0.45,
                delay: cardDelay + 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`mt-1 text-xs font-medium tabular-nums ${deltaClassName ?? 'text-[#64748B]'}`}
            >
              {deltaText}
            </motion.p>
          )}
        </div>

        {hasSparkline && (
          <div className="min-w-0 flex-1 max-w-[140px]">
            <div className="relative h-11 w-full cursor-crosshair">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={activeSparkData}
                  margin={{ top: 5, right: 4, bottom: 5, left: 4 }}
                >
                  <YAxis hide domain={yDomain} />
                  <Tooltip
                    cursor={{
                      stroke: sparklineColor,
                      strokeWidth: 1,
                      strokeDasharray: '2 2',
                      strokeOpacity: 0.45,
                    }}
                    allowEscapeViewBox={{ x: false, y: true }}
                    position={{ y: -48 }}
                    offset={8}
                    wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                    content={
                      <SparklineGlassTooltip
                        unit={unit}
                        decimals={decimals}
                        color={sparklineColor}
                      />
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke={sparklineColor}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{
                      r: 4,
                      fill: sparklineColor,
                      stroke: '#FFFFFF',
                      strokeWidth: 2,
                    }}
                    connectNulls
                    isAnimationActive={!shouldReduceMotion}
                    animationDuration={750}
                    animationEasing="ease-in-out"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {sparklineTimeLabels && (
              <div className="mt-0.5 flex justify-between text-[10px] text-[#94A3B8] tabular-nums">
                <span>{sparklineTimeLabels[0]}</span>
                <span>{sparklineTimeLabels[1]}</span>
                <span>{sparklineTimeLabels[2]}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {thresholdBar && (
        <div className="mt-4">
          <div className="relative mb-2.5 h-3.5">
            {thresholdBar.markerLabel && (
              <motion.span
                initial={
                  shouldReduceMotion
                    ? false
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                animate={
                  isRevealed
                    ? { left: `${clampedLabelPos}%`, x: '-50%', opacity: 1 }
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                transition={{
                  duration: 0.9,
                  delay: barDelay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute bottom-0 whitespace-nowrap text-[10px] leading-none font-semibold text-[#334155] tabular-nums"
              >
                {thresholdBar.markerLabel}
              </motion.span>
            )}
          </div>
          <div className="relative flex h-1.5 w-full overflow-visible">
            <motion.div
              initial={shouldReduceMotion ? false : { scaleX: 0 }}
              animate={isRevealed ? { scaleX: 1 } : { scaleX: 0 }}
              transition={{
                duration: 0.65,
                delay: barDelay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex h-full w-full origin-left gap-0.5 rounded-full"
            >
              {thresholdBar.segments.map((seg, i) => (
                <span
                  key={i}
                  style={{ flex: seg.flex, backgroundColor: seg.color }}
                  className={`h-full ${i === 0 ? 'rounded-l-full' : ''} ${
                    i === thresholdBar.segments.length - 1
                      ? 'rounded-r-full'
                      : ''
                  }`}
                />
              ))}
            </motion.div>
            {!isNull && (
              <motion.span
                initial={
                  shouldReduceMotion
                    ? false
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                animate={
                  isRevealed
                    ? { left: `${clampedMarker}%`, x: '-50%', opacity: 1 }
                    : { left: '0%', x: '-50%', opacity: 0 }
                }
                transition={{
                  duration: 0.9,
                  delay: barDelay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute -top-[3px] -bottom-[3px] w-[2px] rounded-full bg-[#0F172A]"
              />
            )}
          </div>
          {referenceText && (
            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
              transition={{
                duration: 0.45,
                delay: barDelay + 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="mt-2.5 text-[11px] text-[#64748B] tabular-nums"
            >
              {referenceText}
            </motion.p>
          )}
        </div>
      )}
    </>
  )

  if (onSelect) {
    return (
      <motion.button
        type="button"
        onClick={onSelect}
        title={selectTitle}
        className={baseCardClass}
        {...cardMotionProps}
      >
        {cardBody}
      </motion.button>
    )
  }

  return (
    <motion.div className={baseCardClass} {...cardMotionProps}>
      {cardBody}
    </motion.div>
  )
}