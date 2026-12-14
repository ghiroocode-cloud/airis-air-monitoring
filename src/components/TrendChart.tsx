import { useReducedMotion } from 'framer-motion'
import { type CSSProperties, useId, useMemo, useState } from 'react'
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
import type {
  ChartMetric,
  HourlyDataPoint,
  TimeRange,
} from '../types/airQuality'
import { aggregateEverySixHours } from '../utils/airIndicator'
import { CARD_HOVER } from '../utils/motion'
import { SegmentedToggle } from './SegmentedToggle'
import { TrendChartTooltip } from './TrendChartTooltip'
import { TrendPointSummary } from './TrendPointSummary'

interface TrendChartProps {
  series: HourlyDataPoint[]
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  selectedMetric: ChartMetric
  onMetricChange: (metric: ChartMetric) => void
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

const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '24h', label: '24 Jam' },
  { value: '7d', label: '7 Hari' },
  { value: '30d', label: '30 Hari' },
]

const METRIC_OPTIONS: { value: ChartMetric; label: string }[] = [
  { value: 'pm25', label: 'PM2.5' },
  { value: 'temperature', label: 'Suhu' },
  { value: 'humidity', label: 'Kelembapan' },
]

const TREND_TITLES: Record<ChartMetric, string> = {
  pm25: 'Riwayat Kadar PM2.5',
  temperature: 'Riwayat Perubahan Suhu',
  humidity: 'Riwayat Kelembapan Udara',
}

const TREND_SUBTITLES: Record<TimeRange, string> = {
  '24h': 'Observasi 24 jam',
  '7d': 'Observasi 7 hari terakhir',
  '30d': 'Observasi 30 hari terakhir',
}

const PM25_KNOTS: ColorKnot[] = [
  { value: 58, color: '#DC2626', opacity: 0.3 },
  { value: 52, color: '#D97706', opacity: 0.24 },
  { value: 17, color: '#D97706', opacity: 0.2 },
  { value: 13, color: '#16A34A', opacity: 0.18 },
  { value: 0, color: '#16A34A', opacity: 0.08 },
]

const TEMP_KNOTS: ColorKnot[] = [
  { value: 32, color: '#EA580C', opacity: 0.3 },
  { value: 29, color: '#16A34A', opacity: 0.22 },
  { value: 19, color: '#16A34A', opacity: 0.2 },
  { value: 17, color: '#0EA5E9', opacity: 0.22 },
  { value: 1.5, color: '#0EA5E9', opacity: 0.2 },
  { value: -1, color: '#6366F1', opacity: 0.28 },
  { value: -10, color: '#4F46E5', opacity: 0.3 },
]

