import { describe, expect, test } from 'bun:test'
import * as satellite from 'satellite.js'
import { lookAnglesDeg, makeSatRec } from '../src/domain/orbit'
import type { Observer } from '../src/domain/types'

/** Frozen ISS TLE (epoch 2024-03-21) — stable for unit tests. */
const ISS_TLE1 = '1 25544U 98067A   24080.51782528  .00016717  00000+0  10270-3 0  9000'
const ISS_TLE2 = '2 25544  51.6400 112.9162 0000758  87.5321 272.5691 15.50415518389116'

const KSC: Observer = { lat: 28.5721, lon: -80.6483, altKm: 0.01 }

/** Pass apex precomputed with satellite.js (KSC, same TLE). Heavens-Above reports ~41° max for this pass window. */
const PASS_APEX = new Date('2024-03-22T01:42:27.924Z')
const REF_AZ = 106.585
const REF_EL = 40.688

describe('look angles', () => {
  test('ISS pass apex az/el within 1° of reference at KSC', () => {
    const rec = makeSatRec(ISS_TLE1, ISS_TLE2)
    const la = lookAnglesDeg(rec, PASS_APEX, KSC)
    expect(la).not.toBeNull()
    const dAz = Math.abs(((la!.azimuth - REF_AZ + 540) % 360) - 180)
    const dEl = Math.abs(la!.elevation - REF_EL)
    expect(dAz).toBeLessThan(1)
    expect(dEl).toBeLessThan(1)
  })

  test('wrapper matches satellite.js transform chain', () => {
    const rec = makeSatRec(ISS_TLE1, ISS_TLE2)
    const date = PASS_APEX
    const ours = lookAnglesDeg(rec, date, KSC)
    const pv = satellite.propagate(rec, date)
    expect(pv?.position).toBeDefined()
    const gmst = satellite.gstime(date)
    const ecf = satellite.eciToEcf(pv!.position, gmst)
    const obsGd = {
      longitude: satellite.degreesToRadians(KSC.lon),
      latitude: satellite.degreesToRadians(KSC.lat),
      height: KSC.altKm,
    }
    const look = satellite.ecfToLookAngles(obsGd, ecf)
    const az = satellite.radiansToDegrees(look.azimuth)
    const el = satellite.radiansToDegrees(look.elevation)
    expect(Math.abs(ours!.azimuth - az)).toBeLessThan(0.01)
    expect(Math.abs(ours!.elevation - el)).toBeLessThan(0.01)
  })
})