export interface OpenMeteoAirCurrent {
  time?: string
  pm2_5?: number | null
  pm10?: number | null
  carbon_monoxide?: number | null
  nitrogen_dioxide?: number | null
  us_aqi?: number | null
}

export interface OpenMeteoAirHourly {
  time?: string[]
  pm2_5?: Array<number | null>
  pm10?: Array<number | null>
  carbon_monoxide?: Array<number | null>
  nitrogen_dioxide?: Array<number | null>
  us_aqi?: Array<number | null>
}

export interface OpenMeteoAirResponse {
  latitude: number
  longitude: number
  timezone?: string
  current?: OpenMeteoAirCurrent
  hourly?: OpenMeteoAirHourly
}

const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality'

export async function fetchOpenMeteoAir(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<OpenMeteoAirResponse> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(5),
    longitude: lon.toFixed(5),
    current: 'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,us_aqi',
    hourly: 'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,us_aqi',
    timezone: 'Asia/Jakarta',
    past_days: '30',
    forecast_days: '2',
  })

  const response = await fetch(`${AIR_QUALITY_ENDPOINT}?${params.toString()}`, {
    signal,
  })

  if (!response.ok) {
    throw new Error(`Open-Meteo Air Quality error: HTTP ${response.status}`)
  }

  return (await response.json()) as OpenMeteoAirResponse
}
