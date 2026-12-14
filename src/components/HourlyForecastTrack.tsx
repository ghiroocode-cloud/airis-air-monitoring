import { useReducedMotion } from 'framer-motion'
import { Droplets, Wind } from 'lucide-react'
import { type CSSProperties, useId, useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ChartMetric, TimeRange } from '../types/airQuality'
import { type ForecastSlot, formatMetricValue } from '../utils/airIndicator'
import { getStatusPalette } from '../utils/statusPalette'
import { ForecastConditionIcon } from './ForecastConditionIcon'

interface HourlyForecastTrackProps {
  slots: ForecastSlot[]
  timeRange: TimeRange
  selectedMetric: ChartMetric
  activeSlot: number | null
  isRevealed?: boolean
  onActiveSlotChange: (slotIndex: number | null) => void
}

interface ChartPoint extends ForecastSlot {
  x: number
  metricValue: number | null
  isEdgePad?: boolean
}

interface ColorKnot {
  value: number
  color: string
  opacity: number
}

interface ThresholdDef {
  value: number
  color: string
  label: string
}

const DESKTOP_VISIBLE_SLOTS = 8
const MIN_SLOT_WIDTH_PX = 94

function ForecastTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload: ChartPoint }>
}) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0].payload
  if (point.isEdgePad) return null
  const palette = getStatusPalette(point.indicator)

  return (
    <div className="airis-glass-panel rounded-xl px-3.5 py-2.5 text-xs ring-1 ring-[#0F172A]/8">
      <p className="font-semibold text-[#0F172A] tabular-nums">
        {point.tooltipLabel}
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#475569] tabular-nums">
        <span>
          Suhu:{' '}
          <span className="font-semibold text-[#0F172A]">
            {point.temperature !== null
              ? `${formatMetricValue(point.temperature, 1)} °C`
              : '-'}
          </span>
        </span>
        <span aria-hidden="true" className="text-[#CBD5E1]">
          •
        </span>
        <span>
          Kelembapan:{' '}
          <span className="font-semibold text-[#0F172A]">
            {point.humidity !== null
              ? `${formatMetricValue(point.humidity, 0)} %`
              : '-'}
          </span>
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2 tabular-nums">
        <span className="text-[#475569]">
          PM2.5:{' '}
          <span className="font-semibold text-[#0F172A]">
            {point.pm25 !== null
              ? `${formatMetricValue(point.pm25, 1)} µg/m³`
              : '-'}
          </span>
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={{ backgroundColor: palette.badgeBg, color: palette.fg }}
        >
          <span
            aria-hidden="true"
            className="airis-aura-dot !h-1.5 !w-1.5"
            style={{ '--aura-color': palette.line } as CSSProperties}
          />
          {point.indicator}
        </span>
      </div>
    </div>
  )
}

function getMetricDomain(
  slots: ForecastSlot[],
  metric: ChartMetric,
): [number, number] {
  const vals = slots
    .map((s) => s[metric])
    .filter((v): v is number => v !== null && !Number.isNaN(v))

  if (metric === 'pm25') {
    const maxVal = vals.length > 0 ? Math.max(...vals) : 60
    const upper = Math.max(75, Math.ceil((maxVal * 1.18) / 10) * 10)
    return [0, upper]
  }

  if (metric === 'temperature') {
    if (vals.length === 0) return [16, 36]
    const minVal = Math.min(...vals)
    const maxVal = Math.max(...vals)
    const span = maxVal - minVal
    const pad = Math.max(2, Math.ceil(span * 0.22))
    let yMin = Math.floor(minVal - pad)
    let yMax = Math.ceil(maxVal + pad)

    // Jaga rentang minimal 10 derajat agar fluktuasi kecil tidak tampak berlebihan
    if (yMax - yMin < 10) {
      const extra = Math.ceil((10 - (yMax - yMin)) / 2)
      yMin -= extra
      yMax += extra
    }
    return [yMin, yMax]
  }

  const minVal = vals.length > 0 ? Math.min(...vals) : 40
  const maxVal = vals.length > 0 ? Math.max(...vals) : 80
  return [
    Math.max(0, Math.min(28, Math.floor(minVal - 8))),
    Math.min(100, Math.max(76, Math.ceil(maxVal + 8))),
  ]
}

