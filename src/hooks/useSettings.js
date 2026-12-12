import { useState, useCallback } from 'react'
import { getSettings, saveSettings, resetSettings } from '../services/settings.js'

export function useSettings() {
  const [settings, setSettings] = useState(() => getSettings())

  const update = useCallback((partial) => {
    const updated = saveSettings(partial)
    setSettings(updated)
    return updated
  }, [])

  const reset = useCallback(() => {
    const defaults = resetSettings()
    setSettings(defaults)
    return defaults
  }, [])

  return { settings, update, reset }
}
