import { useEffect, useState } from 'react'

export type DirectoryRegion = 'indonesia' | 'asia' | 'eropa' | 'amerika'

export interface CitySeed {
  id: number
  name: string
  directoryName: string
  sublabel: string
  country: string
  countryCode: string // ISO 3166-1 alpha-2 lowercase untuk bendera
  region: DirectoryRegion
  lat: number
  lon: number
  fallbackAqi: number
  fallbackPm25: number
  isDefault?: boolean
  showInDirectory?: boolean
}

export interface CityAirSummary extends CitySeed {
  aqi: number
  pm25: number
}

export const CITY_CATALOG: CitySeed[] = [
  // Indonesia (10 kota tampil di Direktori + 5 kota tambahan untuk variasi Peringkat Indonesia)
  {
    id: 1001,
    name: 'FMIPA UGM',
    directoryName: 'FMIPA UGM, Sleman',
    sublabel: 'Sleman, DI Yogyakarta',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -7.7666,
    lon: 110.3765,
    fallbackAqi: 67,
    fallbackPm25: 18.4,
    isDefault: true,
    showInDirectory: true,
  },
  {
    id: 1002,
    name: 'Jakarta',
    directoryName: 'Jakarta',
    sublabel: 'DKI Jakarta',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.2088,
    lon: 106.8456,
    fallbackAqi: 152,
    fallbackPm25: 58.2,
    showInDirectory: true,
  },
  {
    id: 1003,
    name: 'Tangerang Selatan',
    directoryName: 'Tangerang Selatan',
    sublabel: 'Banten',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.2886,
    lon: 106.7179,
    fallbackAqi: 158,
    fallbackPm25: 68.5,
    showInDirectory: true,
  },
  {
    id: 1004,
    name: 'Bandung',
    directoryName: 'Bandung',
    sublabel: 'Jawa Barat',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.9175,
    lon: 107.6191,
    fallbackAqi: 116,
    fallbackPm25: 41.6,
    showInDirectory: true,
  },
  {
    id: 1005,
    name: 'Surabaya',
    directoryName: 'Surabaya',
    sublabel: 'Jawa Timur',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -7.2575,
    lon: 112.7521,
    fallbackAqi: 124,
    fallbackPm25: 44.8,
    showInDirectory: true,
  },
  {
    id: 1006,
    name: 'Semarang',
    directoryName: 'Semarang',
    sublabel: 'Jawa Tengah',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.9667,
    lon: 110.4167,
    fallbackAqi: 88,
    fallbackPm25: 29.5,
    showInDirectory: true,
  },
  {
    id: 1007,
    name: 'Denpasar',
    directoryName: 'Denpasar',
    sublabel: 'Bali',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -8.6705,
    lon: 115.2126,
    fallbackAqi: 72,
    fallbackPm25: 22.1,
    showInDirectory: true,
  },
  {
    id: 1008,
    name: 'Medan',
    directoryName: 'Medan',
    sublabel: 'Sumatera Utara',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: 3.5952,
    lon: 98.6722,
    fallbackAqi: 94,
    fallbackPm25: 32.4,
    showInDirectory: true,
  },
  {
    id: 1009,
    name: 'Makassar',
    directoryName: 'Makassar',
    sublabel: 'Sulawesi Selatan',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -5.1477,
    lon: 119.4327,
    fallbackAqi: 54,
    fallbackPm25: 13.8,
    showInDirectory: true,
  },
  {
    id: 1010,
    name: 'Balikpapan',
    directoryName: 'Balikpapan',
    sublabel: 'Kalimantan Timur',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -1.2379,
    lon: 116.8529,
    fallbackAqi: 48,
    fallbackPm25: 11.4,
    showInDirectory: true,
  },
  // Tambahan Indonesia untuk Peringkat
  {
    id: 1011,
    name: 'Bekasi',
    directoryName: 'Bekasi',
    sublabel: 'Jawa Barat',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.2383,
    lon: 106.9756,
    fallbackAqi: 146,
    fallbackPm25: 53.9,
    showInDirectory: false,
  },
  {
    id: 1012,
    name: 'Karawang',
    directoryName: 'Karawang',
    sublabel: 'Jawa Barat',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -6.3227,
    lon: 107.3376,
    fallbackAqi: 138,
    fallbackPm25: 50.1,
    showInDirectory: false,
  },
  {
    id: 1013,
    name: 'Manokwari',
    directoryName: 'Manokwari',
    sublabel: 'Papua Barat',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -0.8615,
    lon: 134.062,
    fallbackAqi: 14,
    fallbackPm25: 3.4,
    showInDirectory: false,
  },
  {
    id: 1014,
    name: 'Banda Aceh',
    directoryName: 'Banda Aceh',
    sublabel: 'Aceh',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: 5.5483,
    lon: 95.3238,
    fallbackAqi: 22,
    fallbackPm25: 5.3,
    showInDirectory: false,
  },
  {
    id: 1015,
    name: 'Kupang',
    directoryName: 'Kupang',
    sublabel: 'Nusa Tenggara Timur',
    country: 'Indonesia',
    countryCode: 'id',
    region: 'indonesia',
    lat: -10.1772,
    lon: 123.607,
    fallbackAqi: 34,
    fallbackPm25: 8.2,
    showInDirectory: false,
  },

  // Asia (10 kota Direktori + 2 tambahan Peringkat Dunia)
  {
    id: 2001,
    name: 'Singapura',
    directoryName: 'Singapura',
    sublabel: 'Singapura',
    country: 'Singapura',
    countryCode: 'sg',
    region: 'asia',
    lat: 1.3521,
    lon: 103.8198,
    fallbackAqi: 44,
    fallbackPm25: 10.6,
    showInDirectory: true,
  },
  {
    id: 2002,
    name: 'Kuala Lumpur',
    directoryName: 'Kuala Lumpur',
    sublabel: 'Malaysia',
    country: 'Malaysia',
    countryCode: 'my',
    region: 'asia',
    lat: 3.139,
    lon: 101.6869,
    fallbackAqi: 62,
    fallbackPm25: 17.4,
    showInDirectory: true,
  },
  {
    id: 2003,
    name: 'Bangkok',
    directoryName: 'Bangkok',
    sublabel: 'Thailand',
    country: 'Thailand',
    countryCode: 'th',
    region: 'asia',
    lat: 13.7563,
    lon: 100.5018,
    fallbackAqi: 98,
    fallbackPm25: 34.5,
    showInDirectory: true,
  },
  {
    id: 2004,
    name: 'Hanoi',
    directoryName: 'Hanoi',
    sublabel: 'Vietnam',
    country: 'Vietnam',
    countryCode: 'vn',
    region: 'asia',
    lat: 21.0285,
    lon: 105.8542,
    fallbackAqi: 136,
    fallbackPm25: 49.8,
    showInDirectory: true,
  },
  {
    id: 2005,
    name: 'Tokyo',
    directoryName: 'Tokyo',
    sublabel: 'Jepang',
    country: 'Jepang',
    countryCode: 'jp',
    region: 'asia',
    lat: 35.6762,
    lon: 139.6503,
    fallbackAqi: 29,
    fallbackPm25: 7.0,
    showInDirectory: true,
  },
  {
    id: 2006,
    name: 'Seoul',
    directoryName: 'Seoul',
    sublabel: 'Korea Selatan',
    country: 'Korea Selatan',
    countryCode: 'kr',
    region: 'asia',
    lat: 37.5665,
    lon: 126.978,
    fallbackAqi: 56,
    fallbackPm25: 14.5,
    showInDirectory: true,
  },
  {
    id: 2007,
    name: 'Beijing',
    directoryName: 'Beijing',
    sublabel: 'Tiongkok',
    country: 'Tiongkok',
    countryCode: 'cn',
    region: 'asia',
    lat: 39.9042,
    lon: 116.4074,
    fallbackAqi: 118,
    fallbackPm25: 42.3,
    showInDirectory: true,
  },
  {
    id: 2008,
    name: 'Shanghai',
    directoryName: 'Shanghai',
    sublabel: 'Tiongkok',
    country: 'Tiongkok',
    countryCode: 'cn',
    region: 'asia',
    lat: 31.2304,
    lon: 121.4737,
    fallbackAqi: 84,
    fallbackPm25: 27.9,
    showInDirectory: true,
  },
  {
    id: 2009,
    name: 'Delhi',
    directoryName: 'Delhi',
    sublabel: 'India',
    country: 'India',
    countryCode: 'in',
    region: 'asia',
    lat: 28.6139,
    lon: 77.209,
    fallbackAqi: 214,
    fallbackPm25: 139.2,
    showInDirectory: true,
  },
  {
    id: 2010,
    name: 'Dubai',
    directoryName: 'Dubai',
    sublabel: 'Uni Emirat Arab',
    country: 'Uni Emirat Arab',
    countryCode: 'ae',
    region: 'asia',
    lat: 25.2048,
    lon: 55.2708,
    fallbackAqi: 76,
    fallbackPm25: 24.0,
    showInDirectory: true,
  },
  {
    id: 2011,
    name: 'Lahore',
    directoryName: 'Lahore',
    sublabel: 'Pakistan',
    country: 'Pakistan',
    countryCode: 'pk',
    region: 'asia',
    lat: 31.5204,
    lon: 74.3587,
    fallbackAqi: 188,
    fallbackPm25: 108.4,
    showInDirectory: false,
  },
  {
    id: 2012,
    name: 'Dhaka',
    directoryName: 'Dhaka',
    sublabel: 'Bangladesh',
    country: 'Bangladesh',
    countryCode: 'bd',
    region: 'asia',
    lat: 23.8103,
    lon: 90.4125,
    fallbackAqi: 169,
    fallbackPm25: 89.2,
    showInDirectory: false,
  },

  // Eropa (9 kota)
  {
    id: 3001,
    name: 'London',
    directoryName: 'London',
    sublabel: 'Inggris',
    country: 'Inggris',
    countryCode: 'gb',
    region: 'eropa',
    lat: 51.5072,
    lon: -0.1276,
    fallbackAqi: 32,
    fallbackPm25: 7.7,
    showInDirectory: true,
  },
  {
    id: 3002,
    name: 'Paris',
    directoryName: 'Paris',
    sublabel: 'Prancis',
    country: 'Prancis',
    countryCode: 'fr',
    region: 'eropa',
    lat: 48.8566,
    lon: 2.3522,
    fallbackAqi: 41,
    fallbackPm25: 9.8,
    showInDirectory: true,
  },
  {
    id: 3003,
    name: 'Berlin',
    directoryName: 'Berlin',
    sublabel: 'Jerman',
    country: 'Jerman',
    countryCode: 'de',
    region: 'eropa',
    lat: 52.52,
    lon: 13.405,
    fallbackAqi: 28,
    fallbackPm25: 6.7,
    showInDirectory: true,
  },
  {
    id: 3004,
    name: 'Amsterdam',
    directoryName: 'Amsterdam',
    sublabel: 'Belanda',
    country: 'Belanda',
    countryCode: 'nl',
    region: 'eropa',
    lat: 52.3676,
    lon: 4.9041,
    fallbackAqi: 34,
    fallbackPm25: 8.2,
    showInDirectory: true,
  },
  {
    id: 3005,
    name: 'Zurich',
    directoryName: 'Zurich',
    sublabel: 'Swiss',
    country: 'Swiss',
    countryCode: 'ch',
    region: 'eropa',
    lat: 47.3769,
    lon: 8.5417,
    fallbackAqi: 16,
    fallbackPm25: 3.8,
    showInDirectory: true,
  },
  {
    id: 3006,
    name: 'Madrid',
    directoryName: 'Madrid',
    sublabel: 'Spanyol',
    country: 'Spanyol',
    countryCode: 'es',
    region: 'eropa',
    lat: 40.4168,
    lon: -3.7038,
    fallbackAqi: 39,
    fallbackPm25: 9.4,
    showInDirectory: true,
  },
  {
    id: 3007,
    name: 'Roma',
    directoryName: 'Roma',
    sublabel: 'Italia',
    country: 'Italia',
    countryCode: 'it',
    region: 'eropa',
    lat: 41.9028,
    lon: 12.4964,
    fallbackAqi: 47,
    fallbackPm25: 11.3,
    showInDirectory: true,
  },
  {
    id: 3008,
    name: 'Stockholm',
    directoryName: 'Stockholm',
    sublabel: 'Swedia',
    country: 'Swedia',
    countryCode: 'se',
    region: 'eropa',
    lat: 59.3293,
    lon: 18.0686,
    fallbackAqi: 18,
    fallbackPm25: 4.3,
    showInDirectory: true,
  },
  {
    id: 3009,
    name: 'Reykjavik',
    directoryName: 'Reykjavik',
    sublabel: 'Islandia',
    country: 'Islandia',
    countryCode: 'is',
    region: 'eropa',
    lat: 64.1466,
    lon: -21.9426,
    fallbackAqi: 12,
    fallbackPm25: 2.9,
    showInDirectory: true,
  },

  // Amerika & Oseania (9 kota)
  {
    id: 4001,
    name: 'New York',
    directoryName: 'New York',
    sublabel: 'Amerika Serikat',
    country: 'Amerika Serikat',
    countryCode: 'us',
    region: 'amerika',
    lat: 40.7128,
    lon: -74.006,
    fallbackAqi: 46,
    fallbackPm25: 11.0,
    showInDirectory: true,
  },
  {
    id: 4002,
    name: 'Los Angeles',
    directoryName: 'Los Angeles',
    sublabel: 'Amerika Serikat',
    country: 'Amerika Serikat',
    countryCode: 'us',
    region: 'amerika',
    lat: 34.0522,
    lon: -118.2437,
    fallbackAqi: 68,
    fallbackPm25: 20.1,
    showInDirectory: true,
  },
  {
    id: 4003,
    name: 'San Francisco',
    directoryName: 'San Francisco',
    sublabel: 'Amerika Serikat',
    country: 'Amerika Serikat',
    countryCode: 'us',
    region: 'amerika',
    lat: 37.7749,
    lon: -122.4194,
    fallbackAqi: 35,
    fallbackPm25: 8.4,
    showInDirectory: true,
  },
  {
    id: 4004,
    name: 'Chicago',
    directoryName: 'Chicago',
    sublabel: 'Amerika Serikat',
    country: 'Amerika Serikat',
    countryCode: 'us',
    region: 'amerika',
    lat: 41.8781,
    lon: -87.6298,
    fallbackAqi: 42,
    fallbackPm25: 10.1,
    showInDirectory: true,
  },
  {
    id: 4005,
    name: 'Toronto',
    directoryName: 'Toronto',
    sublabel: 'Kanada',
    country: 'Kanada',
    countryCode: 'ca',
    region: 'amerika',
    lat: 43.6532,
    lon: -79.3832,
    fallbackAqi: 31,
    fallbackPm25: 7.4,
    showInDirectory: true,
  },
  {
    id: 4006,
    name: 'Vancouver',
    directoryName: 'Vancouver',
    sublabel: 'Kanada',
    country: 'Kanada',
    countryCode: 'ca',
    region: 'amerika',
    lat: 49.2827,
    lon: -123.1207,
    fallbackAqi: 24,
    fallbackPm25: 5.8,
    showInDirectory: true,
  },
  {
    id: 4007,
    name: 'Sao Paulo',
    directoryName: 'Sao Paulo',
    sublabel: 'Brasil',
    country: 'Brasil',
    countryCode: 'br',
    region: 'amerika',
    lat: -23.5505,
    lon: -46.6333,
    fallbackAqi: 59,
    fallbackPm25: 16.0,
    showInDirectory: true,
  },
  {
    id: 4008,
    name: 'Sydney',
    directoryName: 'Sydney',
    sublabel: 'Australia',
    country: 'Australia',
    countryCode: 'au',
    region: 'amerika',
    lat: -33.8688,
    lon: 151.2093,
    fallbackAqi: 26,
    fallbackPm25: 6.2,
    showInDirectory: true,
  },
  {
    id: 4009,
    name: 'Wellington',
    directoryName: 'Wellington',
    sublabel: 'Selandia Baru',
    country: 'Selandia Baru',
    countryCode: 'nz',
    region: 'amerika',
    lat: -41.2865,
    lon: 174.7762,
    fallbackAqi: 19,
    fallbackPm25: 4.5,
    showInDirectory: true,
  },
]

