import {
  isSatSunlit,
  lookAnglesDeg,
  makeSatRec,
  satelliteAltitudeKm,
  satelliteSpeedKms,
} from '@/domain/orbit'
import { isHighlighted } from '@/domain/highlights'
import { LAUNCH_YEARS, type Catalog, type Observer, type SatelliteState } from '@/domain/types'

type BatchIn = {
  type: 'init'
  catalog: Catalog
} | {
  type: 'tick'
  time: number
  observer: Observer
}

type BatchOut = {
  type: 'ready'
  count: number
  fetchedAt: string
} | {
  type: 'states'
  time: number
  states: SatelliteState[]
}

type SatEntry = { rec: ReturnType<typeof makeSatRec>; n: number; name: string; group: string }

let satellites: SatEntry[] = []
let fetchedAt = ''

self.onmessage = (ev: MessageEvent<BatchIn>) => {
  const msg = ev.data
  if (msg.type === 'init') {
    fetchedAt = msg.catalog.fetchedAt
    satellites = msg.catalog.satellites.map((s) => ({
      rec: makeSatRec(s.t1, s.t2),
      n: s.n,
      name: s.name,
      group: s.group,
    }))
    const out: BatchOut = { type: 'ready', count: satellites.length, fetchedAt }
    self.postMessage(out)
    return
  }

  if (msg.type === 'tick') {
    const date = new Date(msg.time)
    const obs = msg.observer
    const states: SatelliteState[] = []
    const cap = Math.min(satellites.length, 12000)
    for (let i = 0; i < cap; i++) {
      const s = satellites[i]!
      const la = lookAnglesDeg(s.rec, date, obs)
      if (!la || la.elevation < -5) continue
      const altKm = satelliteAltitudeKm(s.rec, date)
      const sunlit = isSatSunlit(s.rec, date, obs)
      const visible = la.elevation > 0 && sunlit
      const hl = isHighlighted(s.n, s.name)
      if (!hl && la.elevation < 5) continue
      states.push({
        norad: s.n,
        name: s.name,
        group: s.group,
        azimuth: la.azimuth,
        elevation: la.elevation,
        rangeKm: la.rangeKm,
        altKm,
        speedKms: satelliteSpeedKms(s.rec, date),
        visible,
        sunlit,
        highlighted: hl,
        launchYear: LAUNCH_YEARS[s.n],
      })
    }
    states.sort((a, b) => (a.highlighted === b.highlighted ? b.elevation - a.elevation : a.highlighted ? -1 : 1))
    const out: BatchOut = { type: 'states', time: msg.time, states }
    self.postMessage(out)
  }
}