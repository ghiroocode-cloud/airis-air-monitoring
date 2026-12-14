import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  buildUnavailableLocationData,
  fetchOpenMeteoLocationBundle,
  type OpenMeteoLocationBundle,
  sliceBundleForRange,
} from '../services/openMeteo'
import type { LocationAirData, TimeRange } from '../types/airQuality'

interface FetchState {
  completedKey: string | null
  bundle: OpenMeteoLocationBundle | null
  error: string | null
}

export interface UseLocationAirDataResult {
  locationData: LocationAirData
  isLoading: boolean
  error: string | null
  retry: () => void
}

export function useLocationAirData(
  lat: number,
  lon: number,
  locationName: string | null,
  timeRange: TimeRange,
): UseLocationAirDataResult {
  const [reloadNonce, setReloadNonce] = useState(0)
  const [fetchState, setFetchState] = useState<FetchState>({
    completedKey: null,
    bundle: null,
    error: null,
  })

  const requestKey = `${lat.toFixed(5)}:${lon.toFixed(5)}:${reloadNonce}`
  const isLoading = fetchState.completedKey !== requestKey

  useEffect(() => {
    const controller = new AbortController()

    fetchOpenMeteoLocationBundle(lat, lon, controller.signal)
      .then((bundle) => {
        if (controller.signal.aborted) return
        setFetchState({
          completedKey: requestKey,
          bundle,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setFetchState({
          completedKey: requestKey,
          bundle: null,
          error: 'Gagal memuat data Open-Meteo. Periksa koneksi internet Anda.',
        })
      })

    return () => {
      controller.abort()
    }
  }, [lat, lon, requestKey])

  const retry = useCallback(() => {
    setReloadNonce((prev) => prev + 1)
  }, [])

  const locationData = useMemo(() => {
    if (fetchState.bundle) {
      // Selama perpindahan lokasi masih loading, pertahankan koordinat/label baru di atas deret terakhir agar layout stabil
      const sliced = sliceBundleForRange(
        fetchState.bundle,
        locationName,
        timeRange,
      )
      return {
        ...sliced,
        lat,
        lon,
      }
    }
    return buildUnavailableLocationData(lat, lon, locationName)
  }, [fetchState.bundle, lat, lon, locationName, timeRange])

  const activeError = isLoading ? null : fetchState.error

  return {
    locationData,
    isLoading,
    error: activeError,
    retry,
  }
}
