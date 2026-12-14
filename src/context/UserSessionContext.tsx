import { googleLogout } from '@react-oauth/google'
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

export type AirSensitivity = 'general' | 'sensitive' | 'outdoor'

export interface GoogleUserProfile {
  id: string
  name: string
  givenName: string
  email: string
  picture: string
}

export interface SavedLocation {
  id: string
  name: string
  country: string
  lat: number
  lon: number
}

interface StoredPrefs {
  sensitivity: AirSensitivity
  savedLocations: SavedLocation[]
  customName: string
  customAvatar: string
  bio: string
}

export interface PreferencesPatch {
  customName?: string
  customAvatar?: string
  bio?: string
  sensitivity?: AirSensitivity
  savedLocations?: SavedLocation[]
}

interface UserSessionContextValue {
  user: GoogleUserProfile | null
  displayName: string
  rawCustomName: string
  rawCustomAvatar: string
  bio: string
  /** URL gambar aktif (foto upload kustom atau foto akun Google). */
  avatarImage: string
  hasCustomAvatar: boolean
  sensitivity: AirSensitivity
  savedLocations: SavedLocation[]
  signInWithCredential: (credential: string) => boolean
  signOut: () => void
  savePreferences: (patch: PreferencesPatch) => void
  setSensitivity: (mode: AirSensitivity) => void
  toggleSaveLocation: (loc: Omit<SavedLocation, 'id'>) => void
  removeSavedLocation: (id: string) => void
  isLocationSaved: (lat: number, lon: number) => boolean
}

const USER_STORAGE_KEY = 'airis_google_user_v1'
const PREFS_KEY_PREFIX = 'airis_user_prefs_v1_'

const DEFAULT_PREFS: StoredPrefs = {
  sensitivity: 'general',
  savedLocations: [],
  customName: '',
  customAvatar: '',
  bio: '',
}

const UserSessionContext = createContext<UserSessionContextValue | null>(null)

function decodeGoogleJwt(token: string): GoogleUserProfile | null {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    )
    const binary = window.atob(padded)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const json = new TextDecoder().decode(bytes)
    const payload = JSON.parse(json) as {
      sub?: string
      name?: string
      given_name?: string
      email?: string
      picture?: string
    }

    if (!payload.sub || !payload.name) return null
    return {
      id: payload.sub,
      name: payload.name,
      givenName: payload.given_name ?? payload.name.split(' ')[0],
      email: payload.email ?? '',
      picture: payload.picture ?? '',
    }
  } catch {
    return null
  }
}

function loadStoredUser(): GoogleUserProfile | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<GoogleUserProfile>
    if (!parsed.id || !parsed.name) return null
    return {
      id: parsed.id,
      name: parsed.name,
      givenName: parsed.givenName ?? parsed.name.split(' ')[0],
      email: parsed.email ?? '',
      picture: parsed.picture ?? '',
    }
  } catch {
    return null
  }
}

function getPrefsKey(userId: string | null): string {
  return `${PREFS_KEY_PREFIX}${userId ?? 'guest'}`
}

function sanitizeAvatar(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  // Bersihkan sisa preset lama jika sebelumnya pernah tersimpan
  if (raw.startsWith('preset:')) return ''
  return raw
}

function loadPrefs(userId: string | null): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(getPrefsKey(userId))
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>
    const sensitivity: AirSensitivity =
      parsed.sensitivity === 'sensitive' || parsed.sensitivity === 'outdoor'
        ? parsed.sensitivity
        : 'general'
    const savedLocations = Array.isArray(parsed.savedLocations)
      ? parsed.savedLocations.filter(
          (item): item is SavedLocation =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.lat === 'number' &&
            typeof item.lon === 'number',
        )
      : []
    return {
      sensitivity,
      savedLocations,
      customName: typeof parsed.customName === 'string' ? parsed.customName : '',
      customAvatar: sanitizeAvatar(parsed.customAvatar),
      bio: typeof parsed.bio === 'string' ? parsed.bio : '',
    }
  } catch {
    return DEFAULT_PREFS
  }
}

function persistPrefs(userId: string | null, prefs: StoredPrefs) {
  try {
    window.localStorage.setItem(getPrefsKey(userId), JSON.stringify(prefs))
  } catch {
    // Abaikan jika penyimpanan diblokir atau penuh
  }
}

export function makeSavedLocationId(lat: number, lon: number): string {
  return `${lat.toFixed(3)}_${lon.toFixed(3)}`
}