export function getAqiVisualMeta(aqi: number): {
  label: string
  dotClass: string
  badgeClass: string
  pillClass: string
} {
  if (aqi <= 50) {
    return {
      label: 'Baik',
      dotClass: 'bg-[#22C55E]',
      badgeClass: 'bg-[#16A34A] text-white',
      pillClass: 'bg-[#DCFCE7] text-[#15803D]',
    }
  }
  if (aqi <= 100) {
    return {
      label: 'Sedang',
      dotClass: 'bg-[#EAB308]',
      badgeClass: 'bg-[#EAB308] text-[#0F172A]',
      pillClass: 'bg-[#FDE047]/80 text-[#713F12]',
    }
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitif',
      dotClass: 'bg-[#F97316]',
      badgeClass: 'bg-[#EA580C] text-white',
      pillClass: 'bg-[#FFEDD5] text-[#C2410C]',
    }
  }
  if (aqi <= 200) {
    return {
      label: 'Tidak Sehat',
      dotClass: 'bg-[#DC2626]',
      badgeClass: 'bg-[#DC2626] text-white',
      pillClass: 'bg-[#FEE2E2] text-[#B91C1C]',
    }
  }
  return {
    label: 'Sangat Tidak Sehat',
    dotClass: 'bg-[#9333EA]',
    badgeClass: 'bg-[#7E22CE] text-white',
    pillClass: 'bg-[#F3E8FF] text-[#6B21A8]',
  }
}

