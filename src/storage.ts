import type { SessionRecord, Settings } from './types'

// Everything lives in this browser's localStorage: nothing is sent anywhere but Gemini.
const SETTINGS_KEY = 'eikaiwa.settings'
const SESSIONS_KEY = 'eikaiwa.sessions'

export const defaultSettings: Settings = {
  apiKey: '',
  model: '',
  level: 'intermediate',
  voiceURI: '',
  speechRate: 1,
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings
  } catch {
    return defaultSettings
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/** Insert or replace a session, newest first. */
export function saveSession(rec: SessionRecord) {
  const list = loadSessions().filter((s) => s.id !== rec.id)
  list.unshift(rec)
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(list))
}

export function deleteSession(id: string) {
  const list = loadSessions().filter((s) => s.id !== id)
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(list))
}
