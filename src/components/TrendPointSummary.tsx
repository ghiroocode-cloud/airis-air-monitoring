import { type CSSProperties, useMemo } from 'react'
import type {
  ChartMetric,
  HourlyDataPoint,
  TimeRange,
} from '../types/airQuality'
import { CHART_METRIC_META, formatMetricValue } from '../utils/airIndicator'
import { getStatusPalette } from '../utils/statusPalette'
import { ValueCrossfade } from './ValueCrossfade'

interface TrendPointSummaryProps {
  point: HourlyDataPoint
  series: HourlyDataPoint[]
  selectedMetric: ChartMetric
  timeRange: TimeRange
}

function computeMetricStats(
  series: HourlyDataPoint[],
  metric: ChartMetric,
): { min: number | null; avg: number | null; max: number | null } {
  const valid = series
    .map((item) => item[metric])
    .filter((val): val is number => val !== null && !Number.isNaN(val))

  if (valid.length === 0) {
    return { min: null, avg: null, max: null }
  }

  let min = valid[0]
  let max = valid[0]
  let sum = 0

  for (const val of valid) {
    if (val < min) min = val
    if (val > max) max = val
    sum += val
  }

  return {
    min,
    avg: sum / valid.length,
    max,
  }
}

export function TrendPointSummary({
  point,
  series,
  selectedMetric,
  timeRange,
}: TrendPointSummaryProps) {
  const meta = CHART_METRIC_META[selectedMetric]
  const palette = getStatusPalette(point.indicator)
  const stats = useMemo(
    () => computeMetricStats(series, selectedMetric),
    [series, selectedMetric],
  )

  const rawPointVal = point[selectedMetric]
  const isPointNull = rawPointVal === null || Number.isNaN(rawPointVal)
  const formattedPointVal = formatMetricValue(rawPointVal, meta.decimals)
  const isPm25Tab = selectedMetric === 'pm25'
  const formattedClock = point.timeLabel.replace(':', '.')

  const statusBadge = (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: palette.badgeBg, color: palette.fg }}
    >
      <span
        aria-hidden="true"
        className="airis-aura-dot !h-1.5 !w-1.5"
        style={{ '--aura-color': palette.line } as CSSProperties}
      />
      {point.indicator}
    </span>
  )

  const renderStatValue = (val: number | null) => {
    if (val === null || Number.isNaN(val)) {
      return <span className="text-[#94A3B8]">-</span>
    }
    return (
      <>
        <span>{formatMetricValue(val, meta.decimals)}</span>{' '}
        <span className="font-medium text-[#64748B]">{meta.unit}</span>
      </>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-gradient-to-br from-[#F8FAFC] to-white px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1">
              <span
                className={`text-xl leading-6 font-bold tracking-[-0.02em] tabular-nums ${
                  isPointNull ? 'text-[#94A3B8]' : 'text-[#0F172A]'
                }`}
                style={
                  isPm25Tab && !isPointNull ? { color: palette.fg } : undefined
                }
              >
                <ValueCrossfade
                  valueKey={`${selectedMetric}-${formattedPointVal}`}
                  disabled={timeRange === '30d'}
                >
                  {formattedPointVal}
                </ValueCrossfade>
              </span>
              {!isPointNull && (
                <span className="text-xs font-medium text-[#64748B]">
                  {meta.unit}
                </span>
              )}
              <span className="ml-1.5 text-xs font-medium text-[#64748B]">
                · {meta.label}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748B] tabular-nums">
              {point.dayName}, {point.dateLabel} · {formattedClock} WIB
            </p>
          </div>

          {isPm25Tab && statusBadge}
        </div>

        {!isPm25Tab && (
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E2E8F0]/80 pt-2 text-xs">
            <span className="font-medium text-[#64748B] tabular-nums">
              PM2.5{' '}
              {point.pm25 !== null && !Number.isNaN(point.pm25) ? (
                <>
                  <span className="font-semibold" style={{ color: palette.fg }}>
                    {formatMetricValue(point.pm25, 1)}
                  </span>{' '}
                  µg/m³
                </>
              ) : (
                <span className="text-[#94A3B8]">-</span>
              )}
            </span>
            {statusBadge}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 divide-x divide-[#E2E8F0]/80 rounded-xl border border-[#E2E8F0]/90 bg-white py-2 text-center">
        <div className="px-1.5">
          <p className="text-[10px] font-semibold tracking-wide text-[#94A3B8] uppercase">
            Terendah
          </p>
          <p className="mt-0.5 text-xs font-bold text-[#0F172A] tabular-nums">
            {renderStatValue(stats.min)}
          </p>
        </div>
        <div className="px-1.5">
          <p className="text-[10px] font-semibold tracking-wide text-[#94A3B8] uppercase">
            Rata-rata
          </p>
          <p className="mt-0.5 text-xs font-bold text-[#0F172A] tabular-nums">
            {renderStatValue(stats.avg)}
          </p>
        </div>
        <div className="px-1.5">
          <p className="text-[10px] font-semibold tracking-wide text-[#94A3B8] uppercase">
            Puncak
          </p>
          <p className="mt-0.5 text-xs font-bold text-[#0F172A] tabular-nums">
            {renderStatValue(stats.max)}
          </p>
        </div>
      </div>
    </div>
  )
}