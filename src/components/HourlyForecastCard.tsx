import { motion, useInView, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ChartMetric,
  HourlyDataPoint,
  TimeRange,
} from '../types/airQuality'
import { buildHourlyForecastSlots } from '../utils/airIndicator'
import { CARD_HOVER, TAP_PRESS } from '../utils/motion'
import { HourlyForecastTrack } from './HourlyForecastTrack'
import { SegmentedToggle } from './SegmentedToggle'

interface HourlyForecastCardProps {
  series: HourlyDataPoint[]
  locationName: string
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  selectedMetric: ChartMetric
  onMetricChange: (metric: ChartMetric) => void
}

const RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '24h', label: '24 Jam' },
  { value: '7d', label: '7 Hari' },
  { value: '30d', label: '30 Hari' },
]

const METRIC_OPTIONS: { value: ChartMetric; label: string }[] = [
  { value: 'pm25', label: 'PM2.5' },
  { value: 'temperature', label: 'Suhu' },
  { value: 'humidity', label: 'Kelembapan' },
]

const METRIC_LEGENDS: Record<
  ChartMetric,
  Array<{ dot: string; label: string }>
> = {
  pm25: [
    { dot: '#22C55E', label: 'Baik (<15)' },
    { dot: '#EAB308', label: 'Sedang (15-55)' },
    { dot: '#EF4444', label: 'Tidak Sehat (>55 µg/m³)' },
  ],
  temperature: [
    { dot: '#6366F1', label: 'Beku (<=0 °C)' },
    { dot: '#0EA5E9', label: 'Dingin (1-18 °C)' },
    { dot: '#22C55E', label: 'Nyaman (19-30 °C)' },
    { dot: '#F97316', label: 'Panas (>30 °C)' },
  ],
  humidity: [
    { dot: '#F59E0B', label: 'Kering (<40%)' },
    { dot: '#22C55E', label: 'Nyaman (40-60%)' },
    { dot: '#0EA5E9', label: 'Tinggi (>60%)' },
  ],
}

export function HourlyForecastCard({
  series,
  locationName,
  timeRange,
  onTimeRangeChange,
  selectedMetric,
  onMetricChange,
}: HourlyForecastCardProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const isRevealed = useInView(sectionRef, { once: true, amount: 0.15 })

  const [activeSlot, setActiveSlot] = useState<number | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const slots = useMemo(
    () => buildHourlyForecastSlots(series, timeRange),
    [series, timeRange],
  )

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 1)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollLeft = 0
    updateScrollState()
    const observer = new ResizeObserver(updateScrollState)
    observer.observe(el)
    return () => observer.disconnect()
  }, [timeRange, slots.length, updateScrollState])

  const handleScrollStep = (direction: -1 | 1) => {
    const el = scrollRef.current
    if (!el) return
    const step = Math.max(270, Math.round(el.clientWidth * 0.5))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const headingLabel =
    timeRange === '24h'
      ? 'Prakiraan per Jam'
      : timeRange === '7d'
        ? 'Prakiraan 7 Hari'
        : 'Prakiraan 30 Hari'

  const legends = METRIC_LEGENDS[selectedMetric]

  return (
    <motion.section
      ref={sectionRef}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
      transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Prakiraan dan Tren Kualitas Udara"
      className={`rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 ${CARD_HOVER}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl leading-7 font-bold tracking-[-0.02em] text-[#0F172A] sm:text-2xl">
            {headingLabel}
          </h2>
          <p className="mt-1 truncate text-xs font-medium text-[#64748B] sm:text-sm">
            Prakiraan Indeks Kualitas Udara &amp; Cuaca · Lokasi {locationName}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:shrink-0 sm:items-end">
          <SegmentedToggle
            options={METRIC_OPTIONS}
            value={selectedMetric}
            onChange={onMetricChange}
            layoutId="forecast-metric-thumb"
            ariaLabel="Pilih kurva metrik prakiraan"
          />

          <SegmentedToggle
            options={RANGE_OPTIONS}
            value={timeRange}
            onChange={(range) => {
              setActiveSlot(null)
              onTimeRangeChange(range)
            }}
            layoutId="forecast-range-thumb"
            ariaLabel="Pilih rentang waktu prakiraan"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-[#64748B]">
        {legends.map((item, idx) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && (
              <span aria-hidden="true" className="mr-1.5 text-[#CBD5E1]">
                •
              </span>
            )}
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: item.dot }}
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>

      <div className="relative isolate mt-4">
        {canScrollLeft && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent"
            />
            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              onClick={() => handleScrollStep(-1)}
              aria-label="Geser prakiraan ke kiri"
              className="airis-glass-control absolute top-[43%] left-1.5 z-30 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#0F172A] transition-colors hover:text-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:flex"
            >
              <ChevronLeft
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </motion.button>
          </>
        )}

        {canScrollRight && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent"
            />
            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              onClick={() => handleScrollStep(1)}
              aria-label="Geser prakiraan ke kanan"
              className="airis-glass-control absolute top-[43%] right-1.5 z-30 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#0F172A] transition-colors hover:text-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:flex"
            >
              <ChevronRight
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </motion.button>
          </>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          onMouseLeave={() => setActiveSlot(null)}
          className="scrollbar-none overflow-x-auto scroll-smooth pb-1"
        >
          <HourlyForecastTrack
            slots={slots}
            timeRange={timeRange}
            selectedMetric={selectedMetric}
            activeSlot={activeSlot}
            isRevealed={isRevealed}
            onActiveSlotChange={setActiveSlot}
          />
        </div>
      </div>
    </motion.section>
  )
}