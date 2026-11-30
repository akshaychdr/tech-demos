import type { Observer } from '@/domain/types'
import type { OrientationSample } from './orientation'

export const SIM_OBSERVER: Observer = { lat: 37.7749, lon: -122.4194, altKm: 0.02 }

let simT0 = Date.now()

export function simOrientation(now = Date.now()): OrientationSample {
  const t = (now - simT0) / 1000
  const compass = (45 + t * 12) % 360
  const pitch = 35 + Math.sin(t * 0.35) * 8
  return { alpha: 360 - compass, beta: pitch, gamma: 0, compass, absolute: true }
}

export function isSimMode(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('sim') === '1'
}

export function resetSimClock() {
  simT0 = Date.now()
}