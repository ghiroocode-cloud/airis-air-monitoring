import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronsDown, MapPin } from 'lucide-react'
import { type CSSProperties, useId } from 'react'
import mainDashboardBg from '../assets/main-dashboard-bg.webp'
import {
  type CityAirSummary,
  useDirectoryAirQuality,
} from '../data/cityDirectory'
import type {
  ChartMetric,
  GeoSearchResult,
  LocationAirData,
  TimeRange,
} from '../types/airQuality'
import {
  formatCoordinates,
  isCoordinateLocationName,
} from '../utils/airIndicator'
import { createStagger, fadeUpItem } from '../utils/motion'
import { AirQualityRanking } from './AirQualityRanking'
import { AqiStatusCard } from './AqiStatusCard'
import { CityDirectory } from './CityDirectory'
import { DataStatusBanner } from './DataStatusBanner'
import { HourlyForecastCard } from './HourlyForecastCard'
import { MapPreviewCard } from './MapPreviewCard'
import { MerapiBanner } from './MerapiBanner'
import { MetricsGrid } from './MetricsGrid'
import { OverviewFooter } from './OverviewFooter'
import { OverviewHeader } from './OverviewHeader'

interface OverviewViewProps {
  data: LocationAirData
  isLoading: boolean
  error: string | null
  onRetry: () => void
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  selectedMetric: ChartMetric
  onMetricChange: (metric: ChartMetric) => void
  onSelectSearchResult: (result: GeoSearchResult) => void
  onResetToDefault: () => void
  isAtDefault: boolean
  onOpenMap: () => void
}

function getHeroHeadlineTitle(
  locationName: string,
  isAtDefault: boolean,
): string {
  if (isAtDefault) return 'Yogyakarta'
  if (isCoordinateLocationName(locationName)) return 'Area Terpilih'
  return locationName.split(',')[0].trim()
}

function getMarkerTitle(locationName: string, isAtDefault: boolean): string {
  if (isAtDefault) return 'FMIPA UGM'
  if (isCoordinateLocationName(locationName)) return 'Area Terpilih'
  return locationName.split(',')[0].trim()
}

function getRegionBreadcrumb(locationName: string, isAtDefault: boolean): string {
  if (isAtDefault) return 'DI Yogyakarta · Indonesia'
  if (isCoordinateLocationName(locationName)) return 'Koordinat Aktif'
  const segments = locationName
    .split(',')
    .slice(1)
    .map((seg) => seg.trim())
    .filter(Boolean)
  return segments.length > 0 ? segments.join(' · ') : 'Lokasi Terpilih'
}

const OVERVIEW_STAGGER = createStagger()

const SKY_BIRDS = [
  { top: '18%', size: 24, dur: '24s', delay: '-4s', flap: '0.72s', opacity: 0.72 },
  { top: '21.5%', size: 19, dur: '24s', delay: '-5.8s', flap: '0.64s', opacity: 0.6 },
  { top: '25%', size: 16, dur: '27s', delay: '-14s', flap: '0.68s', opacity: 0.55 },
  { top: '32%', size: 21, dur: '29s', delay: '-19s', flap: '0.76s', opacity: 0.62 },
] as const