interface OpenMeteoBatchItem {
  current?: {
    us_aqi?: number | null
    pm2_5?: number | null
  }
}

export function useDirectoryAirQuality(
  defaultLiveAqi?: number | null,
  defaultLivePm25?: number | null,
) {
  const [cities, setCities] = useState<CityAirSummary[]>(() =>
    CITY_CATALOG.map((city) => ({
      ...city,
      aqi: city.fallbackAqi,
      pm25: city.fallbackPm25,
    })),
  )

  useEffect(() => {
    const controller = new AbortController()

    async function fetchBatch() {
      try {
        const lats = CITY_CATALOG.map((c) => c.lat).join(',')
        const lons = CITY_CATALOG.map((c) => c.lon).join(',')
        const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5`
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) return

        const payload: OpenMeteoBatchItem | OpenMeteoBatchItem[] =
          await res.json()
        const list = Array.isArray(payload) ? payload : [payload]

        setCities(
          CITY_CATALOG.map((city, idx) => {
            const live = list[idx]?.current
            return {
              ...city,
              aqi:
                typeof live?.us_aqi === 'number'
                  ? Math.round(live.us_aqi)
                  : city.fallbackAqi,
              pm25:
                typeof live?.pm2_5 === 'number'
                  ? Number(live.pm2_5.toFixed(1))
                  : city.fallbackPm25,
            }
          }),
        )
      } catch {
        // Jika jaringan lambat / aborted, tetap gunakan data terakhir/fallback
      }
    }

    void fetchBatch()
    return () => controller.abort()
  }, [])

  // Sinkronkan baris FMIPA UGM dengan data live dashboard utama jika tersedia
  return cities.map((city) => {
    if (!city.isDefault) return city
    return {
      ...city,
      aqi:
        typeof defaultLiveAqi === 'number'
          ? Math.round(defaultLiveAqi)
          : city.aqi,
      pm25:
        typeof defaultLivePm25 === 'number'
          ? Number(defaultLivePm25.toFixed(1))
          : city.pm25,
    }
  })
}