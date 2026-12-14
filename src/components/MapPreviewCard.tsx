import { motion, useReducedMotion } from 'framer-motion'
import type L from 'leaflet'
import {
  Eye,
  EyeOff,
  LocateFixed,
  Maximize2,
  Minus,
  Plus,
} from 'lucide-react'
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet'
import airisMapLogo from '../assets/Airis Map Logo.svg'
import { type CityAirSummary, getAqiVisualMeta } from '../data/cityDirectory'
import {
  MARKER_PULSE_SELECTOR,
  TILE_CONFIG,
  createCityAqiPinIcon,
  createPreviewPinIcon,
} from '../utils/leafletSetup'
import { TAP_PRESS } from '../utils/motion'
import { getStatusPalette, type StatusKey } from '../utils/statusPalette'
import { useMarkerPulse } from '../utils/useMarkerPulse'
import { AnimatedNumber } from './AqiStatusCard'

interface MapPreviewCardProps {
  lat: number
  lon: number
  locationName: string
  markerTitle: string
  aqi: number | null
  status: StatusKey
  cities?: CityAirSummary[]
  onSelectCity?: (city: CityAirSummary) => void
  onOpenMap: () => void
}

const DEFAULT_PREVIEW_ZOOM = 12
const MIN_PREVIEW_ZOOM = 3
const MAX_PREVIEW_ZOOM = 18

interface ViewportState {
  isOffCenter: boolean
  zoom: number
}

