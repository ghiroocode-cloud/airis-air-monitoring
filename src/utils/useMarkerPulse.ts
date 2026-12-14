import { animate, useReducedMotion } from 'framer-motion'
import type L from 'leaflet'
import { useEffect, useRef, type RefObject } from 'react'
import { MARKER_PULSE_SELECTOR } from './leafletSetup'
import { duration, ease } from './motion'

/**
 * Pulse halo marker satu kali saat titik lokasi (lat/lon) berubah.
 * - Tidak berjalan pada mount pertama.
 * - Dilewati jika prefers-reduced-motion aktif.
 * - Animasi dihentikan saat cleanup (mis. Leaflet mengganti DOM ikon setelah status baru datang).
 */
export function useMarkerPulse(
  markerRef: RefObject<L.Marker | null>,
  lat: number,
  lon: number,
  icon: L.DivIcon,
): void {
  const shouldReduce = useReducedMotion()
  const lastKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const key = `${lat.toFixed(5)},${lon.toFixed(5)}`
    const previousKey = lastKeyRef.current
    lastKeyRef.current = key

    if (previousKey === null || previousKey === key || shouldReduce) return

    const pulseEl = markerRef.current
      ?.getElement()
      ?.querySelector<HTMLElement>(MARKER_PULSE_SELECTOR)
    if (!pulseEl) return

    const controls = animate(
      pulseEl,
      { scale: [1, 1.8], opacity: [0.5, 0] },
      { duration: duration.markerPulse, ease: ease.out },
    )

    return () => {
      controls.stop()
      pulseEl.style.opacity = '0'
    }
  }, [lat, lon, icon, shouldReduce, markerRef])
}
