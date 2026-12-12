import axios from 'axios'

// Only these locally authored messages may be shown or cached. In particular,
// Axios errors can contain request headers, query strings and response bodies.
export class ConnectionError extends Error {}

export function checkCancelled(signal, error) {
  if (signal?.aborted || error?.name === 'AbortError' || axios.isCancel(error)) {
    throw new DOMException('Consulta cancelada', 'AbortError')
  }
}

export function failureMessage(error) {
  if (error instanceof ConnectionError) return error.message
  const status = error?.response?.status
  if (status === 429) return 'Limite de consultas atingido (HTTP 429).'
  if (status === 403 || status === 401) return `Acesso à API recusado (HTTP ${status}).`
  if (status) return `Falha do servidor (HTTP ${status}).`
  if (navigator.onLine === false) return 'O dispositivo indica que está sem rede.'
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return 'Tempo de resposta esgotado.'
  // Browsers intentionally do not distinguish a CORS rejection from TLS or DNS failures.
  return 'Sem resposta. Verifique a rede, o certificado e o acesso da TV à API (CORS).'
}
