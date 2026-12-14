import { useEffect, useRef, useState } from 'react'
import type { CityAirSummary } from '../data/cityDirectory'
import type { GeoSearchResult, LocationAirData } from '../types/airQuality'
import { AirisLogo } from './AirisLogo'
import { LocationLiveBadge } from './LocationLiveBadge'
import { NotificationCenter } from './NotificationCenter'
import { ProfileMenu } from './ProfileMenu'
import { SearchBar } from './SearchBar'

interface OverviewHeaderProps {
  data: LocationAirData
  isLoading: boolean
  error: string | null
  isAtDefault: boolean
  /** Tidak dipakai lagi, header membaca scroll sendiri. */
  showFixedNavbar?: boolean
  cities?: CityAirSummary[]
  onSelectCity?: (city: CityAirSummary) => void
  onSelectSearchResult: (result: GeoSearchResult) => void
  onResetToDefault: () => void
}

function HeaderRightActions({
  data,
  isAtDefault,
  cities,
  onSelectCity,
  onSelectSearchResult,
  onResetToDefault,
}: {
  data: LocationAirData
  isAtDefault: boolean
  cities?: CityAirSummary[]
  onSelectCity?: (city: CityAirSummary) => void
  onSelectSearchResult: (result: GeoSearchResult) => void
  onResetToDefault: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
      <NotificationCenter
        data={data}
        isAtDefault={isAtDefault}
        cities={cities}
        onSelectCity={onSelectCity}
      />

      <ProfileMenu
        data={data}
        isAtDefault={isAtDefault}
        onSelectLocation={onSelectSearchResult}
        onResetToDefault={onResetToDefault}
      />
    </div>
  )
}

// Animasi mengikuti posisi scroll. Nilainya ditulis ke CSS variable
// supaya React tidak re-render di setiap frame.
function useHeaderScroll() {
  const ref = useRef<HTMLElement>(null)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const y = Math.max(window.scrollY, 0)
      ref.current?.style.setProperty('--bg', String(Math.min(y / 24, 1)))
      ref.current?.style.setProperty('--move', String(Math.min(y / 64, 1)))
      setIsScrolled(y > 32)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return { ref, isScrolled }
}

export function OverviewHeader({
  data,
  isLoading,
  error,
  isAtDefault,
  cities,
  onSelectCity,
  onSelectSearchResult,
  onResetToDefault,
}: OverviewHeaderProps) {
  const isUnavailable = data.current.indicator === 'Tidak Tersedia'
  const resetHandler = !isAtDefault ? onResetToDefault : undefined
  const { ref, isScrolled } = useHeaderScroll()

  return (
    <>
      <div className="h-[126px] md:h-[78px]" aria-hidden="true" />

      <header
        ref={ref}
        className="pointer-events-none fixed inset-x-0 top-0 z-[1100] px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8"
      >
        <div className="pointer-events-auto relative isolate w-full translate-y-[calc(var(--move,0)*-1rem)] px-4 py-2.5 transition-transform duration-150 ease-out sm:translate-y-[calc(var(--move,0)*-1.25rem)] md:px-5 md:py-2">
          {/* Bentuk melayang: memudar saat di-scroll */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 rounded-[20px] border border-white/70 bg-white/50 opacity-[calc(1-var(--bg,0))] shadow-[0_8px_28px_-6px_rgba(15,23,42,0.1)] backdrop-blur-md transition-opacity duration-150 ease-out md:rounded-[32px]"
          />
          {/* Bar penuh: menutup sampai tepi layar, ujung bawahnya melengkung */}
          <div
            aria-hidden="true"
            className="absolute -inset-x-4 -top-4 bottom-0 -z-10 bg-white opacity-[var(--bg,0)] transition-opacity duration-150 ease-out sm:-inset-x-6 sm:-top-5 lg:-inset-x-8"
          >
            <div className="absolute top-full left-0 h-6 w-6 bg-[radial-gradient(circle_at_100%_100%,transparent_23px,#E5E7EB_23.5px,white_24px)]" />
            <div className="absolute inset-x-6 top-full h-px bg-[#E5E7EB]" />
            <div className="absolute top-full right-0 h-6 w-6 bg-[radial-gradient(circle_at_0%_100%,transparent_23px,#E5E7EB_23.5px,white_24px)]" />
          </div>

          <div className="mx-auto flex w-full max-w-[1220px] flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
            <div className="flex items-center justify-between gap-3 md:contents">
              <AirisLogo size="md" onClick={resetHandler} />

              <div className="flex items-center gap-2 md:order-3 sm:gap-2.5">
                <LocationLiveBadge
                  locationName={data.locationName}
                  isAtDefault={isAtDefault}
                  timeLabel={data.current.timeLabel}
                  isUnavailable={isUnavailable}
                  isLoading={isLoading}
                  error={error}
                />
                <HeaderRightActions
                  data={data}
                  isAtDefault={isAtDefault}
                  cities={cities}
                  onSelectCity={onSelectCity}
                  onSelectSearchResult={onSelectSearchResult}
                  onResetToDefault={onResetToDefault}
                />
              </div>
            </div>

            <div className="flex w-full justify-center md:order-2 md:flex-1 md:px-2">
              <SearchBar
                variant="navbar"
                isScrolled={isScrolled}
                onSelectLocation={onSelectSearchResult}
                onResetToDefault={onResetToDefault}
                isAtDefault={isAtDefault}
              />
            </div>
          </div>
        </div>
      </header>
    </>
  )
}