function MaskedWordReveal({
  text,
  delayOffset = 0,
  step = 0.06,
}: {
  text: string
  delayOffset?: number
  step?: number
}) {
  const shouldReduceMotion = useReducedMotion()
  const words = text.split(' ').filter(Boolean)

  if (shouldReduceMotion) {
    return <>{text}</>
  }

  return (
    <>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '105%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '-65%', opacity: 0 }}
            transition={{
              duration: 0.52,
              delay: delayOffset + idx * step,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </>
  )
}

function HeroSkyAtmosphere() {
  const uid = useId().replace(/:/g, '')
  const windTealGrad = `hero-wind-teal-${uid}`
  const windLightGrad = `hero-wind-light-${uid}`

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className="airis-mist-layer absolute top-[24%] -left-[8%] h-40 w-[116%] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 55% 60% at 50% 50%, rgba(255,255,255,0.68) 0%, rgba(224,242,254,0.35) 50%, transparent 100%)',
        }}
      />

      <svg
        viewBox="0 0 1440 460"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-x-0 top-10 h-[420px] w-full"
      >
        <defs>
          <linearGradient id={windTealGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0F766E" stopOpacity="0" />
            <stop offset="35%" stopColor="#0F766E" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#0284C7" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={windLightGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-120 120 C 200 84, 470 154, 810 112 C 1100 76, 1290 124, 1560 92"
          stroke={`url(#${windTealGrad})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          className="airis-wind-line"
          style={
            {
              '--wind-dur': '11s',
              '--wind-delay': '-2s',
            } as CSSProperties
          }
        />
        <path
          d="M-140 212 C 210 246, 520 170, 860 206 C 1130 234, 1320 184, 1580 210"
          stroke={`url(#${windLightGrad})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          className="airis-wind-line"
          style={
            {
              '--wind-dur': '13s',
              '--wind-delay': '-7s',
            } as CSSProperties
          }
        />
        <path
          d="M-110 308 C 250 280, 560 330, 910 296 C 1180 272, 1360 308, 1570 288"
          stroke={`url(#${windTealGrad})`}
          strokeWidth="1.9"
          strokeLinecap="round"
          className="airis-wind-line"
          style={
            {
              '--wind-dur': '15s',
              '--wind-delay': '-5s',
            } as CSSProperties
          }
        />
      </svg>

      {SKY_BIRDS.map((bird, idx) => (
        <div
          key={idx}
          className="airis-bird-glide absolute left-0"
          style={
            {
              top: bird.top,
              '--bird-dur': bird.dur,
              '--bird-delay': bird.delay,
            } as CSSProperties
          }
        >
          <svg
            width={bird.size}
            height={Math.round(bird.size * 0.56)}
            viewBox="0 0 28 16"
            fill="none"
            style={{ opacity: bird.opacity }}
          >
            <path
              d="M2 11.5 Q 8 2.2, 14 9.5 Q 20 2.2, 26 11.5"
              stroke="#1E293B"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="airis-bird-wings"
              style={{ '--flap-dur': bird.flap } as CSSProperties}
            />
          </svg>
        </div>
      ))}
    </div>
  )
}

export function OverviewView({
  data,
  isLoading,
  error,
  onRetry,
  timeRange,
  onTimeRangeChange,
  selectedMetric,
  onMetricChange,
  onSelectSearchResult,
  onResetToDefault,
  isAtDefault,
  onOpenMap,
}: OverviewViewProps) {
  const shouldReduceMotion = useReducedMotion()

  const directoryCities = useDirectoryAirQuality(
    isAtDefault ? data.current.aqi : null,
    isAtDefault ? data.current.pm25 : null,
  )

  const isCoordOnly = isCoordinateLocationName(data.locationName)
  const headlineLocation = getHeroHeadlineTitle(data.locationName, isAtDefault)
  const markerTitle = getMarkerTitle(data.locationName, isAtDefault)
  const regionBreadcrumb = getRegionBreadcrumb(data.locationName, isAtDefault)
  const fullSubtitleLocation = isCoordOnly
    ? `Area Terpilih (${data.locationName})`
    : data.locationName

  const handleScrollDown = () => {
    const target = document.getElementById('detail-metrics')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleSelectDirectoryCity = (city: CityAirSummary) => {
    if (city.isDefault) {
      onResetToDefault()
    } else {
      onSelectSearchResult({
        id: city.id,
        name: city.name,
        admin1: city.region === 'indonesia' ? city.sublabel : undefined,
        country: city.country,
        latitude: city.lat,
        longitude: city.lon,
      })
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#FFFFFF] text-[#0F172A]">
      <div className="relative overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[640px] overflow-hidden select-none sm:h-[680px] lg:h-[700px]"
        >
          <img
            src={mainDashboardBg}
            alt=""
            className="h-full w-full object-cover object-center"
            draggable={false}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/55 via-white/20 to-transparent" />
          <HeroSkyAtmosphere />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-white via-white/85 to-transparent" />
        </div>

        <OverviewHeader
          data={data}
          isLoading={isLoading}
          error={error}
          isAtDefault={isAtDefault}
          cities={directoryCities}
          onSelectCity={handleSelectDirectoryCity}
          onSelectSearchResult={onSelectSearchResult}
          onResetToDefault={onResetToDefault}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1220px] px-4 pt-6 pb-8 sm:px-6 sm:pt-10 sm:pb-10 lg:px-8 lg:pt-12">
          {(isLoading || error) && (
            <div className="mb-5">
              <DataStatusBanner
                isLoading={isLoading}
                error={error}
                onRetry={onRetry}
              />
            </div>
          )}

          <motion.section
            variants={OVERVIEW_STAGGER}
            initial="hidden"
            animate="show"
            aria-label="Ringkasan Lokasi dan Status Udara"
            className={`grid gap-7 transition-opacity duration-200 lg:grid-cols-12 lg:items-stretch lg:gap-10 ${
              isLoading ? 'opacity-90' : 'opacity-100'
            }`}
          >
            <motion.div
              variants={fadeUpItem}
              className="flex flex-col justify-between gap-6 lg:col-span-6"
            >
              <div className="space-y-3.5">
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-wrap items-center gap-1.5 text-xs leading-4 font-medium text-[#475569]"
                >
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[#0F172A]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[#0F172A]">
                    {regionBreadcrumb}
                  </span>
                  <span className="text-[#94A3B8]" aria-hidden="true">
                    •
                  </span>
                  <span className="tabular-nums">
                    {formatCoordinates(data.lat, data.lon)}
                  </span>
                </motion.div>

                <h1 className="text-[34px] leading-[1.12] font-bold tracking-[-0.025em] text-[#0F172A] sm:text-[44px] lg:text-[48px]">
                  <MaskedWordReveal text="Kualitas Udara" delayOffset={0.04} />
                  {isAtDefault ? (
                    <span className="block">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={headlineLocation}
                          className="inline-block"
                        >
                          <MaskedWordReveal
                            text={headlineLocation}
                            delayOffset={0.14}
                          />
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  ) : (
                    <>
                      {' '}
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={headlineLocation}
                          className="inline"
                        >
                          <MaskedWordReveal
                            text={headlineLocation}
                            delayOffset={0.08}
                          />
                        </motion.span>
                      </AnimatePresence>
                    </>
                  )}
                </h1>

                <motion.p
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.5,
                    delay: 0.22,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="max-w-lg text-sm leading-[22px] text-[#334155] sm:text-[15px] sm:leading-6"
                >
                  Pantau indeks kualitas udara (US AQI), konsentrasi polutan
                  PM2.5, PM10, CO, NO2, serta suhu dan kelembapan per jam.
                </motion.p>
              </div>

              <AqiStatusCard current={data.current} />
            </motion.div>

            <motion.div
              variants={fadeUpItem}
              className="relative lg:col-span-6"
            >
              <MapPreviewCard
                lat={data.lat}
                lon={data.lon}
                locationName={fullSubtitleLocation}
                markerTitle={markerTitle}
                aqi={data.current.aqi}
                status={data.current.indicator}
                cities={directoryCities}
                onSelectCity={handleSelectDirectoryCity}
                onOpenMap={onOpenMap}
              />
            </motion.div>
          </motion.section>

          <div className="mt-8 flex justify-center sm:mt-10">
            <motion.button
              type="button"
              onClick={handleScrollDown}
              whileHover={{ y: 2 }}
              whileTap={{ scale: 0.97 }}
              className="airis-glass-chip group inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#475569] transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <motion.span
                aria-hidden="true"
                animate={{ y: [0, 3.5, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="inline-flex"
              >
                <ChevronsDown className="h-4 w-4" strokeWidth={1.85} />
              </motion.span>
              <span>Geser ke bawah</span>
            </motion.button>
          </div>
        </div>
      </div>

      <main className="relative z-10 flex-1">
        <div
          id="detail-metrics"
          className="mx-auto w-full max-w-[1220px] scroll-mt-24 space-y-6 px-4 pt-4 pb-6 sm:px-6 lg:px-8"
        >
          <MetricsGrid
            current={data.current}
            series={data.series}
            locationLabel={markerTitle}
            variant="overview"
            selectedMetric={selectedMetric}
            onSelectMetric={onMetricChange}
          />

          <div id="prakiraan-30-hari" className="scroll-mt-24">
            <HourlyForecastCard
              series={data.series}
              locationName={fullSubtitleLocation}
              timeRange={timeRange}
              onTimeRangeChange={onTimeRangeChange}
              selectedMetric={selectedMetric}
              onMetricChange={onMetricChange}
            />
          </div>
        </div>

        <MerapiBanner
          aqi={data.current.aqi}
          pm25={data.current.pm25}
          onOpenMap={onOpenMap}
        />

        <div className="mx-auto w-full max-w-[1220px] px-4 pb-8 sm:px-6 lg:px-8">
          <AirQualityRanking
            cities={directoryCities}
            onSelectCity={handleSelectDirectoryCity}
          />
          <CityDirectory
            cities={directoryCities}
            onSelectCity={handleSelectDirectoryCity}
          />
        </div>
      </main>

      <OverviewFooter
        onOpenMap={onOpenMap}
        onResetToDefault={onResetToDefault}
      />
    </div>
  )
}