function getThresholdLines(
  metric: ChartMetric,
  yMin: number,
  yMax: number,
): ThresholdDef[] {
  if (metric === 'pm25') {
    return [
      { value: 15, color: '#22C55E', label: 'WHO 15' },
      { value: 55, color: '#EF4444', label: 'Baku Mutu 55' },
    ]
  }

  if (metric === 'temperature') {
    const candidates: ThresholdDef[] = [
      { value: 0, color: '#6366F1', label: 'Titik Beku 0 °C' },
      { value: 18, color: '#0EA5E9', label: 'Sejuk 18 °C' },
      { value: 30, color: '#F97316', label: 'Panas 30 °C' },
    ]
    return candidates.filter((c) => c.value >= yMin && c.value <= yMax)
  }

  return [
    { value: 40, color: '#F59E0B', label: 'Kering 40%' },
    { value: 60, color: '#0EA5E9', label: 'Tinggi 60%' },
  ]
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/**
 * Interpolasi warna tepat pada nilai Y tertentu agar gradasi tidak pernah
 * membocorkan warna rentang lain (misalnya oranye di grafik kota bersalju).
 */
function sampleColorKnots(
  value: number,
  knotsDesc: ColorKnot[],
): { color: string; opacity: number } {
  if (value >= knotsDesc[0].value) {
    return { color: knotsDesc[0].color, opacity: knotsDesc[0].opacity }
  }
  const last = knotsDesc[knotsDesc.length - 1]
  if (value <= last.value) {
    return { color: last.color, opacity: last.opacity }
  }

  for (let i = 0; i < knotsDesc.length - 1; i++) {
    const hi = knotsDesc[i]
    const lo = knotsDesc[i + 1]
    if (value <= hi.value && value >= lo.value) {
      const span = hi.value - lo.value
      const t = span === 0 ? 0 : (hi.value - value) / span
      const [r1, g1, b1] = hexToRgb(hi.color)
      const [r2, g2, b2] = hexToRgb(lo.color)
      return {
        color: rgbToHex(
          r1 + (r2 - r1) * t,
          g1 + (g2 - g1) * t,
          b1 + (b2 - b1) * t,
        ),
        opacity: hi.opacity + (lo.opacity - hi.opacity) * t,
      }
    }
  }
  return { color: last.color, opacity: last.opacity }
}

function buildDomainGradientStops(
  knotsDesc: ColorKnot[],
  yMin: number,
  yMax: number,
): {
  strokeStops: Array<{ offset: string; color: string }>
  fillStops: Array<{ offset: string; color: string; opacity: number }>
} {
  const span = Math.max(0.001, yMax - yMin)
  const topSample = sampleColorKnots(yMax, knotsDesc)
  const bottomSample = sampleColorKnots(yMin, knotsDesc)

  const innerKnots = knotsDesc.filter((k) => k.value < yMax && k.value > yMin)

  const combined = [
    { offsetPct: 0, color: topSample.color, opacity: topSample.opacity },
    ...innerKnots.map((k) => ({
      offsetPct: ((yMax - k.value) / span) * 100,
      color: k.color,
      opacity: k.opacity,
    })),
    {
      offsetPct: 100,
      color: bottomSample.color,
      opacity: Math.max(0.08, bottomSample.opacity * 0.45),
    },
  ]

  return {
    strokeStops: combined.map((s) => ({
      offset: `${s.offsetPct.toFixed(1)}%`,
      color: s.color,
    })),
    fillStops: combined.map((s) => ({
      offset: `${s.offsetPct.toFixed(1)}%`,
      color: s.color,
      opacity: Number(s.opacity.toFixed(2)),
    })),
  }
}

const PM25_KNOTS: ColorKnot[] = [
  { value: 58, color: '#EF4444', opacity: 0.34 },
  { value: 52, color: '#F59E0B', opacity: 0.28 },
  { value: 17, color: '#F59E0B', opacity: 0.24 },
  { value: 13, color: '#22C55E', opacity: 0.22 },
  { value: 0, color: '#16A34A', opacity: 0.14 },
]

const TEMP_KNOTS: ColorKnot[] = [
  { value: 32, color: '#F97316', opacity: 0.34 },
  { value: 29, color: '#22C55E', opacity: 0.26 },
  { value: 19, color: '#22C55E', opacity: 0.24 },
  { value: 17, color: '#0EA5E9', opacity: 0.26 },
  { value: 1.5, color: '#0EA5E9', opacity: 0.24 },
  { value: -1, color: '#6366F1', opacity: 0.3 },
  { value: -10, color: '#4F46E5', opacity: 0.32 },
]

const HUMIDITY_KNOTS: ColorKnot[] = [
  { value: 63, color: '#0284C7', opacity: 0.32 },
  { value: 57, color: '#22C55E', opacity: 0.24 },
  { value: 43, color: '#22C55E', opacity: 0.22 },
  { value: 37, color: '#F59E0B', opacity: 0.26 },
  { value: 0, color: '#D97706', opacity: 0.16 },
]

function getGradientStops(
  metric: ChartMetric,
  yMin: number,
  yMax: number,
) {
  if (metric === 'pm25') {
    return buildDomainGradientStops(PM25_KNOTS, yMin, yMax)
  }
  if (metric === 'temperature') {
    return buildDomainGradientStops(TEMP_KNOTS, yMin, yMax)
  }
  return buildDomainGradientStops(HUMIDITY_KNOTS, yMin, yMax)
}

function getDotColor(slot: ForecastSlot, metric: ChartMetric): string {
  if (metric === 'pm25') {
    return getStatusPalette(slot.indicator).line
  }
  if (metric === 'temperature') {
    const t = slot.temperature
    if (t === null) return '#94A3B8'
    if (t <= 0) return '#6366F1'
    if (t <= 18) return '#0EA5E9'
    if (t <= 30) return '#22C55E'
    return '#F97316'
  }
  const h = slot.humidity
  if (h === null) return '#94A3B8'
  if (h < 40) return '#F59E0B'
  if (h <= 60) return '#22C55E'
  return '#0284C7'
}

export function HourlyForecastTrack({
  slots,
  timeRange,
  selectedMetric,
  activeSlot,
  isRevealed = true,
  onActiveSlotChange,
}: HourlyForecastTrackProps) {
  const shouldReduceMotion = useReducedMotion()
  const uid = useId().replace(/:/g, '')

  const slotCount = Math.max(1, slots.length)
  const minTrackPx = slotCount * MIN_SLOT_WIDTH_PX
  const trackStyle =
    slotCount > DESKTOP_VISIBLE_SLOTS
      ? {
          width: `max(${(slotCount / DESKTOP_VISIBLE_SLOTS) * 100}%, ${minTrackPx}px)`,
        }
      : { width: `max(100%, ${minTrackPx}px)` }

  const gridColumnsStyle = {
    gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))`,
  }

  const [yMin, yMax] = useMemo(
    () => getMetricDomain(slots, selectedMetric),
    [slots, selectedMetric],
  )
  const thresholdLines = useMemo(
    () => getThresholdLines(selectedMetric, yMin, yMax),
    [selectedMetric, yMin, yMax],
  )
  const { strokeStops, fillStops } = useMemo(
    () => getGradientStops(selectedMetric, yMin, yMax),
    [selectedMetric, yMin, yMax],
  )

  const chartData = useMemo<ChartPoint[]>(() => {
    if (slots.length === 0) return []
    const realPoints: ChartPoint[] = slots.map((slot) => ({
      ...slot,
      x: slot.slotIndex,
      metricValue:
        isRevealed || shouldReduceMotion
          ? slot[selectedMetric]
          : slot[selectedMetric] !== null
            ? yMin
            : null,
      isEdgePad: false,
    }))

    const first = realPoints[0]
    const last = realPoints[realPoints.length - 1]
    const leftEdge: ChartPoint = {
      ...first,
      x: -0.5,
      isEdgePad: true,
    }
    const rightEdge: ChartPoint = {
      ...last,
      x: slotCount - 0.5,
      isEdgePad: true,
    }

    return [leftEdge, ...realPoints, rightEdge]
  }, [slots, selectedMetric, slotCount, isRevealed, shouldReduceMotion, yMin])

  const strokeGradId = `forecast-stroke-${uid}`
  const fillGradId = `forecast-fill-${uid}`
  const topScaleLabel =
    selectedMetric === 'pm25'
      ? `${yMax} µg/m³`
      : selectedMetric === 'temperature'
        ? `${yMax} °C`
        : `${yMax}%`

  return (
    <div style={trackStyle} className="relative py-1">
      <div
        style={gridColumnsStyle}
        className="pointer-events-none absolute inset-y-0 right-0 left-0 z-0 grid gap-0"
        aria-hidden="true"
      >
        {slots.map((slot) => (
          <div
            key={slot.slotIndex}
            className={`mx-0.5 rounded-xl transition-colors duration-150 ${
              activeSlot === slot.slotIndex
                ? 'border border-[#E5E7EB]/80 bg-[#F8FAFC]'
                : 'bg-transparent'
            }`}
          />
        ))}
      </div>

      <div
        style={gridColumnsStyle}
        className="relative z-[1] grid gap-0 text-center"
      >
        {slots.map((slot) => (
          <div
            key={slot.slotIndex}
            onMouseEnter={() => onActiveSlotChange(slot.slotIndex)}
            className="px-1 py-1.5"
          >
            {slot.subLabel && (
              <p className="text-xs font-medium text-[#64748B]">
                {slot.subLabel}
              </p>
            )}
            <p className="text-xs font-semibold text-[#0F172A] tabular-nums sm:text-sm">
              {slot.slotLabel}
            </p>
            <ForecastConditionIcon slot={slot} isHourly={timeRange === '24h'} />
            <p className="text-sm font-bold text-[#0F172A] tabular-nums sm:text-base">
              {slot.temperature !== null ? (
                <>
                  <span>{formatMetricValue(slot.temperature, 0)}</span>
                  <span className="ml-0.5 text-xs font-medium text-[#64748B]">
                    °C
                  </span>
                </>
              ) : (
                <span className="text-[#94A3B8]">-</span>
              )}
            </p>
          </div>
        ))}
      </div>

      <div className="relative z-[1] my-2 h-40 w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none sticky left-1 z-10 flex h-0 flex-col justify-between text-[10px] font-medium text-[#64748B] tabular-nums"
        >
          <span className="mt-1 inline-block w-fit rounded bg-white/85 px-1.5 py-0.5 backdrop-blur-xs">
            {topScaleLabel}
          </span>
        </div>

        <ResponsiveContainer
          key={`${timeRange}-${slotCount}`}
          width="100%"
          height="100%"
          minWidth={0}
        >
          <AreaChart
            data={chartData}
            margin={{ top: 14, right: 0, bottom: 10, left: 0 }}
            onMouseMove={(state) => {
              const rawIdx = state.activeTooltipIndex
              const parsed =
                typeof rawIdx === 'string' ? Number.parseInt(rawIdx, 10) : rawIdx
              if (
                typeof parsed === 'number' &&
                !Number.isNaN(parsed) &&
                parsed >= 1 &&
                parsed <= slotCount
              ) {
                onActiveSlotChange(parsed - 1)
              }
            }}
          >
            <defs>
              <linearGradient id={strokeGradId} x1="0" y1="0" x2="0" y2="1">
                {strokeStops.map((s, idx) => (
                  <stop key={idx} offset={s.offset} stopColor={s.color} />
                ))}
              </linearGradient>
              <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
                {fillStops.map((s, idx) => (
                  <stop
                    key={idx}
                    offset={s.offset}
                    stopColor={s.color}
                    stopOpacity={s.opacity}
                  />
                ))}
              </linearGradient>
            </defs>

            <CartesianGrid
              horizontal={true}
              vertical={false}
              stroke="#F1F5F9"
            />
            <XAxis
              type="number"
              dataKey="x"
              domain={[-0.5, slotCount - 0.5]}
              hide
            />
            <YAxis type="number" domain={[yMin, yMax]} hide />

            {thresholdLines.map((line) => {
              const distFromTop = (yMax - line.value) / Math.max(1, yMax - yMin)
              const showLabel = distFromTop > 0.16 && distFromTop < 0.94
              return (
                <ReferenceLine
                  key={`${selectedMetric}-${line.value}`}
                  y={line.value}
                  stroke={line.color}
                  strokeWidth={1.25}
                  strokeDasharray="4 4"
                  strokeOpacity={0.82}
                  label={
                    showLabel
                      ? {
                          value: line.label,
                          position: 'insideTopLeft',
                          fill: line.color,
                          fontSize: 10,
                          fontWeight: 600,
                          dx: 6,
                        }
                      : undefined
                  }
                />
              )
            })}

            <Tooltip
              content={<ForecastTooltip />}
              cursor={{ stroke: '#CBD5E1', strokeWidth: 1 }}
            />
            <Area
              type="monotone"
              dataKey="metricValue"
              stroke={`url(#${strokeGradId})`}
              strokeWidth={2.5}
              fill={`url(#${fillGradId})`}
              fillOpacity={1}
              dot={(dotProps) => {
                const { cx, cy, payload, index } = dotProps as {
                  cx?: number
                  cy?: number
                  payload?: ChartPoint
                  index?: number
                }
                if (
                  typeof cx !== 'number' ||
                  typeof cy !== 'number' ||
                  !payload ||
                  payload.isEdgePad
                ) {
                  return <g key={`dot-pad-${index}`} />
                }
                const dotColor = getDotColor(payload, selectedMetric)
                const isActive = activeSlot === payload.slotIndex
                return (
                  <circle
                    key={`dot-${payload.slotIndex}`}
                    cx={cx}
                    cy={cy}
                    r={isActive ? 4.8 : 3.4}
                    fill={dotColor}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                )
              }}
              activeDot={(dotProps) => {
                const { cx, cy, payload } = dotProps as {
                  cx?: number
                  cy?: number
                  payload?: ChartPoint
                }
                if (
                  typeof cx !== 'number' ||
                  typeof cy !== 'number' ||
                  !payload ||
                  payload.isEdgePad
                ) {
                  return <g />
                }
                return (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={5.2}
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                )
              }}
              isAnimationActive={!shouldReduceMotion}
              animationDuration={650}
              animationEasing="ease-in-out"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="sticky left-0 z-20 my-1.5 w-fit rounded-r bg-white py-0.5 pr-2.5 text-xs font-medium text-[#64748B]">
        {timeRange === '24h'
          ? 'Kelembapan & PM2.5 per Jam:'
          : 'Kelembapan & PM2.5 per Hari:'}
      </p>

      <div
        style={gridColumnsStyle}
        className="relative z-[1] grid gap-0 text-center"
      >
        {slots.map((slot) => (
          <div
            key={slot.slotIndex}
            onMouseEnter={() => onActiveSlotChange(slot.slotIndex)}
            className="flex flex-col items-center gap-1 px-1 py-1.5"
          >
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] tabular-nums">
              <Droplets
                className="h-3.5 w-3.5 shrink-0 text-[#0284C7]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {slot.humidity !== null ? (
                <>
                  <span>{formatMetricValue(slot.humidity, 0)}</span>
                  <span className="font-medium text-[#64748B]">%</span>
                </>
              ) : (
                <span className="text-[#94A3B8]">-</span>
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] tabular-nums">
              <Wind
                className="h-3 w-3 shrink-0 text-[#94A3B8]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {slot.pm25 !== null ? (
                <>
                  <span className="font-semibold text-[#0F172A]">
                    {formatMetricValue(slot.pm25, 1)}
                  </span>{' '}
                  µg/m³
                </>
              ) : (
                <span className="text-[#94A3B8]">-</span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}