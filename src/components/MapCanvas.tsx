import { motion, useReducedMotion } from 'framer-motion'
import type L from 'leaflet'
import { Eye, EyeOff, LocateFixed, Minus, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { type CityAirSummary, getAqiVisualMeta } from '../data/cityDirectory'
import { isCoordinateLocationName } from '../utils/airIndicator'
import {
  MARKER_PULSE_SELECTOR,
  TILE_CONFIG,
  createCityAqiPinIcon,
  createPreviewPinIcon,
} from '../utils/leafletSetup'
import { TAP_PRESS } from '../utils/motion'
import { type StatusKey, getStatusPalette } from '../utils/statusPalette'
import { useMarkerPulse } from '../utils/useMarkerPulse'
import { AnimatedNumber } from './AqiStatusCard'

interface MapCanvasProps {
  lat: number
  lon: number
  locationName: string
  aqi?: number | null
  status: StatusKey
  flyToVersion: number
  /** Naik setiap animasi DetailSidebar selesai -> picu map.invalidateSize(). */
  resizeSignal: number
  /** Lebar sidebar desktop yang sedang terbuka agar dock kontrol bergeser mulus. */
  rightInset?: number
  cities?: CityAirSummary[]
  onSelectCity?: (city: CityAirSummary) => void
  onSelectCoordinates: (lat: number, lon: number) => void
}

interface NearbyAqiPoint {
  id: number
  sectorLabel: string
  lat: number
  lon: number
  aqi: number
  pm25: number | null
}

interface ViewportState {
  isOffCenter: boolean
  zoom: number
}

const DEFAULT_FULL_ZOOM = 12
const MIN_FULL_ZOOM = 3
const MAX_FULL_ZOOM = 18

const NEARBY_OFFSETS = [
  { key: 'nw', label: 'Barat Laut', dLon: -0.14, dLat: 0.072 },
  { key: 'n', label: 'Utara', dLon: 0.015, dLat: 0.088 },
  { key: 'e', label: 'Timur', dLon: 0.138, dLat: 0.01 },
  { key: 'sw', label: 'Barat Daya', dLon: -0.12, dLat: -0.068 },
  { key: 'se', label: 'Tenggara', dLon: 0.064, dLat: -0.074 },
] as const

interface MapControllerProps {
  lat: number
  lon: number
  flyToVersion: number
  resizeSignal: number
  onMapReady: (map: L.Map | null) => void
  onViewportChange: (state: ViewportState) => void
  onSelectCoordinates: (lat: number, lon: number) => void
}

function MapController({
  lat,
  lon,
  flyToVersion,
  resizeSignal,
  onMapReady,
  onViewportChange,
  onSelectCoordinates,
}: MapControllerProps) {
  const map = useMap()
  const lastFlyVersion = useRef(flyToVersion)

  useEffect(() => {
    onMapReady(map)
    return () => onMapReady(null)
  }, [map, onMapReady])

  useMapEvents({
    click(event) {
      onSelectCoordinates(event.latlng.lat, event.latlng.lng)
    },
  })

  useEffect(() => {
    if (flyToVersion !== lastFlyVersion.current) {
      lastFlyVersion.current = flyToVersion
      map.flyTo([lat, lon], Math.max(map.getZoom(), DEFAULT_FULL_ZOOM), {
        duration: 0.9,
      })
    }
  }, [flyToVersion, lat, lon, map])

  useEffect(() => {
    const syncViewport = () => {
      const center = map.getCenter()
      const distanceMeters = center.distanceTo([lat, lon])
      const zoom = map.getZoom()
      const isOffCenter = distanceMeters > 450 || zoom !== DEFAULT_FULL_ZOOM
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
    let rafId = 0

    const syncMapSize = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(() => {
        map.invalidateSize({ pan: false, animate: false })
      })
    }

    const observer = new ResizeObserver(syncMapSize)
    observer.observe(container)
    syncMapSize()

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(rafId)
    }
  }, [map, resizeSignal])

  return null
}

