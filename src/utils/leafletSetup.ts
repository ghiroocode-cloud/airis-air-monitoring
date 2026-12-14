import L from 'leaflet'
import { getMarkerColor, type StatusKey } from './statusPalette'

const cartoApiKey = (import.meta.env.VITE_CARTO_API_KEY ?? '').trim()

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const CARTO_ATTRIBUTION = `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`

export interface TileConfig {
  url: string
  attribution: string
  isCarto: boolean
}

export const TILE_CONFIG: TileConfig = cartoApiKey
  ? {
      url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${encodeURIComponent(cartoApiKey)}`,
      attribution: CARTO_ATTRIBUTION,
      isCarto: true,
    }
  : {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: OSM_ATTRIBUTION,
      isCarto: false,
    }

const MARKER_DOT = 14
const MARKER_RING = 3
const MARKER_HALO = 10
const MARKER_SIZE = MARKER_DOT + MARKER_RING * 2 + MARKER_HALO * 2

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function getAqiOrbPalette(aqi: number): {
  accent: string
  ink: string
  tint: string
  border: string
} {
  if (aqi <= 50) {
    return {
      accent: '#16A34A',
      ink: '#14532D',
      tint: 'rgba(220, 252, 231, 0.78)',
      border: 'rgba(22, 163, 74, 0.55)',
    }
  }
  if (aqi <= 100) {
    return {
      accent: '#CA8A04',
      ink: '#713F12',
      tint: 'rgba(254, 249, 195, 0.82)',
      border: 'rgba(202, 138, 4, 0.58)',
    }
  }
  if (aqi <= 150) {
    return {
      accent: '#EA580C',
      ink: '#7C2D12',
      tint: 'rgba(255, 237, 213, 0.84)',
      border: 'rgba(234, 88, 12, 0.58)',
    }
  }
  if (aqi <= 200) {
    return {
      accent: '#DC2626',
      ink: '#7F1D1D',
      tint: 'rgba(254, 226, 226, 0.84)',
      border: 'rgba(220, 38, 38, 0.58)',
    }
  }
  return {
    accent: '#9333EA',
    ink: '#581C87',
    tint: 'rgba(243, 232, 255, 0.84)',
    border: 'rgba(147, 51, 234, 0.58)',
  }
}

const iconCache = new Map<StatusKey, L.DivIcon>()
const previewPinCache = new Map<StatusKey, L.DivIcon>()
const cityAqiPinCache = new Map<number, L.DivIcon>()

export const MARKER_PULSE_SELECTOR = '[data-marker-pulse]'

/**
 * Marker lingkaran 14px warna semantik status AQI + ring putih 3px + aura denyut lembut.
 */
export function createStatusMarkerIcon(status: StatusKey): L.DivIcon {
  const cached = iconCache.get(status)
  if (cached) return cached

  const color = getMarkerColor(status)
  const halo = hexToRgba(color, 0.18)
  const html = `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:${MARKER_SIZE}px;height:${MARKER_SIZE}px;border-radius:9999px;background:${halo};">
    <span class="airis-pin-aura" style="position:absolute;inset:-4px;border-radius:9999px;background:radial-gradient(circle, ${hexToRgba(color, 0.35)} 0%, transparent 72%);pointer-events:none;"></span>
    <span data-marker-pulse style="position:absolute;inset:0;border-radius:9999px;background:${color};opacity:0;pointer-events:none;"></span>
    <span style="position:relative;display:block;width:${MARKER_DOT}px;height:${MARKER_DOT}px;border-radius:9999px;background:${color};box-shadow:0 0 0 ${MARKER_RING}px #FFFFFF, 0 2px 6px rgba(15,23,42,0.28);"></span>
  </span>`

  const icon = L.divIcon({
    className: 'airis-status-marker',
    html,
    iconSize: [MARKER_SIZE, MARKER_SIZE],
    iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE / 2],
    popupAnchor: [0, -MARKER_SIZE / 2],
  })

  iconCache.set(status, icon)
  return icon
}

/**
 * Marker lokasi aktif dengan titik tengah tepat pada koordinat.
 */
export function createPreviewPinIcon(status: StatusKey): L.DivIcon {
  const cached = previewPinCache.get(status)
  if (cached) return cached

  const color = getMarkerColor(status)
  const size = 48

  const html = `<span style="position:relative;display:block;width:${size}px;height:${size}px;">
    <svg viewBox="0 0 48 48" width="${size}" height="${size}" style="position:absolute;inset:0;overflow:visible;">
      <circle cx="24" cy="24" r="17" fill="${color}" fill-opacity="0.14" />
      <circle cx="24" cy="24" r="12" fill="${color}" fill-opacity="0.3">
        <animate attributeName="r" values="12;19" dur="2.4s" repeatCount="indefinite" />
        <animate attributeName="fill-opacity" values="0.3;0" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <circle data-marker-pulse cx="24" cy="24" r="12" fill="${color}" opacity="0" />
      <circle cx="24" cy="24" r="11" fill="#FFFFFF" />
      <circle cx="24" cy="24" r="7.5" fill="${color}" />
    </svg>
  </span>`

  const icon = L.divIcon({
    className: 'airis-status-marker',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    // Kartu deskripsi (popup/tooltip) diberi jarak ekstra supaya tidak menimpa marker
    popupAnchor: [0, -(size / 2) + 4],
    tooltipAnchor: [0, 16],
  })

  previewPinCache.set(status, icon)
  return icon
}

/**
 * Pin orb angka AQI untuk kota direktori dan titik sekitar di peta.
 */
export function createCityAqiPinIcon(aqi: number): L.DivIcon {
  const rounded = Math.round(aqi)
  const cached = cityAqiPinCache.get(rounded)
  if (cached) return cached

  const orb = getAqiOrbPalette(rounded)
  const html = `<span class="airis-glass-aqi-orb" style="display:inline-flex;align-items:center;justify-content:center;min-width:32px;height:24px;padding:0 7px;border-radius:9999px;background:linear-gradient(135deg, rgba(255,255,255,0.88), ${orb.tint});backdrop-filter:blur(10px) saturate(180%);-webkit-backdrop-filter:blur(10px) saturate(180%);color:${orb.ink};font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;line-height:1;letter-spacing:-0.02em;font-variant-numeric:tabular-nums;border:1.5px solid ${orb.border};box-shadow:0 4px 12px -2px rgba(15,23,42,0.16), inset 0 1px 1px rgba(255,255,255,0.92);cursor:pointer;">${rounded}</span>`

  const icon = L.divIcon({
    className: 'airis-city-marker',
    html,
    iconSize: [34, 24],
    iconAnchor: [17, 12],
  })

  cityAqiPinCache.set(rounded, icon)
  return icon
}