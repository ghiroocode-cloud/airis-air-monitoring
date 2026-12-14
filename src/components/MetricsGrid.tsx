import { motion, useInView } from 'framer-motion'
import { Info } from 'lucide-react'
import { useRef } from 'react'
import type { ChartMetric, HourlyDataPoint } from '../types/airQuality'
import { formatMetricValue } from '../utils/airIndicator'
import {
  MetricCard,
  type SparklinePoint,
  type ThresholdBarConfig,
} from './MetricCard'

interface MetricsGridProps {
  current: HourlyDataPoint
  series?: HourlyDataPoint[]
  locationLabel?: string
  variant?: 'overview' | 'sidebar'
  selectedMetric?: ChartMetric
  onSelectMetric?: (metric: ChartMetric) => void
}

type MetricKey = 'pm25' | 'pm10' | 'co' | 'no2' | 'temperature' | 'humidity'

interface MetricDefinition {
  key: MetricKey
  chartMetric?: ChartMetric
  label: string
  subtitle: string
  unit: string
  decimals: number
  sparkColor: string
}

const METRICS: Record<MetricKey, MetricDefinition> = {
  pm25: {
    key: 'pm25',
    chartMetric: 'pm25',
    label: 'PM2.5',
    subtitle: 'Partikulat Halus (< 2.5 µm)',
    unit: 'µg/m³',
    decimals: 1,
    sparkColor: '#D97706',
  },
  pm10: {
    key: 'pm10',
    label: 'PM10',
    subtitle: 'Partikulat Kasar (< 10 µm)',
    unit: 'µg/m³',
    decimals: 1,
    sparkColor: '#D97706',
  },
  co: {
    key: 'co',
    label: 'CO',
    subtitle: 'Karbon Monoksida',
    unit: 'µg/m³',
    decimals: 0,
    sparkColor: '#6366F1',
  },
  no2: {
    key: 'no2',
    label: 'NO₂',
    subtitle: 'Nitrogen Dioksida',
    unit: 'µg/m³',
    decimals: 1,
    sparkColor: '#A855F7',
  },
  temperature: {
    key: 'temperature',
    chartMetric: 'temperature',
    label: 'Suhu',
    subtitle: 'Temperatur Udara',
    unit: '°C',
    decimals: 1,
    sparkColor: '#D97706',
  },
  humidity: {
    key: 'humidity',
    chartMetric: 'humidity',
    label: 'Kelembapan',
    subtitle: 'Kelembapan Relatif',
    unit: '%',
    decimals: 0,
    sparkColor: '#0284C7',
  },
}

// Baris 1: 3 parameter interaktif (sejajar dengan tab grafik PM2.5 · Suhu · Kelembapan)
// Baris 2: 3 parameter polutan pendukung (PM10 · CO · NO₂)
const METRIC_ORDER: MetricKey[] = [
  'pm25',
  'temperature',
  'humidity',
  'pm10',
  'co',
  'no2',
]

const BADGE_GREEN = 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
const BADGE_AMBER = 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
const BADGE_RED = 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]'
const BADGE_BLUE = 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
const BADGE_MUTED = 'bg-[#F1F5F9] text-[#64748B] border-[#E5E7EB]'

function getMetricBadge(
  key: MetricKey,
  val: number | null,
): { label: string; className: string; sparkColorOverride?: string } {
  if (val === null || Number.isNaN(val)) {
    return { label: '—', className: BADGE_MUTED }
  }
  switch (key) {
    case 'pm25':
      if (val <= 15.5) return { label: 'Baik', className: BADGE_GREEN, sparkColorOverride: '#16A34A' }
      if (val <= 55.4) return { label: 'Sedang', className: BADGE_AMBER, sparkColorOverride: '#D97706' }
      return { label: 'Tidak Aman', className: BADGE_RED, sparkColorOverride: '#DC2626' }
    case 'pm10':
      if (val <= 50) return { label: 'Baik', className: BADGE_GREEN, sparkColorOverride: '#16A34A' }
      if (val <= 150) return { label: 'Sedang', className: BADGE_AMBER, sparkColorOverride: '#D97706' }
      return { label: 'Tidak Aman', className: BADGE_RED, sparkColorOverride: '#DC2626' }
    case 'co':
      if (val <= 4000) return { label: 'Baik', className: BADGE_GREEN }
      if (val <= 10000) return { label: 'Sedang', className: BADGE_AMBER }
      return { label: 'Tidak Aman', className: BADGE_RED }
    case 'no2':
      if (val <= 40) return { label: 'Baik', className: BADGE_GREEN }
      if (val <= 200) return { label: 'Sedang', className: BADGE_AMBER }
      return { label: 'Tidak Aman', className: BADGE_RED }
    case 'temperature':
      if (val < 20) return { label: 'Dingin', className: BADGE_BLUE }
      if (val <= 32) return { label: 'Normal', className: BADGE_GREEN }
      return { label: 'Panas', className: BADGE_AMBER }
    case 'humidity':
      if (val < 40) return { label: 'Kering', className: BADGE_AMBER }
      if (val <= 70) return { label: 'Normal', className: BADGE_GREEN }
      return { label: 'Tinggi', className: BADGE_BLUE }
  }
}

