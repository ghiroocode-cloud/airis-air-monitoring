import type { GeoSearchResult } from '../types/airQuality'
import { DEFAULT_LOCATION } from '../utils/airIndicator'

interface NominatimAddress {
  road?: string
  suburb?: string
  village?: string
  town?: string
  city_district?: string
  city?: string
  county?: string
  state?: string
  country?: string
}

interface NominatimSearchItem {
  place_id: number
  lat: string
  lon: string
  name?: string
  display_name: string
  address?: NominatimAddress
}

const NOMINATIM_SEARCH_ENDPOINT = 'https://nominatim.openstreetmap.org/search'

export const DEFAULT_PRESET_LOCATIONS: GeoSearchResult[] = [
  {
    id: 1001,
    name: 'FMIPA UGM',
    admin1: 'DI Yogyakarta',
    country: 'Indonesia',
    latitude: DEFAULT_LOCATION.lat,
    longitude: DEFAULT_LOCATION.lon,
  },
  {
    id: 1002,
    name: 'Perpustakaan Pusat UGM',
    admin1: 'DI Yogyakarta',
    country: 'Indonesia',
    latitude: -7.7697,
    longitude: 110.3782,
  },
  {
    id: 1003,
    name: 'Tugu Yogyakarta',
    admin1: 'DI Yogyakarta',
    country: 'Indonesia',
    latitude: -7.7829,
    longitude: 110.367,
  },
  {
    id: 1004,
    name: 'Kawasan Malioboro',
    admin1: 'DI Yogyakarta',
    country: 'Indonesia',
    latitude: -7.7926,
    longitude: 110.3658,
  },
  {
    id: 1005,
    name: 'Bandara Internasional Yogyakarta (YIA)',
    admin1: 'Kulon Progo, DI Yogyakarta',
    country: 'Indonesia',
    latitude: -7.9006,
    longitude: 110.0561,
  },
]

function buildNominatimAdminLabel(
  item: NominatimSearchItem,
  primaryName: string,
): string | undefined {
  const addr = item.address
  if (addr) {
    const locality =
      addr.city ??
      addr.county ??
      addr.town ??
      addr.city_district ??
      addr.suburb ??
      addr.village
    const parts = [locality, addr.state].filter(
      (part): part is string => Boolean(part && part.trim() !== primaryName),
    )
    const uniqueParts = Array.from(new Set(parts))
    if (uniqueParts.length > 0) {
      return uniqueParts.join(', ')
    }
  }

  const fallbackSegments = item.display_name
    .split(',')
    .slice(1, 3)
    .map((seg) => seg.trim())
    .filter(Boolean)

  return fallbackSegments.length > 0 ? fallbackSegments.join(', ') : undefined
}

/**
 * Mencari lokasi global maupun Indonesia menggunakan Nominatim OpenStreetMap API (minimal 3 karakter).
 */
export async function searchOpenMeteoLocations(
  query: string,
  signal?: AbortSignal,
): Promise<GeoSearchResult[]> {
  const trimmed = query.trim()
  if (!trimmed) {
    return DEFAULT_PRESET_LOCATIONS
  }

  if (trimmed.length < 3) {
    const lowered = trimmed.toLowerCase()
    return DEFAULT_PRESET_LOCATIONS.filter(
      (item) =>
        item.name.toLowerCase().includes(lowered) ||
        (item.admin1?.toLowerCase().includes(lowered) ?? false),
    )
  }

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '6',
    'accept-language': 'id,en',
  })

  const response = await fetch(
    `${NOMINATIM_SEARCH_ENDPOINT}?${params.toString()}`,
    {
      headers: { Accept: 'application/json' },
      signal,
    },
  )

  if (!response.ok) {
    throw new Error(`Nominatim search error: HTTP ${response.status}`)
  }

  const rawData = (await response.json()) as NominatimSearchItem[] | null
  const items = Array.isArray(rawData) ? rawData : []

  const mapped: GeoSearchResult[] = []
  for (const item of items) {
    const latitude = Number.parseFloat(item.lat)
    const longitude = Number.parseFloat(item.lon)
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) continue

    const primaryName =
      item.name?.trim() || item.display_name.split(',')[0].trim()
    const fallbackCountry = item.display_name.split(',').pop()?.trim()

    mapped.push({
      id: item.place_id,
      name: primaryName,
      admin1: buildNominatimAdminLabel(item, primaryName),
      country: item.address?.country ?? fallbackCountry,
      latitude,
      longitude,
    })
  }

  return mapped
}