export function MapCanvas({
  lat,
  lon,
  locationName,
  aqi,
  status,
  flyToVersion,
  resizeSignal,
  rightInset = 0,
  cities = [],
  onSelectCity,
  onSelectCoordinates,
}: MapCanvasProps) {
  const shouldReduceMotion = useReducedMotion()
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker>(null)

  const [viewport, setViewport] = useState<ViewportState>({
    isOffCenter: false,
    zoom: DEFAULT_FULL_ZOOM,
  })
  const [showBubble, setShowBubble] = useState(true)
  const [nearbyPoints, setNearbyPoints] = useState<NearbyAqiPoint[]>([])

  const markerIcon = useMemo(() => createPreviewPinIcon(status), [status])
  const palette = useMemo(() => getStatusPalette(status), [status])
  const shortLocationName = isCoordinateLocationName(locationName)
    ? 'Area Terpilih'
    : locationName.split(',')[0].trim() || 'Area Terpilih'
  const hasAqi = aqi !== null && aqi !== undefined && !Number.isNaN(aqi)

  useMarkerPulse(markerRef, lat, lon, markerIcon)

  // Ambil data AQI asli Open-Meteo untuk 5 titik sekitar lokasi aktif
  useEffect(() => {
    const controller = new AbortController()
    const cosLat = Math.max(0.35, Math.cos((lat * Math.PI) / 180))

    const targets = NEARBY_OFFSETS.map((item, idx) => ({
      id: 910000 + idx,
      sectorLabel: item.label,
      lat: Number((lat + item.dLat * cosLat).toFixed(4)),
      lon: Number((lon + item.dLon).toFixed(4)),
    }))

    const timer = window.setTimeout(async () => {
      try {
        const latsParam = targets.map((t) => t.lat).join(',')
        const lonsParam = targets.map((t) => t.lon).join(',')
        const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latsParam}&longitude=${lonsParam}&current=us_aqi,pm2_5`
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) return

        const rawJson = await res.json()
        const rows: Array<{
          current?: { us_aqi?: number | null; pm2_5?: number | null }
        }> = Array.isArray(rawJson) ? rawJson : [rawJson]

        const resolved: NearbyAqiPoint[] = []
        rows.forEach((row, idx) => {
          const target = targets[idx]
          const val = row?.current?.us_aqi
          if (!target || typeof val !== 'number' || Number.isNaN(val)) return
          resolved.push({
            id: target.id,
            sectorLabel: target.sectorLabel,
            lat: target.lat,
            lon: target.lon,
            aqi: Math.round(val),
            pm25:
              typeof row?.current?.pm2_5 === 'number'
                ? Number(row.current.pm2_5.toFixed(1))
                : null,
          })
        })

        if (!controller.signal.aborted) {
          setNearbyPoints(resolved)
        }
      } catch {
        // Abaikan jika permintaan gagal atau dibatalkan
      }
    }, 220)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [lat, lon])

  const otherCities = useMemo(() => {
    return cities.filter(
      (city) =>
        Math.abs(city.lat - lat) > 0.08 || Math.abs(city.lon - lon) > 0.08,
    )
  }, [cities, lat, lon])

  const visibleNearbyPoints = useMemo(() => {
    return nearbyPoints.filter(
      (pt) =>
        !otherCities.some(
          (c) =>
            Math.abs(c.lat - pt.lat) < 0.075 &&
            Math.abs(c.lon - pt.lon) < 0.075,
        ),
    )
  }, [nearbyPoints, otherCities])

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
    map.flyTo([lat, lon], DEFAULT_FULL_ZOOM, {
      duration: shouldReduceMotion ? 0 : 0.75,
      easeLinearity: 0.25,
    })
    triggerPinPulse()
  }, [lat, lon, shouldReduceMotion, triggerPinPulse])

  const canZoomIn = viewport.zoom < MAX_FULL_ZOOM
  const canZoomOut = viewport.zoom > MIN_FULL_ZOOM

  const insetTransition = shouldReduceMotion
    ? undefined
    : 'right 260ms cubic-bezier(0.16, 1, 0.3, 1)'

  return (
    <div className="airis-full-map relative h-full w-full">
      <MapContainer
        center={[lat, lon]}
        zoom={DEFAULT_FULL_ZOOM}
        minZoom={MIN_FULL_ZOOM}
        maxZoom={MAX_FULL_ZOOM}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        <TileLayer
          url={TILE_CONFIG.url}
          keepBuffer={8}
          updateWhenIdle={false}
        />
        <MapController
          lat={lat}
          lon={lon}
          flyToVersion={flyToVersion}
          resizeSignal={resizeSignal}
          onMapReady={handleMapReady}
          onViewportChange={handleViewportChange}
          onSelectCoordinates={onSelectCoordinates}
        />

        {visibleNearbyPoints.map((pt) => {
          const meta = getAqiVisualMeta(pt.aqi)
          return (
            <Marker
              key={`full-nearby-${pt.id}-${pt.lat}-${pt.lon}`}
              position={[pt.lat, pt.lon]}
              icon={createCityAqiPinIcon(pt.aqi)}
              eventHandlers={{
                click: () => onSelectCoordinates(pt.lat, pt.lon),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -12]}
                opacity={1}
                className="airis-preview-tooltip"
              >
                <div className="airis-glass-panel pointer-events-none whitespace-nowrap rounded-xl px-3 py-2 text-left">
                  <p className="text-[11px] font-semibold text-[#0F172A]">
                    Sekitar {pt.sectorLabel}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#475569] tabular-nums">
                    <strong className="font-semibold text-[#0F172A]">
                      {pt.aqi} AQI
                    </strong>{' '}
                    · {meta.label}
                    {pt.pm25 !== null ? ` · PM2.5 ${pt.pm25}` : ''}
                  </p>
                </div>
              </Tooltip>
            </Marker>
          )
        })}

        {otherCities.map((city) => {
          const meta = getAqiVisualMeta(city.aqi)
          return (
            <Marker
              key={`full-city-${city.id}`}
              position={[city.lat, city.lon]}
              icon={createCityAqiPinIcon(city.aqi)}
              eventHandlers={{
                click: () => onSelectCity?.(city),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -12]}
                opacity={1}
                className="airis-preview-tooltip"
              >
                <div className="airis-glass-panel pointer-events-none whitespace-nowrap rounded-xl px-3 py-2 text-left">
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
            offset={[0, 6]}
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
              className="airis-glass-panel pointer-events-none flex min-w-[144px] flex-col items-start rounded-2xl px-3.5 py-2.5 text-left"
            >
              <span className="max-w-[190px] truncate text-xs font-semibold tracking-[-0.01em] text-[#0F172A]">
                {shortLocationName}
              </span>

              <div className="mt-1 flex items-baseline gap-1.5 leading-none tabular-nums">
                <span className="text-[13px] font-bold tracking-[-0.02em] text-[#0F172A]">
                  {hasAqi ? <AnimatedNumber value={aqi} decimals={0} /> : '-'}
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                  AQI
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: palette.fg }}
                >
                  {status}
                </span>
              </div>
            </motion.div>
          </Tooltip>
        </Marker>
      </MapContainer>

      <div
        style={{
          right: `${16 + rightInset}px`,
          transition: insetTransition,
        }}
        className="absolute bottom-24 z-[800] flex flex-col gap-2 lg:bottom-5"
      >
        <div className="airis-glass-control flex flex-col overflow-hidden rounded-2xl">
          <motion.button
            type="button"
            whileTap={TAP_PRESS}
            onClick={handleRecenter}
            aria-label={`Fokus kembali ke pin ${shortLocationName}`}
            title={`Fokus ke pin ${shortLocationName}`}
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
            onClick={() => mapRef.current?.zoomIn()}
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
            onClick={() => mapRef.current?.zoomOut()}
            disabled={!canZoomOut}
            aria-label="Perkecil peta"
            title="Perkecil peta"
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#0F172A] transition-colors hover:bg-white/45 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
          >
            <Minus className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
          </motion.button>
        </div>
      </div>

      <span
        style={{
          right: `${64 + rightInset}px`,
          transition: insetTransition,
        }}
        className="airis-glass-control absolute bottom-24 z-[800] whitespace-nowrap rounded-lg px-2.5 py-1 text-[10px] text-[#334155] lg:bottom-5"
      >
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