import {
  degreesLat,
  degreesLong,
  degreesToRadians,
  ecfToEci,
  ecfToLookAngles,
  eciToEcf,
  gstime,
  propagate,
  radiansToDegrees,
  twoline2satrec,
  type SatRec,
} from 'satellite.js'
import type { LookAngles, Observer } from './types'

export function observerGeodetic(obs: Observer) {
  return {
    longitude: degreesToRadians(obs.lon),
    latitude: degreesToRadians(obs.lat),
    height: obs.altKm,
  }
}

export function makeSatRec(tle1: string, tle2: string): SatRec {
  return twoline2satrec(tle1, tle2)
}

export function propagateToLookAngles(
  satrec: SatRec,
  date: Date,
  obs: Observer,
): LookAngles | null {
  const posVel = propagate(satrec, date)
  if (!posVel || !posVel.position) return null
  const gmst = gstime(date)
  const positionEcf = eciToEcf(posVel.position, gmst)
  const observerGd = observerGeodetic(obs)
  const look = ecfToLookAngles(observerGd, positionEcf)
  return {
    azimuth: look.azimuth,
    elevation: look.elevation,
    rangeKm: look.rangeSat,
  }
}

export function lookAnglesDeg(satrec: SatRec, date: Date, obs: Observer) {
  const la = propagateToLookAngles(satrec, date, obs)
  if (!la) return null
  return {
    azimuth: radiansToDegrees(la.azimuth),
    elevation: radiansToDegrees(la.elevation),
    rangeKm: la.rangeKm,
  }
}

export function satelliteAltitudeKm(satrec: SatRec, date: Date): number {
  const pv = propagate(satrec, date)
  if (!pv?.position) return 0
  const r = Math.hypot(pv.position.x, pv.position.y, pv.position.z)
  return r - 6378.137
}

export function satelliteSpeedKms(satrec: SatRec, date: Date): number {
  const pv = propagate(satrec, date)
  if (!pv?.velocity) return 0
  return Math.hypot(pv.velocity.x, pv.velocity.y, pv.velocity.z)
}

export function wrapAzimuth(deg: number): number {
  let a = deg % 360
  if (a < 0) a += 360
  return a
}

export function azElDeltaDeg(az1: number, el1: number, az2: number, el2: number): number {
  const angular = Math.acos(
    Math.min(
      1,
      Math.max(
        -1,
        Math.sin(degreesToRadians(el1)) * Math.sin(degreesToRadians(el2)) +
          Math.cos(degreesToRadians(el1)) *
            Math.cos(degreesToRadians(el2)) *
            Math.cos(degreesToRadians(az2 - az1)),
      ),
    ),
  )
  return radiansToDegrees(angular)
}

/** Sun position in ECI (low-precision, adequate for twilight / illumination). */
export function sunEci(date: Date): { x: number; y: number; z: number } {
  const d = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000
  const L = degreesToRadians((280.46 + 0.9856474 * d) % 360)
  const g = degreesToRadians((357.528 + 0.9856003 * d) % 360)
  const lambda = L + degreesToRadians(1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const r = 149597870.7
  return {
    x: r * Math.cos(lambda),
    y: r * Math.sin(lambda),
    z: 0,
  }
}

export function isSatSunlit(
  satrec: SatRec,
  date: Date,
  obs: Observer,
): boolean {
  const pv = propagate(satrec, date)
  if (!pv?.position) return false
  const sun = sunEci(date)
  const toSun = { x: sun.x - pv.position.x, y: sun.y - pv.position.y, z: sun.z - pv.position.z }
  const toEarth = { x: -pv.position.x, y: -pv.position.y, z: -pv.position.z }
  const dot =
    (toSun.x * toEarth.x + toSun.y * toEarth.y + toSun.z * toEarth.z) /
    (Math.hypot(toSun.x, toSun.y, toSun.z) * Math.hypot(toEarth.x, toEarth.y, toEarth.z))
  const earthOccult = dot > 0.999
  if (earthOccult) return false

  const observerGd = observerGeodetic(obs)
  const sunGd = {
    latitude: Math.asin(sun.z / Math.hypot(sun.x, sun.y, sun.z)),
    longitude: Math.atan2(sun.y, sun.x) - gstime(date),
    height: 0,
  }
  const sunEl = Math.asin(
    Math.sin(observerGd.latitude) * Math.sin(sunGd.latitude) +
      Math.cos(observerGd.latitude) * Math.cos(sunGd.latitude) * Math.cos(sunGd.longitude - observerGd.longitude),
  )
  return radiansToDegrees(sunEl) < -6
}

export function classifyOrbit(altKm: number): string {
  if (altKm < 600) return 'LEO'
  if (altKm < 2000) return 'MEO'
  if (altKm < 35786 + 500) return 'HEO / elliptical'
  return 'GEO'
}

export { degreesLat, degreesLong, ecfToEci, eciToEcf, radiansToDegrees }