function getThresholdConfig(
  key: MetricKey,
  val: number | null,
  decimals: number,
): ThresholdBarConfig {
  const clampPct = (v: number, min: number, max: number) =>
    Math.min(96, Math.max(4, ((v - min) / (max - min)) * 100))

  const stdSegments = [
    { flex: 1, color: '#6EE7B7' },
    { flex: 1, color: '#FDE047' },
    { flex: 1, color: '#FDBA74' },
    { flex: 1, color: '#FCA5A5' },
  ]
  const humSegments = [
    { flex: 1, color: '#FDE68A' },
    { flex: 1, color: '#6EE7B7' },
    { flex: 1, color: '#7DD3FC' },
  ]

  const hasVal = val !== null && !Number.isNaN(val)
  const label = hasVal
    ? key === 'humidity'
      ? `${formatMetricValue(val, 0)}%`
      : formatMetricValue(val, decimals)
    : null

  switch (key) {
    case 'pm25':
      return {
        markerPercent: hasVal ? clampPct(val, 0, 100) : 0,
        markerLabel: label,
        segments: stdSegments,
      }
    case 'pm10':
      return {
        markerPercent: hasVal ? clampPct(val, 0, 150) : 0,
        markerLabel: label,
        segments: stdSegments,
      }
    case 'co':
      return {
        markerPercent: hasVal ? clampPct(val, 0, 10000) : 0,
        markerLabel: label,
        segments: stdSegments,
      }
    case 'no2':
      return {
        markerPercent: hasVal ? clampPct(val, 0, 200) : 0,
        markerLabel: label,
        segments: stdSegments,
      }
    case 'temperature':
      return {
        markerPercent: hasVal ? clampPct(val, 15, 40) : 0,
        markerLabel: label,
        segments: [
          { flex: 1, color: '#93C5FD' },
          { flex: 1.5, color: '#6EE7B7' },
          { flex: 1, color: '#FDE047' },
          { flex: 1, color: '#FCA5A5' },
        ],
      }
    case 'humidity':
      return {
        markerPercent: hasVal ? clampPct(val, 0, 100) : 0,
        markerLabel: label,
        segments: humSegments,
      }
  }
}

function getDeltaInfo(
  key: MetricKey,
  currentVal: number | null,
  series: HourlyDataPoint[],
  unit: string,
  decimals: number,
): { text: string; className: string } {
  if (currentVal === null || Number.isNaN(currentVal) || series.length < 2) {
    return { text: '→ Data real-time', className: 'text-[#64748B]' }
  }
  const prevVal = series[1]?.[key]
  if (prevVal === null || prevVal === undefined || Number.isNaN(prevVal)) {
    return { text: '→ Stabil', className: 'text-[#64748B]' }
  }
  const diff = currentVal - prevVal
  const threshold = decimals === 0 ? 0.5 : 0.05
  if (Math.abs(diff) <= threshold) {
    return { text: '→ Stabil', className: 'text-[#64748B]' }
  }
  const sign = diff > 0 ? '+' : ''
  const arrow = diff > 0 ? '↑' : '↓'
  const suffix =
    key === 'humidity'
      ? diff > 0
        ? '(Meningkat)'
        : '(Menurun)'
      : 'vs +1 jam'
  const color =
    key === 'humidity'
      ? 'text-[#0284C7]'
      : diff > 0
        ? 'text-[#D97706]'
        : 'text-[#15803D]'
  return {
    text: `${arrow} ${sign}${diff.toFixed(decimals)} ${unit} ${suffix}`,
    className: color,
  }
}

function getReferenceText(
  key: MetricKey,
  series: HourlyDataPoint[],
): string {
  const validValues = series
    .slice(0, 24)
    .map((p) => p[key])
    .filter((v): v is number => v !== null && !Number.isNaN(v))

  const min24 = validValues.length > 0 ? Math.min(...validValues) : null
  const max24 = validValues.length > 0 ? Math.max(...validValues) : null

  switch (key) {
    case 'pm25':
      return 'Baku Mutu: 55 µg/m³ • WHO: 15 µg/m³'
    case 'pm10':
      return max24 !== null
        ? `Baku Mutu: 75 µg/m³ • Maks 24j: ${max24.toFixed(1)} µg/m³`
        : 'Baku Mutu: 75 µg/m³'
    case 'co':
      return 'Baku Mutu: 10.000 µg/m³'
    case 'no2':
      return max24 !== null
        ? `Baku Mutu: 200 µg/m³ • Maks 24j: ${max24.toFixed(1)} µg/m³`
        : 'Baku Mutu: 200 µg/m³'
    case 'temperature':
      return min24 !== null && max24 !== null
        ? `Min: ${min24.toFixed(1)}°C • Maks: ${max24.toFixed(1)}°C`
        : 'Rentang nyaman: 20°C – 32°C'
    case 'humidity':
      return 'Rentang Nyaman: 40% – 60%'
  }
}

