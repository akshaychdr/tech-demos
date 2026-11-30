import { twoline2satrec } from 'satellite.js'
import type { Observer, PassEvent } from './types'
import { lookAnglesDeg } from './orbit'

const MIN_VISIBLE_EL = 10

export function findPasses(
  tle1: string,
  tle2: string,
  name: string,
  norad: number,
  obs: Observer,
  start: Date,
  horizonHours = 36,
  maxPasses = 5,
): PassEvent[] {
  const satrec = twoline2satrec(tle1, tle2)
  const endMs = start.getTime() + horizonHours * 3600_000
  const stepMs = 30_000
  const passes: PassEvent[] = []
  let inPass = false
  let aos: Date | null = null
  let maxEl = -90
  let maxElTime = start
  let riseAz = 0
  for (let t = start.getTime(); t < endMs; t += stepMs) {
    const date = new Date(t)
    const la = lookAnglesDeg(satrec, date, obs)
  if (!la) continue
    const el = la.elevation

    if (!inPass && el > 0) {
      inPass = true
      aos = date
      maxEl = el
      maxElTime = date
      riseAz = la.azimuth
    } else if (inPass) {
      if (el > maxEl) {
        maxEl = el
        maxElTime = date
      }
      if (el <= 0) {
        inPass = false
        if (maxEl >= MIN_VISIBLE_EL && aos) {
          passes.push({
            norad,
            name,
            aos,
            los: date,
            maxEl,
            maxElTime,
            riseAz,
            setAz: la.azimuth,
          })
        }
        if (passes.length >= maxPasses) break
        maxEl = -90
      }
    }
  }
  return passes
}

export function formatCountdown(target: Date, now = new Date()): string {
  const sec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}