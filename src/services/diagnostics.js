import { useSyncExternalStore } from 'react'

// Session-only log for the TV screen. Entries are built from fixed provider
// names, local messages and HTTP statuses: never URLs, query text or keys.
const LIMIT = 12
let entries = []
const listeners = new Set()

export function record(provider, action, ok, message = '') {
  entries = [
    {
      id: Date.now() + Math.random(),
      at: new Date(),
      provider,
      action,
      ok,
      message,
    },
    ...entries,
  ].slice(0, LIMIT)
  listeners.forEach(listener => listener())
}

export function clearDiagnostics() {
  entries = []
  listeners.forEach(listener => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useDiagnostics() {
  return useSyncExternalStore(subscribe, () => entries)
}

export function environment() {
  const agent = navigator.userAgent
  const chrome = /Chrom(?:e|ium)\/(\d+)/.exec(agent)?.[1]
  const webos = /Web0S|webOS/i.test(agent) || typeof window.PalmSystem !== 'undefined'
  return {
    platform: webos ? 'LG webOS' : 'Navegador',
    engine: chrome ? `Chrome ${chrome}` : 'Desconhecido',
    origin: location.protocol === 'file:' ? 'Arquivo local (file:)' : location.origin,
    network: navigator.onLine === false ? 'Sem rede' : 'Rede indicada',
    launcher: typeof window.PalmServiceBridge === 'function' ? 'Disponível' : 'Indisponível',
  }
}
