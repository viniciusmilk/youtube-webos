import { createContext, useContext, useState } from 'react'
import { DEFAULTS, getSettings, normalizeSettings, saveSettings } from '../services/settings'

export const SettingsContext = createContext(null)

export function useStoredSettings() {
  const [settings, setSettings] = useState(getSettings)
  const [persisted, setPersisted] = useState(true)

  function update(changes) {
    const next = normalizeSettings({ ...settings, ...changes })
    setPersisted(saveSettings(next))
    setSettings(next)
  }

  function reset() {
    setPersisted(saveSettings(null))
    setSettings({ ...DEFAULTS })
  }

  return { settings, update, reset, persisted }
}

export function useSettings() {
  return useContext(SettingsContext)
}