function buildSparklineData(
  key: MetricKey,
  series: HourlyDataPoint[],
): { points: SparklinePoint[]; labels: [string, string, string] } {
  const slice = series.slice(0, 12)
  const points: SparklinePoint[] = slice.map((p, idx) => ({
    idx,
    label: p.timeLabel,
    value: p[key],
  }))
  const first = slice[0]?.timeLabel ?? '—'
  const mid = slice[Math.floor(slice.length / 2)]?.timeLabel ?? '—'
  const last = slice[slice.length - 1]?.timeLabel ?? '—'
  return { points, labels: [first, mid, last] }
}

export function MetricsGrid({
  current,
  series = [],
  locationLabel = 'FMIPA UGM',
  variant = 'overview',
  selectedMetric,
  onSelectMetric,
}: MetricsGridProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const isOverview = variant === 'overview'
  const isOverviewInView = useInView(sectionRef, { once: true, amount: 0.15 })
  const isRevealed = isOverview ? isOverviewInView : true
  const formattedClock = current.timeLabel.replace(':', '.')

  return (
    <motion.section
      ref={sectionRef}
      aria-label="Parameter Kualitas Udara dan Cuaca"
      className={isOverview ? 'space-y-5' : undefined}
    >
      {isOverview && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 className="text-xl leading-7 font-bold tracking-[-0.02em] text-[#0F172A] sm:text-2xl">
              Pemantauan Kualitas Udara &amp; Cuaca
            </h2>
            <p className="mt-1 text-xs font-medium text-[#64748B] tabular-nums sm:text-sm">
              Data real-time Lokasi {locationLabel} • Diperbarui: {current.dayName},{' '}
              {current.dateLabel} {formattedClock} WIB
            </p>
          </div>

          <div className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569]">
            <Info
              className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Standar Baku Mutu PP No. 22/2021 &amp; WHO</span>
          </div>
        </motion.div>
      )}

      <div
        className={
          isOverview
            ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid grid-cols-2 gap-2.5'
        }
      >
        {METRIC_ORDER.map((key, index) => {
          const metric = METRICS[key]
          const rawValue = current[key]
          const isNull = rawValue === null || Number.isNaN(rawValue)
          const chartMetric = metric.chartMetric
          const canSelect = Boolean(chartMetric && onSelectMetric)

          const badge = getMetricBadge(key, rawValue)
          const spark = buildSparklineData(key, series)
          const threshold = getThresholdConfig(key, rawValue, metric.decimals)

          if (!isOverview) {
            return (
              <MetricCard
                key={key}
                label={metric.label}
                subtitle={metric.subtitle}
                value={formatMetricValue(rawValue, metric.decimals)}
                numericValue={rawValue}
                decimals={metric.decimals}
                unit={metric.unit}
                isNull={isNull}
                badgeLabel={badge.label}
                badgeClassName={badge.className}
                sparklineData={spark.points}
                sparklineColor={badge.sparkColorOverride ?? metric.sparkColor}
                thresholdBar={threshold}
                compact={true}
                isRevealed={isRevealed}
                animIndex={index}
                isSelected={canSelect && selectedMetric === chartMetric}
                onSelect={
                  canSelect && chartMetric && onSelectMetric
                    ? () => onSelectMetric(chartMetric)
                    : undefined
                }
                selectTitle={
                  canSelect ? `Tampilkan tren ${metric.label} pada grafik` : undefined
                }
              />
            )
          }

          const delta = getDeltaInfo(
            key,
            rawValue,
            series,
            metric.unit,
            metric.decimals,
          )
          const refText = getReferenceText(key, series)

          return (
            <MetricCard
              key={key}
              label={metric.label}
              subtitle={metric.subtitle}
              value={formatMetricValue(rawValue, metric.decimals)}
              numericValue={rawValue}
              decimals={metric.decimals}
              unit={metric.unit}
              isNull={isNull}
              badgeLabel={badge.label}
              badgeClassName={badge.className}
              deltaText={delta.text}
              deltaClassName={delta.className}
              sparklineData={spark.points}
              sparklineColor={badge.sparkColorOverride ?? metric.sparkColor}
              sparklineTimeLabels={spark.labels}
              thresholdBar={threshold}
              referenceText={refText}
              compact={false}
              isRevealed={isRevealed}
              animIndex={index}
              isSelected={canSelect && selectedMetric === chartMetric}
              onSelect={
                canSelect && chartMetric && onSelectMetric
                  ? () => onSelectMetric(chartMetric)
                  : undefined
              }
              selectTitle={
                canSelect ? `Tampilkan tren ${metric.label} pada grafik` : undefined
              }
            />
          )
        })}
      </div>
    </motion.section>
  )
}