import { ChevronDown, ChevronUp } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { HourlyDataPoint } from '../types/airQuality'
import { formatMetricValue } from '../utils/airIndicator'
import { MOBILE_DRAWER_PEEK } from '../utils/motion'
import { getStatusPalette } from '../utils/statusPalette'

interface SidebarMobileHandleProps {
  title: string
  current: HourlyDataPoint
  isExpanded: boolean
  onToggle: () => void
}

export function SidebarMobileHandle({
  title,
  current,
  isExpanded,
  onToggle,
}: SidebarMobileHandleProps) {
  const palette = getStatusPalette(current.indicator)
  const hasAqi = current.aqi !== null && !Number.isNaN(current.aqi)

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isExpanded}
      aria-label={isExpanded ? 'Ciutkan panel detail' : 'Perluas panel detail'}
      style={{ height: MOBILE_DRAWER_PEEK }}
      className="flex w-full shrink-0 cursor-pointer flex-col items-center px-4 pt-2 pb-2.5 text-left lg:hidden"
    >
      <span className="mb-1.5 h-1 w-10 rounded-full bg-[#CBD5E1]" />
      <div className="flex w-full items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-[-0.015em] text-[#0F172A]">
            {title}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B] tabular-nums">
            <span>
              US AQI{' '}
              <span
                className={
                  hasAqi ? 'font-bold text-[#0F172A]' : 'text-[#94A3B8]'
                }
              >
                {formatMetricValue(current.aqi, 0)}
              </span>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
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
              {current.indicator}
            </span>
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A]">
          <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </div>
    </button>
  )
}