const HUMIDITY_KNOTS: ColorKnot[] = [
  { value: 63, color: '#0284C7', opacity: 0.28 },
  { value: 57, color: '#16A34A', opacity: 0.2 },
  { value: 43, color: '#16A34A', opacity: 0.18 },
  { value: 37, color: '#D97706', opacity: 0.22 },
  { value: 0, color: '#D97706', opacity: 0.1 },
]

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
) {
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
      opacity: Math.max(0.04, bottomSample.opacity * 0.35),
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

function formatXAxisTick(point: HourlyDataPoint, range: TimeRange): string {
  return range === '24h'
    ? point.timeLabel.replace(':', '.')
    : point.dateLabel.replace(/\s\d{4}$/, '')
}

export function TrendChart({
  series,
  timeRange,
  onTimeRangeChange,
  selectedMetric,
  onMetricChange,
}: TrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const shouldReduceMotion = useReducedMotion()
  const uid = useId().replace(/:/g, '')

  const chartData = useMemo(() => {
    const prepared =
      timeRange === '30d' && series.length > 200
        ? aggregateEverySixHours(series)
        : series
    return prepared.map((point) => ({
      ...point,
      axisLabel: formatXAxisTick(point, timeRange),
      metricValue: point[selectedMetric],
    }))
  }, [series, timeRange, selectedMetric])

  const [yMin, yMax] = useMemo<[number, number]>(() => {
    const vals = chartData
      .map((p) => p.metricValue)
      .filter((v): v is number => v !== null && !Number.isNaN(v))

    if (selectedMetric === 'pm25') {
      const maxVal = vals.length > 0 ? Math.max(...vals) : 60
      return [0, Math.max(65, Math.ceil((maxVal * 1.15) / 5) * 5)]
    }
    if (selectedMetric === 'temperature') {
      if (vals.length === 0) return [16, 36]
      const minVal = Math.min(...vals)
      const maxVal = Math.max(...vals)
      const pad = Math.max(2, Math.ceil((maxVal - minVal) * 0.2))
      let lo = Math.floor(minVal - pad)
      let hi = Math.ceil(maxVal + pad)
      if (hi - lo < 8) {
        const extra = Math.ceil((8 - (hi - lo)) / 2)
        lo -= extra
        hi += extra
      }
      return [lo, hi]
    }
    const minVal = vals.length > 0 ? Math.min(...vals) : 40
    const maxVal = vals.length > 0 ? Math.max(...vals) : 80
    return [
      Math.max(0, Math.min(30, Math.floor(minVal - 6))),
      Math.min(100, Math.max(72, Math.ceil(maxVal + 6))),
    ]
  }, [chartData, selectedMetric])

  const thresholdLines = useMemo<ThresholdDef[]>(() => {
    if (selectedMetric === 'pm25') {
      return [
        { value: 55, color: '#EF4444', label: 'Baku Mutu 55' },
        { value: 15, color: '#16A34A', label: 'WHO 15' },
      ]
    }
    if (selectedMetric === 'temperature') {
      return [
        { value: 0, color: '#6366F1', label: 'Beku 0 °C' },
        { value: 18, color: '#0EA5E9', label: '18 °C' },
        { value: 30, color: '#F97316', label: '30 °C' },
      ].filter((line) => line.value >= yMin && line.value <= yMax)
    }
    return [
      { value: 40, color: '#F59E0B', label: '40%' },
      { value: 60, color: '#0EA5E9', label: '60%' },
    ].filter((line) => line.value >= yMin && line.value <= yMax)
  }, [selectedMetric, yMin, yMax])

  const { strokeStops, fillStops } = useMemo(() => {
    const knots =
      selectedMetric === 'pm25'
        ? PM25_KNOTS
        : selectedMetric === 'temperature'
          ? TEMP_KNOTS
          : HUMIDITY_KNOTS
    return buildDomainGradientStops(knots, yMin, yMax)
  }, [selectedMetric, yMin, yMax])

  const defaultIndex =
    timeRange === '24h' ? 0 : Math.max(0, chartData.length - 1)
  const activePoint =
    hoveredIndex !== null && chartData[hoveredIndex]
      ? chartData[hoveredIndex]
      : chartData[defaultIndex]

  const handleChartPointer = (state: {
    activeTooltipIndex?: number | string | null
  }) => {
    const rawIdx = state.activeTooltipIndex
    const parsed =
      typeof rawIdx === 'string' ? Number.parseInt(rawIdx, 10) : rawIdx
    if (
      typeof parsed === 'number' &&
      !Number.isNaN(parsed) &&
      parsed >= 0 &&
      parsed < chartData.length
    ) {
      setHoveredIndex(parsed)
    }
  }

  const isPm25 = selectedMetric === 'pm25'
  const strokeGradientId = `trend-stroke-${uid}`
  const fillGradientId = `trend-fill-${uid}`

  return (
    <section
      aria-label="Diagram Tren Kualitas Udara dan Cuaca"
      className={`space-y-3 rounded-2xl border border-[#E5E7EB]/85 bg-white/85 p-4 shadow-[0_6px_22px_-10px_rgba(15,23,42,0.08)] backdrop-blur-md sm:p-5 ${CARD_HOVER}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] leading-6 font-bold tracking-[-0.015em] text-[#0F172A]">
            {TREND_TITLES[selectedMetric]}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#64748B]">
            {TREND_SUBTITLES[timeRange]}
          </p>
        </div>

        <SegmentedToggle
          options={TIME_RANGE_OPTIONS}
          value={timeRange}
          onChange={(range) => {
            setHoveredIndex(null)
            onTimeRangeChange(range)
          }}
          layoutId="trend-range-thumb"
          ariaLabel="Pilih rentang waktu grafik"
          buttonClassName="px-2.5 py-1"
          className="shrink-0"
        />
      </div>

      <SegmentedToggle
        options={METRIC_OPTIONS}
        value={selectedMetric}
        onChange={onMetricChange}
        layoutId="trend-metric-thumb"
        ariaLabel="Pilih parameter grafik"
        buttonClassName="px-2.5 py-1.5"
        fullWidth
      />

      {activePoint && (
        <TrendPointSummary
          point={activePoint}
          series={series}
          selectedMetric={selectedMetric}
          timeRange={timeRange}
        />
      )}

      {isPm25 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="airis-aura-dot !h-1.5 !w-1.5"
              style={{ '--aura-color': '#16A34A' } as CSSProperties}
            />
            WHO ≤15
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="airis-aura-dot !h-1.5 !w-1.5"
              style={{ '--aura-color': '#D97706' } as CSSProperties}
            />
            Sedang 15-55
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="airis-aura-dot !h-1.5 !w-1.5"
              style={{ '--aura-color': '#DC2626' } as CSSProperties}
            />
            Baku Mutu &gt;55 µg/m³
          </span>
        </div>
      )}

      <div className="h-52 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
            onMouseMove={handleChartPointer}
            onClick={handleChartPointer}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              <linearGradient id={strokeGradientId} x1="0" y1="0" x2="0" y2="1">
                {strokeStops.map((s, idx) => (
                  <stop key={idx} offset={s.offset} stopColor={s.color} />
                ))}
              </linearGradient>

              <linearGradient id={fillGradientId} x1="0" y1="0" x2="0" y2="1">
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
              dataKey="axisLabel"
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              domain={[yMin, yMax]}
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              tickLine={false}
              axisLine={false}
              width={42}
            />
            <Tooltip
              content={<TrendChartTooltip selectedMetric={selectedMetric} />}
              cursor={{ stroke: '#CBD5E1', strokeWidth: 1 }}
            />

            {thresholdLines.map((line) => (
              <ReferenceLine
                key={`${selectedMetric}-${line.value}`}
                y={line.value}
                stroke={line.color}
                strokeDasharray="3 3"
                strokeOpacity={0.75}
                label={{
                  value: line.label,
                  position: 'insideTopRight',
                  fill: line.color,
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            ))}

            <Area
              type="monotone"
              dataKey="metricValue"
              stroke={`url(#${strokeGradientId})`}
              strokeWidth={2.2}
              fill={`url(#${fillGradientId})`}
              dot={false}
              activeDot={{
                r: 4.5,
                fill: '#0F172A',
                stroke: '#FFFFFF',
                strokeWidth: 2,
              }}
              isAnimationActive={!shouldReduceMotion}
              animationDuration={650}
              animationEasing="ease-in-out"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}