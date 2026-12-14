import { GoogleOAuthProvider } from '@react-oauth/google'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { AirisLogo } from './components/AirisLogo'
import { DetailSidebar } from './components/DetailSidebar'
import { LocationLiveBadge } from './components/LocationLiveBadge'
import { MapCanvas } from './components/MapCanvas'
import { NotificationCenter } from './components/NotificationCenter'
import { OverviewView } from './components/OverviewView'
import { ProfileMenu } from './components/ProfileMenu'
import { SearchBar } from './components/SearchBar'
import { UserSessionProvider } from './context/UserSessionContext'
import {
  type CityAirSummary,
  useDirectoryAirQuality,
} from './data/cityDirectory'
import { useLocationAirData } from './hooks/useLocationAirData'
import type {
  ChartMetric,
  GeoSearchResult,
  TimeRange,
} from './types/airQuality'
import { DEFAULT_LOCATION } from './utils/airIndicator'
import {
  TAP_PRESS,
  defaultTransition,
  reducedTransition,
} from './utils/motion'

type ViewMode = 'overview' | 'map'

interface SelectedPoint {
  lat: number
  lon: number
  name: string | null
}

const GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
).trim()

const AQI_LEGEND_ITEMS = [
  { label: 'Baik (0-50)', color: '#22C55E' },
  { label: 'Sedang (51-100)', color: '#EAB308' },
  { label: 'Sensitif (101-150)', color: '#F97316' },
  { label: 'Tidak Sehat (151-200)', color: '#DC2626' },
  { label: 'Bahaya (201+)', color: '#9333EA' },
] as const

