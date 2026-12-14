export interface OpenMeteoWeatherCurrent {
  time?: string
  temperature_2m?: number | null
  relative_humidity_2m?: number | null
  weather_code?: number | null
}

export interface OpenMeteoWeatherHourly {
  time?: string[]
  temperature_2m?: Array<number | null>
  relative_humidity_2m?: Array<number | null>
  weather_code?: Array<number | null>
}

export interface OpenMeteoWeatherResponse {
  latitude: number
  longitude: number
  timezone?: string
  current?: OpenMeteoWeatherCurrent
  hourly?: OpenMeteoWeatherHourly
}

export type WmoWeatherCategory =
  | 'clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm'
  | 'unknown'

const WEATHER_FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast'

export async function fetchOpenMeteoWeather(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<OpenMeteoWeatherResponse> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(5),
    longitude: lon.toFixed(5),
    current: 'temperature_2m,relative_humidity_2m,weather_code',
    hourly: 'temperature_2m,relative_humidity_2m,weather_code',
    timezone: 'Asia/Jakarta',
    past_days: '30',
    forecast_days: '2',
  })

  const response = await fetch(
    `${WEATHER_FORECAST_ENDPOINT}?${params.toString()}`,
    { signal },
  )

  if (!response.ok) {
    throw new Error(`Open-Meteo Weather error: HTTP ${response.status}`)
  }

  return (await response.json()) as OpenMeteoWeatherResponse
}

export function mapWmoWeatherCategory(
  code: number | null | undefined,
): WmoWeatherCategory {
  if (code === null || code === undefined || Number.isNaN(code)) return 'unknown'
  if (code === 0) return 'clear'
  if (code === 1 || code === 2) return 'partly-cloudy'
  if (code === 3) return 'overcast'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm'
  return 'unknown'
}
