import type { CSSProperties } from 'react'
import type { ChartMetric, HourlyDataPoint } from '../types/airQuality'
import { CHART_METRIC_META, formatMetricValue } from '../utils/airIndicator'
import { getStatusPalette } from '../utils/statusPalette'

interface TrendChartTooltipProps {
  active?: boolean
  payload?: Array<{ payload: HourlyDataPoint }>
  selectedMetric: ChartMetric
}

export function TrendChartTooltip({
  active,
  payload,
  selectedMetric,
}: TrendChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const point = payload[0].payload
  const meta = CHART_METRIC_META[selectedMetric]
  const rawValue = point[selectedMetric]
  const isNull = rawValue === null || Number.isNaN(rawValue)
  const isPm25 = selectedMetric === 'pm25'
  const palette = getStatusPalette(point.indicator)
  const formattedClock = point.timeLabel.replace(':', '.')

  return (
    <div className="airis-glass-panel rounded-xl px-3 py-2 text-xs ring-1 ring-[#0F172A]/8">
      <p className="font-medium text-[#475569] tabular-nums">
        {point.dayName}, {point.dateLabel} · {formattedClock} WIB
      </p>
      <div className="mt-1 flex items-center justify-between gap-3 tabular-nums">
        <span className="text-[#475569]">
          {meta.label}:{' '}
          {isNull ? (
            <span className="text-[#94A3B8]">-</span>
          ) : (
            <>
              <span
                className="font-bold text-[#0F172A]"
                style={isPm25 ? { color: palette.fg } : undefined}
              >
                {formatMetricValue(rawValue, meta.decimals)}
              </span>{' '}
              <span className="text-[#64748B]">{meta.unit}</span>
            </>
          )}
        </span>

        {isPm25 && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
            <span
              aria-hidden="true"
              className="airis-aura-dot !h-1.5 !w-1.5"
              style={{ '--aura-color': palette.line } as CSSProperties}
            />
            {point.indicator}
          </span>
        )}
      </div>
    </div>
  )
}