function AirisAppContent() {
  const [viewMode, setViewMode] = useState<ViewMode>('overview')
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [sidebarWidth, setSidebarWidth] = useState(0)
  const sidebarWrapRef = useRef<HTMLDivElement>(null)
  const [selectedPoint, setSelectedPoint] = useState<SelectedPoint>({
    lat: DEFAULT_LOCATION.lat,
    lon: DEFAULT_LOCATION.lon,
    name: DEFAULT_LOCATION.name,
  })
  const [flyToVersion, setFlyToVersion] = useState(0)
  const [mapResizeSignal, setMapResizeSignal] = useState(0)
  const shouldReduceMotion = useReducedMotion()
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  const [selectedMetric, setSelectedMetric] = useState<ChartMetric>('pm25')

  const { locationData, isLoading, error, retry } = useLocationAirData(
    selectedPoint.lat,
    selectedPoint.lon,
    selectedPoint.name,
    timeRange,
  )

  const isAtDefault =
    Math.abs(selectedPoint.lat - DEFAULT_LOCATION.lat) < 0.0001 &&
    Math.abs(selectedPoint.lon - DEFAULT_LOCATION.lon) < 0.0001

  const directoryCities = useDirectoryAirQuality(
    isAtDefault ? locationData.current.aqi : null,
    isAtDefault ? locationData.current.pm25 : null,
  )

  // Sinkronkan lebar sidebar agar kontrol peta bergeser tanpa resize kanvas
  useEffect(() => {
    if (viewMode !== 'map') return
    const el = sidebarWrapRef.current
    if (!el) return

    const syncWidth = () => {
      if (window.innerWidth < 1024) {
        setSidebarWidth(0)
        return
      }
      const next = Math.round(el.getBoundingClientRect().width)
      setSidebarWidth((prev) => (prev === next ? prev : next))
    }

    syncWidth()
    const observer = new ResizeObserver(syncWidth)
    observer.observe(el)
    window.addEventListener('resize', syncWidth)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', syncWidth)
    }
  }, [viewMode])

  const handleMapClick = (lat: number, lon: number) => {
    setSelectedPoint({
      lat,
      lon,
      name: null,
    })
  }

  const handleSelectSearchResult = (result: GeoSearchResult) => {
    const parts = [result.name, result.admin1, result.country].filter(
      (part): part is string => Boolean(part),
    )
    const uniqueParts = Array.from(new Set(parts))
    setSelectedPoint({
      lat: result.latitude,
      lon: result.longitude,
      name: uniqueParts.join(', '),
    })
    setFlyToVersion((prev) => prev + 1)
  }

  const handleSelectMapCity = (city: CityAirSummary) => {
    if (city.isDefault) {
      handleResetToDefault()
      return
    }
    const parts = [
      city.name,
      city.region === 'indonesia' ? city.sublabel : undefined,
      city.country,
    ].filter((part): part is string => Boolean(part))
    const uniqueParts = Array.from(new Set(parts))
    setSelectedPoint({
      lat: city.lat,
      lon: city.lon,
      name: uniqueParts.join(', '),
    })
    setFlyToVersion((prev) => prev + 1)
  }

  const handleResetToDefault = () => {
    setSelectedPoint({
      lat: DEFAULT_LOCATION.lat,
      lon: DEFAULT_LOCATION.lon,
      name: DEFAULT_LOCATION.name,
    })
    setFlyToVersion((prev) => prev + 1)
  }

  const motionTransition = shouldReduceMotion
    ? reducedTransition
    : defaultTransition

  if (viewMode === 'overview') {
    return (
      <MotionConfig reducedMotion="user" transition={motionTransition}>
        <OverviewView
          data={locationData}
          isLoading={isLoading}
          error={error}
          onRetry={retry}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          selectedMetric={selectedMetric}
          onMetricChange={setSelectedMetric}
          onSelectSearchResult={handleSelectSearchResult}
          onResetToDefault={handleResetToDefault}
          isAtDefault={isAtDefault}
          onOpenMap={() => setViewMode('map')}
        />
      </MotionConfig>
    )
  }

  const isUnavailable = locationData.current.indicator === 'Tidak Tersedia'
  const activeRightInset = isSidebarOpen ? sidebarWidth : 0

  return (
    <MotionConfig reducedMotion="user" transition={motionTransition}>
      <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#FFFFFF]">
        <header className="relative z-[1150] shrink-0 bg-white px-4 sm:px-6 lg:px-8">
          <div className="w-full px-4 py-2.5 md:px-5 md:py-2">
            <div className="mx-auto flex w-full max-w-[1220px] flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
              <div className="flex items-center justify-between gap-3 md:contents">
                <AirisLogo size="md" onClick={() => setViewMode('overview')} />

                <div className="flex items-center gap-2 md:order-3 sm:gap-2.5">
                  <LocationLiveBadge
                    locationName={locationData.locationName}
                    isAtDefault={isAtDefault}
                    timeLabel={locationData.current.timeLabel}
                    isUnavailable={isUnavailable}
                    isLoading={isLoading}
                    error={error}
                  />

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                    <NotificationCenter
                      data={locationData}
                      isAtDefault={isAtDefault}
                      cities={directoryCities}
                      onSelectCity={handleSelectMapCity}
                    />

                    <ProfileMenu
                      data={locationData}
                      isAtDefault={isAtDefault}
                      onSelectLocation={handleSelectSearchResult}
                      onResetToDefault={handleResetToDefault}
                    />
                  </div>
                </div>
              </div>

              <div className="flex w-full justify-center md:order-2 md:flex-1 md:px-2">
                <SearchBar
                  variant="navbar"
                  isScrolled={true}
                  onSelectLocation={handleSelectSearchResult}
                  onResetToDefault={handleResetToDefault}
                  isAtDefault={isAtDefault}
                />
              </div>
            </div>
          </div>

          {/* Ujung bawah melengkung */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-full"
          >
            <div className="absolute top-0 left-0 h-6 w-6 bg-[radial-gradient(circle_at_100%_100%,transparent_23px,#E5E7EB_23.5px,white_24px)]" />
            <div className="absolute inset-x-6 top-0 h-px bg-[#E5E7EB]" />
            <div className="absolute top-0 right-0 h-6 w-6 bg-[radial-gradient(circle_at_0%_100%,transparent_23px,#E5E7EB_23.5px,white_24px)]" />
          </div>
        </header>

        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Kanvas peta penuh 100% di belakang sidebar agar tidak pernah muncul celah putih saat tutup/buka */}
          <div className="absolute inset-0 z-0">
            <MapCanvas
              lat={selectedPoint.lat}
              lon={selectedPoint.lon}
              locationName={selectedPoint.name ?? locationData.locationName}
              aqi={locationData.current.aqi}
              status={locationData.current.indicator}
              flyToVersion={flyToVersion}
              resizeSignal={mapResizeSignal}
              rightInset={activeRightInset}
              cities={directoryCities}
              onSelectCity={handleSelectMapCity}
              onSelectCoordinates={handleMapClick}
            />
          </div>

          <div className="pointer-events-none relative z-[1000] min-h-0 flex-1">
            <div className="pointer-events-none absolute top-6 left-5 flex items-center">
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                whileTap={TAP_PRESS}
                onClick={() => setViewMode('overview')}
                className="airis-glass-control pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors sm:text-sm"
              >
                <ArrowLeft
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span>Kembali</span>
              </motion.button>
            </div>

            <div className="airis-glass-panel pointer-events-none absolute bottom-24 left-4 hidden max-w-[calc(100%-16.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3.5 py-2 text-[11px] font-medium text-[#334155] sm:flex lg:bottom-5 lg:left-5">
              <span className="font-bold tracking-tight text-[#0F172A]">
                US AQI
              </span>
              {AQI_LEGEND_ITEMS.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="airis-aura-dot !h-2 !w-2 shrink-0"
                    style={{ '--aura-color': item.color } as CSSProperties}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div
            ref={sidebarWrapRef}
            className="pointer-events-none lg:relative lg:z-[1050] lg:flex lg:h-full lg:shrink-0 [&>*]:pointer-events-auto"
          >
            <DetailSidebar
              data={locationData}
              isLoading={isLoading}
              error={error}
              onRetry={retry}
              timeRange={timeRange}
              onTimeRangeChange={setTimeRange}
              selectedMetric={selectedMetric}
              onMetricChange={setSelectedMetric}
              isDesktopOpen={isSidebarOpen}
              onToggleDesktop={() => setIsSidebarOpen((prev) => !prev)}
              onPanelSettled={() => setMapResizeSignal((prev) => prev + 1)}
            />
          </div>
        </main>
      </div>
    </MotionConfig>
  )
}

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || 'missing-client-id'}>
      <UserSessionProvider>
        <AirisAppContent />
      </UserSessionProvider>
    </GoogleOAuthProvider>
  )
}

export default App