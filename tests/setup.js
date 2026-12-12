import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import axios from 'axios'

beforeEach(() => {
  // A test must opt in to successful HTTP responses. Never contact a public server.
  vi.spyOn(axios, 'get').mockRejectedValue(new Error('offline'))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