function PreviewMapController({
  lat,
  lon,
  onMapReady,
  onViewportChange,
}: {
  lat: number
  lon: number
  onMapReady: (map: L.Map | null) => void
  onViewportChange: (state: ViewportState) => void
}) {
  const map = useMap()
  const prevCoordsRef = useRef<{ lat: number; lon: number }>({ lat, lon })

  useEffect(() => {
    onMapReady(map)
    return () => onMapReady(null)
  }, [map, onMapReady])

  useEffect(() => {
    const prev = prevCoordsRef.current
    if (prev.lat !== lat || prev.lon !== lon) {
      prevCoordsRef.current = { lat, lon }
      map.setView([lat, lon], DEFAULT_PREVIEW_ZOOM, { animate: true })
      onViewportChange({ isOffCenter: false, zoom: DEFAULT_PREVIEW_ZOOM })
    }
  }, [lat, lon, map, onViewportChange])

  useEffect(() => {
    const syncViewport = () => {
      const center = map.getCenter()
      const distanceMeters = center.distanceTo([lat, lon])
      const zoom = map.getZoom()
      const isOffCenter = distanceMeters > 350 || zoom !== DEFAULT_PREVIEW_ZOOM
      onViewportChange({ isOffCenter, zoom })
    }

    map.on('moveend', syncViewport)
    map.on('zoomend', syncViewport)
    return () => {
      map.off('moveend', syncViewport)
      map.off('zoomend', syncViewport)
    }
  }, [lat, lon, map, onViewportChange])

  useEffect(() => {
    const container = map.getContainer()
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [map])

  return null
}

export function MapPreviewCard({
  lat,
  lon,
  locationName,
  markerTitle,
  aqi,
  status,
  cities = [],
  onSelectCity,
  onOpenMap,
}: MapPreviewCardProps) {
  const shouldReduceMotion = useReducedMotion()
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker>(null)

  const [viewport, setViewport] = useState<ViewportState>({
    isOffCenter: false,
    zoom: DEFAULT_PREVIEW_ZOOM,
  })
  const [showBubble, setShowBubble] = useState(true)

  const markerIcon = useMemo(() => createPreviewPinIcon(status), [status])
  const palette = getStatusPalette(status)
  const hasAqi = aqi !== null && !Number.isNaN(aqi)

  // Saring kota lain agar tidak bertumpuk dengan pin lokasi aktif
  const otherCities = useMemo(() => {
    return cities.filter(
      (city) =>
        Math.abs(city.lat - lat) > 0.08 || Math.abs(city.lon - lon) > 0.08,
    )
  }, [cities, lat, lon])

  useMarkerPulse(markerRef, lat, lon, markerIcon)

  const handleMapReady = useCallback((map: L.Map | null) => {
    mapRef.current = map
  }, [])

  const handleViewportChange = useCallback((next: ViewportState) => {
    setViewport((prev) =>
      prev.isOffCenter === next.isOffCenter && prev.zoom === next.zoom
        ? prev
        : next,
    )
  }, [])

  const triggerPinPulse = useCallback(() => {
    if (shouldReduceMotion) return
    const pulseEl = markerRef.current
      ?.getElement()
      ?.querySelector<HTMLElement>(MARKER_PULSE_SELECTOR)
    if (!pulseEl || typeof pulseEl.animate !== 'function') return

    pulseEl.animate(
      [
        { transform: 'scale(0.85)', opacity: 0.65 },
        { transform: 'scale(2.4)', opacity: 0 },
      ],
      { duration: 680, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  }, [shouldReduceMotion])

  const handleRecenter = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    setShowBubble(true)
    map.flyTo([lat, lon], DEFAULT_PREVIEW_ZOOM, {
      duration: shouldReduceMotion ? 0 : 0.75,
      easeLinearity: 0.25,
    })
    triggerPinPulse()
  }, [lat, lon, shouldReduceMotion, triggerPinPulse])

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn()
  }, [])

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut()
  }, [])

  const canZoomIn = viewport.zoom < MAX_PREVIEW_ZOOM
  const canZoomOut = viewport.zoom > MIN_PREVIEW_ZOOM

  return (
    <div className="airis-preview-map relative h-[320px] w-full overflow-hidden rounded-2xl border border-white/75 bg-[#F1F5F9] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors duration-[180ms] hover:border-white sm:h-[360px] lg:absolute lg:inset-0 lg:h-full">
      <MapContainer
        center={[lat, lon]}
        zoom={DEFAULT_PREVIEW_ZOOM}
        minZoom={MIN_PREVIEW_ZOOM}
        maxZoom={MAX_PREVIEW_ZOOM}
        zoomControl={false}
        attributionControl={false}
        dragging={true}
        scrollWheelZoom={true}
        doubleClickZoom={true}
        touchZoom={true}
        boxZoom={false}
        keyboard={false}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        <TileLayer url={TILE_CONFIG.url} />
        <PreviewMapController
          lat={lat}
          lon={lon}
          onMapReady={handleMapReady}
          onViewportChange={handleViewportChange}
        />

        {otherCities.map((city) => {
          const meta = getAqiVisualMeta(city.aqi)
          return (
            <Marker
              key={city.id}
              position={[city.lat, city.lon]}
              icon={createCityAqiPinIcon(city.aqi)}
              eventHandlers={{
                click: () => onSelectCity?.(city),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -10]}
                opacity={1}
                className="airis-preview-tooltip"
              >
                <div className="airis-glass-panel pointer-events-none whitespace-nowrap rounded-xl px-2.5 py-1.5 text-left">
                  <p className="text-[11px] font-semibold text-[#0F172A]">
                    {city.name}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#475569] tabular-nums">
                    <strong className="font-semibold text-[#0F172A]">
                      {city.aqi} AQI
                    </strong>{' '}
                    · {meta.label}
                  </p>
                </div>
              </Tooltip>
            </Marker>
          )
        })}

        <Marker
          ref={markerRef}
          position={[lat, lon]}
          icon={markerIcon}
          zIndexOffset={500}
          eventHandlers={{
            click: handleRecenter,
          }}
        >
          <Tooltip
            permanent
            direction="bottom"
            offset={[0, 14]}
            opacity={1}
            className="airis-preview-tooltip"
          >
            <motion.div
              initial={false}
              animate={
                showBubble
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: -6, scale: 0.94 }
              }
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="airis-glass-panel airis-preview-tooltip-card pointer-events-none flex min-w-[152px] flex-col items-start rounded-xl px-3.5 py-2.5 text-left"
            >
              <span className="max-w-[175px] truncate text-xs font-semibold text-[#0F172A]">
                {markerTitle}
              </span>

              <div className="mt-1.5 flex w-full items-center justify-start gap-2 text-[11px] font-medium text-[#334155] tabular-nums">
                <span
                  aria-hidden="true"
                  className="airis-aura-dot shrink-0"
                  style={{ '--aura-color': palette.line } as CSSProperties}
                />
                <span>
                  {hasAqi ? (
                    <>
                      <strong className="font-semibold text-[#0F172A]">
                        <AnimatedNumber value={aqi} decimals={0} /> AQI
                      </strong>{' '}
                      {status}
                    </>
                  ) : (
                    <>AQI - {status}</>
                  )}
                </span>
              </div>
            </motion.div>
          </Tooltip>
        </Marker>
      </MapContainer>

      <motion.button
        type="button"
        whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
        whileTap={TAP_PRESS}
        onClick={onOpenMap}
        aria-label={`Buka Airis Map layar penuh untuk ${locationName}`}
        title="Buka Airis Map layar penuh"
        className="airis-glass-control group absolute top-3.5 right-3.5 z-[800] inline-flex cursor-pointer items-center gap-2.5 overflow-hidden rounded-full px-4 py-2 text-[#0F172A] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
      >
        <img
          src={airisMapLogo}
          alt="Airis Map"
          className="h-6 w-auto select-none object-contain sm:h-7"
          draggable={false}
        />
        <Maximize2
          className="h-4 w-4 shrink-0 text-[#0F172A] transition-transform duration-200 group-hover:scale-110"
          strokeWidth={1.85}
          aria-hidden="true"
        />
      </motion.button>

      <div className="absolute right-3 bottom-3 z-[800] flex flex-col gap-2">
        <div className="airis-glass-control flex flex-col overflow-hidden rounded-2xl">
          <motion.button
            type="button"
            whileTap={TAP_PRESS}
            onClick={handleRecenter}
            aria-label={`Fokus kembali ke pin ${markerTitle}`}
            title={`Fokus ke pin ${markerTitle}`}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center border-b border-white/65 text-[#0F172A] transition-colors hover:bg-white/45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
          >
            <LocateFixed
              className="h-4 w-4"
              strokeWidth={2}
              aria-hidden="true"
            />
            {viewport.isOffCenter && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-white/90"
                style={{ backgroundColor: palette.line }}
              />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={TAP_PRESS}
            onClick={() => setShowBubble((prev) => !prev)}
            aria-label={
              showBubble ? 'Sembunyikan label lokasi' : 'Tampilkan label lokasi'
            }
            aria-pressed={showBubble}
            title={
              showBubble ? 'Sembunyikan label lokasi' : 'Tampilkan label lokasi'
            }
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#0F172A] transition-colors hover:bg-white/45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
          >
            {showBubble ? (
              <Eye className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <EyeOff
                className="h-4 w-4 text-[#64748B]"
                strokeWidth={1.9}
                aria-hidden="true"
              />
            )}
          </motion.button>
        </div>

        <div className="airis-glass-control flex flex-col overflow-hidden rounded-2xl">
          <motion.button
            type="button"
            whileTap={canZoomIn ? TAP_PRESS : undefined}
            onClick={handleZoomIn}
            disabled={!canZoomIn}
            aria-label="Perbesar peta"
            title="Perbesar peta"
            className="flex h-9 w-9 cursor-pointer items-center justify-center border-b border-white/65 text-[#0F172A] transition-colors hover:bg-white/45 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={canZoomOut ? TAP_PRESS : undefined}
            onClick={handleZoomOut}
            disabled={!canZoomOut}
            aria-label="Perkecil peta"
            title="Perkecil peta"
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#0F172A] transition-colors hover:bg-white/45 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
          >
            <Minus className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
          </motion.button>
        </div>
      </div>

      <span className="airis-glass-control absolute bottom-2.5 left-3 z-[800] rounded-lg px-2.5 py-1 text-[10px] text-[#334155]">
        ©{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="hover:text-[#0F172A]"
        >
          OpenStreetMap
        </a>
        {TILE_CONFIG.isCarto && (
          <>
            {' '}
            ©{' '}
            <a
              href="https://carto.com/attributions"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0F172A]"
            >
              CARTO
            </a>
          </>
        )}
      </span>
    </div>
  )
}