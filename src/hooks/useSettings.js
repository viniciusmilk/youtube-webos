import { createContext, useContext, useState } from 'react'
import { DEFAULTS, getSettings, normalizeSettings, saveSettings } from '../services/settings'
import { readKey, storeKey } from '../services/youtubeKey'

export const SettingsContext = createContext(null)

export function useStoredSettings() {
  const [settings, setSettings] = useState(getSettings)
  const [persisted, setPersisted] = useState(true)
  const [access, setAccess] = useState(() => {
    const key = readKey()
    return { key, revision: 0, stored: !!key, storageError: false }
  })

  function update(changes) {
    const next = normalizeSettings({ ...settings, ...changes })
    setPersisted(saveSettings(next))
    setSettings(next)
  }

  function changeKey(key, remember = false) {
    const ok = storeKey(remember ? key : '')
    setAccess(old => ({
      key,
      revision: old.revision + 1,
      stored: !!key && remember && ok,
      storageError: !ok,
    }))
    return ok
  }

  function reset() {
    setPersisted(saveSettings(null))
    setSettings({ ...DEFAULTS })
    changeKey('')
  }

  return { settings, update, reset, persisted, access, changeKey }
}

export function useSettings() {
  return useContext(SettingsContext)
}
