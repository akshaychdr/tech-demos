import { HIGHLIGHT_NORAD } from './types'

const NAMED = new Set(Object.values(HIGHLIGHT_NORAD))

export function isHighlighted(norad: number, name: string): boolean {
  if (NAMED.has(norad as (typeof HIGHLIGHT_NORAD)[keyof typeof HIGHLIGHT_NORAD])) return true
  const lower = name.toLowerCase()
  if (lower.includes('starlink')) return true
  if (lower.includes('space station') || lower.includes('iss')) return true
  if (lower.includes('tiangong') || lower.includes('css')) return true
  return false
}

export function labelForSatellite(name: string, norad: number): string | null {
  if (norad === HIGHLIGHT_NORAD.ISS) return 'ISS'
  if (norad === HIGHLIGHT_NORAD.TIANGONG) return 'Tiangong'
  if (name.toLowerCase().includes('starlink')) {
    const train = name.match(/STARLINK[-\s]?(\d+)/i)
    return train ? `Starlink ${train[1]}` : 'Starlink'
  }
  if (isHighlighted(norad, name) || name.length <= 22) return name.split(' (')[0]!.slice(0, 28)
  return null
}