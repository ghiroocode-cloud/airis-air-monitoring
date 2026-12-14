import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type {
  ChartMetric,
  LocationAirData,
  TimeRange,
} from '../types/airQuality'
import {
  formatCoordinates,
  isCoordinateLocationName,
} from '../utils/airIndicator'
import {
  MOBILE_DRAWER_PEEK,
  TAP_PRESS,
  spring,
  useIsDesktop,
} from '../utils/motion'
import { AqiStatusCard } from './AqiStatusCard'
import { DataStatusBanner } from './DataStatusBanner'
import { MetricsGrid } from './MetricsGrid'
import { SidebarMobileHandle } from './SidebarMobileHandle'
import { TrendChart } from './TrendChart'

interface DetailSidebarProps {
  data: LocationAirData
  isLoading: boolean
  error: string | null
  onRetry: () => void
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  selectedMetric: ChartMetric
  onMetricChange: (metric: ChartMetric) => void
  isDesktopOpen: boolean
  onToggleDesktop: () => void
  /** Dipanggil setelah animasi panel desktop selesai (untuk map.invalidateSize). */
  onPanelSettled?: () => void
}

function getInitialDrawerHeight(): number {
  if (typeof window === 'undefined') return 0
  return Math.min(window.innerHeight * 0.8, window.innerHeight - 64)
}

export function DetailSidebar({
  data,
  isLoading,
  error,
  onRetry,
  timeRange,
  onTimeRangeChange,
  selectedMetric,
  onMetricChange,
  isDesktopOpen,
  onToggleDesktop,
  onPanelSettled,
}: DetailSidebarProps) {
  const isDesktop = useIsDesktop()
  const panelRef = useRef<HTMLDivElement>(null)
  const [isMobileExpanded, setIsMobileExpanded] = useState(false)
  const [drawerHeight, setDrawerHeight] = useState(getInitialDrawerHeight)
  // Wadah desktop tetap selebar panel sampai animasi tutup benar-benar selesai.
  const [isLayoutOpen, setIsLayoutOpen] = useState(isDesktopOpen)
  const isWrapperExpanded = isDesktopOpen || isLayoutOpen

  // Tinggi drawer mobile mengikuti perubahan ukuran layar/orientasi.
  useEffect(() => {
    const el = panelRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      setDrawerHeight(el.offsetHeight)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const displayTitle = isCoordinateLocationName(data.locationName)
    ? 'Area Terpilih'
    : data.locationName

  const formattedClock = data.current.timeLabel.replace(':', '.')

  const isContentHidden = isDesktop ? !isDesktopOpen : !isMobileExpanded
  const animateTarget = isDesktop
    ? { x: isDesktopOpen ? '0%' : '100%', y: 0 }
    : {
        x: '0%',
        y: isMobileExpanded ? 0 : Math.max(0, drawerHeight - MOBILE_DRAWER_PEEK),
      }

  const handleAnimationComplete = () => {
    if (!isDesktop) return
    setIsLayoutOpen(isDesktopOpen)
    onPanelSettled?.()
  }

  return (
    <div
      className={`lg:relative lg:h-full lg:shrink-0 ${
        isWrapperExpanded ? 'lg:w-[430px] xl:w-[460px]' : 'lg:w-0'
      }`}
    >
      <motion.div
        ref={panelRef}
        initial={false}
        animate={animateTarget}
        transition={spring.panel}
        onAnimationComplete={handleAnimationComplete}
        className="fixed inset-x-0 bottom-0 z-[1001] flex h-[80dvh] max-h-[calc(100dvh-4rem)] flex-col rounded-t-2xl border-t border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)] lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:max-h-none lg:w-[430px] lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-none xl:w-[460px]"
      >
        {/* Tombol toggle ikut panel; tetap terlihat di tepi peta saat wadah w-0 */}
        <motion.button
          type="button"
          whileTap={TAP_PRESS}
          onClick={onToggleDesktop}
          aria-expanded={isDesktopOpen}
          aria-label={
            isDesktopOpen ? 'Tutup panel detail kanan' : 'Buka panel detail kanan'
          }
          title={isDesktopOpen ? 'Sembunyikan panel' : 'Tampilkan panel'}
          className="absolute top-1/2 -left-7 z-[1002] hidden h-12 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-xl border border-r-0 border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] lg:flex"
        >
          {isDesktopOpen ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </motion.button>

        <SidebarMobileHandle
          title={displayTitle}
          current={data.current}
          isExpanded={isMobileExpanded}
          onToggle={() => setIsMobileExpanded((prev) => !prev)}
        />

        <aside
          aria-label="Panel Detail Lokasi"
          aria-hidden={isContentHidden}
          inert={isContentHidden}
          className="min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        >
          <div
            className={`w-full space-y-4 px-5 py-5 transition-opacity duration-200 lg:w-[430px] xl:w-[460px] ${
              isLoading ? 'opacity-85' : 'opacity-100'
            }`}
          >
            <header className="space-y-1">
              <div className="flex items-start gap-2">
                <MapPin
                  className="mt-1 h-5 w-5 shrink-0 text-[#0F172A]"
                  aria-hidden="true"
                />
                <h1 className="text-lg font-semibold leading-snug tracking-[-0.015em] text-[#0F172A] sm:text-xl">
                  {displayTitle}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-7 text-xs font-medium text-[#64748B]">
                <span className="tabular-nums">
                  {formatCoordinates(data.lat, data.lon)}
                </span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {data.current.dayName}, {data.current.dateLabel}{' '}
                  {formattedClock} WIB
                </span>
              </div>
            </header>

            {(isLoading || error) && (
              <DataStatusBanner
                isLoading={isLoading}
                error={error}
                onRetry={onRetry}
                compact
              />
            )}

            <AqiStatusCard current={data.current} compact />

            <MetricsGrid
              current={data.current}
              series={data.series}
              variant="sidebar"
              selectedMetric={selectedMetric}
              onSelectMetric={onMetricChange}
            />

            <TrendChart
              series={data.series}
              timeRange={timeRange}
              onTimeRangeChange={onTimeRangeChange}
              selectedMetric={selectedMetric}
              onMetricChange={onMetricChange}
            />
          </div>
        </aside>
      </motion.div>
    </div>
  )
}