export function UserSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GoogleUserProfile | null>(() =>
    loadStoredUser(),
  )
  const [prefs, setPrefs] = useState<StoredPrefs>(() =>
    loadPrefs(loadStoredUser()?.id ?? null),
  )

  useEffect(() => {
    setPrefs(loadPrefs(user?.id ?? null))
  }, [user?.id])

  const signInWithCredential = useCallback((credential: string): boolean => {
    const decoded = decodeGoogleJwt(credential)
    if (!decoded) return false

    setUser(decoded)
    try {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(decoded))
    } catch {
      // Abaikan
    }

    const accountPrefs = loadPrefs(decoded.id)
    const isEmptyAccount =
      accountPrefs.savedLocations.length === 0 &&
      accountPrefs.sensitivity === 'general' &&
      !accountPrefs.customName &&
      !accountPrefs.customAvatar &&
      !accountPrefs.bio

    if (isEmptyAccount) {
      const guestPrefs = loadPrefs(null)
      const hasGuestData =
        guestPrefs.savedLocations.length > 0 ||
        guestPrefs.sensitivity !== 'general' ||
        Boolean(guestPrefs.customName) ||
        Boolean(guestPrefs.customAvatar) ||
        Boolean(guestPrefs.bio)
      if (hasGuestData) {
        persistPrefs(decoded.id, guestPrefs)
        setPrefs(guestPrefs)
        return true
      }
    }

    setPrefs(accountPrefs)
    return true
  }, [])

  const signOut = useCallback(() => {
    try {
      googleLogout()
      window.localStorage.removeItem(USER_STORAGE_KEY)
    } catch {
      // Abaikan
    }
    setUser(null)
  }, [])

  const savePreferences = useCallback(
    (patch: PreferencesPatch) => {
      setPrefs((prev) => {
        const next: StoredPrefs = {
          ...prev,
          ...(patch.customName !== undefined
            ? { customName: patch.customName }
            : {}),
          ...(patch.customAvatar !== undefined
            ? { customAvatar: sanitizeAvatar(patch.customAvatar) }
            : {}),
          ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
          ...(patch.sensitivity !== undefined
            ? { sensitivity: patch.sensitivity }
            : {}),
          ...(patch.savedLocations !== undefined
            ? { savedLocations: patch.savedLocations.slice(0, 8) }
            : {}),
        }
        persistPrefs(user?.id ?? null, next)
        return next
      })
    },
    [user?.id],
  )

  const setSensitivity = useCallback(
    (mode: AirSensitivity) => {
      savePreferences({ sensitivity: mode })
    },
    [savePreferences],
  )

  const toggleSaveLocation = useCallback(
    (loc: Omit<SavedLocation, 'id'>) => {
      const targetId = makeSavedLocationId(loc.lat, loc.lon)
      setPrefs((prev) => {
        const exists = prev.savedLocations.some(
          (item) =>
            item.id === targetId ||
            (Math.abs(item.lat - loc.lat) < 0.004 &&
              Math.abs(item.lon - loc.lon) < 0.004),
        )
        const savedLocations = exists
          ? prev.savedLocations.filter(
              (item) =>
                item.id !== targetId &&
                (Math.abs(item.lat - loc.lat) >= 0.004 ||
                  Math.abs(item.lon - loc.lon) >= 0.004),
            )
          : [{ ...loc, id: targetId }, ...prev.savedLocations].slice(0, 8)

        const next: StoredPrefs = { ...prev, savedLocations }
        persistPrefs(user?.id ?? null, next)
        return next
      })
    },
    [user?.id],
  )

  const removeSavedLocation = useCallback(
    (id: string) => {
      setPrefs((prev) => {
        const next: StoredPrefs = {
          ...prev,
          savedLocations: prev.savedLocations.filter((item) => item.id !== id),
        }
        persistPrefs(user?.id ?? null, next)
        return next
      })
    },
    [user?.id],
  )

  const isLocationSaved = useCallback(
    (lat: number, lon: number) =>
      prefs.savedLocations.some(
        (item) =>
          Math.abs(item.lat - lat) < 0.004 && Math.abs(item.lon - lon) < 0.004,
      ),
    [prefs.savedLocations],
  )

  const displayName =
    prefs.customName.trim() || user?.name || 'Pengguna Airis'
  const avatarImage = prefs.customAvatar || user?.picture || ''
  const hasCustomAvatar = Boolean(prefs.customAvatar)

  const value = useMemo<UserSessionContextValue>(
    () => ({
      user,
      displayName,
      rawCustomName: prefs.customName,
      rawCustomAvatar: prefs.customAvatar,
      bio: prefs.bio,
      avatarImage,
      hasCustomAvatar,
      sensitivity: prefs.sensitivity,
      savedLocations: prefs.savedLocations,
      signInWithCredential,
      signOut,
      savePreferences,
      setSensitivity,
      toggleSaveLocation,
      removeSavedLocation,
      isLocationSaved,
    }),
    [
      avatarImage,
      displayName,
      hasCustomAvatar,
      isLocationSaved,
      prefs.bio,
      prefs.customAvatar,
      prefs.customName,
      prefs.savedLocations,
      prefs.sensitivity,
      removeSavedLocation,
      savePreferences,
      setSensitivity,
      signInWithCredential,
      signOut,
      toggleSaveLocation,
      user,
    ],
  )

  return (
    <UserSessionContext.Provider value={value}>
      {children}
    </UserSessionContext.Provider>
  )
}

export function useUserSession(): UserSessionContextValue {
  const ctx = useContext(UserSessionContext)
  if (!ctx) {
    throw new Error('useUserSession must be used within UserSessionProvider')
  }
  return ctx
}