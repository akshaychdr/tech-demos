import type { SatelliteState } from './types'
import { HIGHLIGHT_NORAD } from './types'
import { labelForSatellite } from './highlights'
import { azElToScreen } from './projection'

export type PlacedLabel = {
  id: string
  text: string
  x: number
  y: number
  opacity: number
  norad: number
  priority: number
}

const MAX_LABELS = 10
const SAFE = 0.07
const LABEL_W = 0.22
const LABEL_H = 0.035

function priority(s: SatelliteState): number {
  if (s.norad === HIGHLIGHT_NORAD.ISS) return 1000
  if (s.norad === HIGHLIGHT_NORAD.TIANGONG) return 950
  if (s.visible && s.highlighted) return 800 + s.elevation
  if (s.visible) return 600 + s.elevation
  if (s.highlighted) return 400 + s.elevation
  if (s.elevation > 25) return 200 + s.elevation
  return s.elevation
}

function isStarlink(name: string): boolean {
  return name.toLowerCase().includes('starlink')
}

type Cluster = {
  members: SatelliteState[]
  az: number
  el: number
}

function clusterStarlink(states: SatelliteState[]): Cluster[] {
  const links = states.filter((s) => s.elevation > 0 && isStarlink(s.name))
  const used = new Set<number>()
  const clusters: Cluster[] = []
  for (const s of links.sort((a, b) => b.elevation - a.elevation)) {
    if (used.has(s.norad)) continue
    const members = [s]
    used.add(s.norad)
    for (const o of links) {
      if (used.has(o.norad)) continue
      const dAz = Math.abs(((o.azimuth - s.azimuth + 540) % 360) - 180)
      const dEl = Math.abs(o.elevation - s.elevation)
      if (dAz < 5 && dEl < 3) {
        members.push(o)
        used.add(o.norad)
      }
    }
    const az = members.reduce((a, m) => a + m.azimuth, 0) / members.length
    const el = members.reduce((a, m) => a + m.elevation, 0) / members.length
    clusters.push({ members, az, el })
  }
  return clusters
}

type RawLabel = {
  id: string
  text: string
  norad: number
  priority: number
  x: number
  y: number
  inView: boolean
}

export function layoutLabels(
  states: SatelliteState[],
  heading: number,
  pitch: number,
  fov: number,
  aspect: number,
  selected: number | null,
): PlacedLabel[] {
  const visible = states.filter((s) => s.elevation > 2)
  const clusteredIds = new Set<number>()
  const raw: RawLabel[] = []

  for (const c of clusterStarlink(visible)) {
    for (const m of c.members) clusteredIds.add(m.norad)
    if (c.members.length >= 3) {
      const lead = c.members[0]!
      raw.push({
        id: `train-${lead.norad}`,
        text: `Starlink ×${c.members.length}`,
        norad: lead.norad,
        priority: 380 + c.el,
        ...azElToScreen(c.az, c.el, heading, pitch, fov, aspect),
      })
    }
  }

  for (const s of visible) {
    if (clusteredIds.has(s.norad) && isStarlink(s.name)) {
      const inBigTrain = raw.some((r) => r.id.startsWith('train-'))
      if (inBigTrain) continue
    }
    if (isStarlink(s.name)) continue
    const text = labelForSatellite(s.name, s.norad)
    if (!text) continue
    if (s.elevation < 5 && !s.highlighted && !s.visible) continue
    raw.push({
      id: `sat-${s.norad}`,
      text,
      norad: s.norad,
      priority: priority(s),
      ...azElToScreen(s.azimuth, s.elevation, heading, pitch, fov, aspect),
    })
  }

  if (selected != null) {
    const sel = states.find((s) => s.norad === selected)
    if (sel && sel.elevation > 0) {
      const text = labelForSatellite(sel.name, sel.norad) ?? sel.name.split(' (')[0]!
      raw.push({
        id: `sel-${sel.norad}`,
        text,
        norad: sel.norad,
        priority: 2000,
        ...azElToScreen(sel.azimuth, sel.elevation, heading, pitch, fov, aspect),
      })
    }
  }

  const sorted = raw.filter((r) => r.inView).sort((a, b) => b.priority - a.priority)
  const placed: PlacedLabel[] = []
  const boxes: { x: number; y: number; w: number; h: number }[] = []

  for (const r of sorted) {
    if (placed.length >= MAX_LABELS && r.priority < 900) break
    let x = clamp(r.x, SAFE + LABEL_W / 2, 1 - SAFE - LABEL_W / 2)
    let y = clamp(r.y, SAFE + LABEL_H / 2, 1 - SAFE - LABEL_H / 2)
    let ok = !collides(x, y, boxes)
    if (!ok) {
      for (const off of spiralOffsets()) {
        const nx = clamp(r.x + off.dx, SAFE + LABEL_W / 2, 1 - SAFE - LABEL_W / 2)
        const ny = clamp(r.y + off.dy, SAFE + LABEL_H / 2, 1 - SAFE - LABEL_H / 2)
        if (!collides(nx, ny, boxes)) {
          x = nx
          y = ny
          ok = true
          break
        }
      }
    }
    if (!ok && r.priority < 600) continue

    const fade =
      r.priority >= 800 ? 1 : r.priority >= 500 ? 0.9 : r.priority >= 350 ? 0.7 : 0.48

    boxes.push({ x: x - LABEL_W / 2, y: y - LABEL_H / 2, w: LABEL_W, h: LABEL_H })
    placed.push({
      id: r.id,
      text: r.text,
      x,
      y,
      opacity: fade,
      norad: r.norad,
      priority: r.priority,
    })
  }

  return placed
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

function collides(x: number, y: number, boxes: { x: number; y: number; w: number; h: number }[]) {
  const ax = x - LABEL_W / 2
  const ay = y - LABEL_H / 2
  for (const b of boxes) {
    if (ax < b.x + b.w && ax + LABEL_W > b.x && ay < b.y + b.h && ay + LABEL_H > b.y) return true
  }
  return false
}

function* spiralOffsets() {
  for (const s of [0.04, 0.07, 0.1, 0.12]) {
    yield { dx: s, dy: 0 }
    yield { dx: -s, dy: 0 }
    yield { dx: 0, dy: s }
    yield { dx: 0, dy: -s }
  }
}