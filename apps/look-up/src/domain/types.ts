export type SlimSatellite = {
  n: number
  name: string
  t1: string
  t2: string
  group: string
}

export type Catalog = {
  fetchedAt: string
  groupCounts: Record<string, number>
  count: number
  satellites: SlimSatellite[]
}

export type Observer = {
  lat: number
  lon: number
  altKm: number
}

export type LookAngles = {
  azimuth: number
  elevation: number
  rangeKm: number
}

export type SatelliteState = {
  norad: number
  name: string
  group: string
  azimuth: number
  elevation: number
  rangeKm: number
  altKm: number
  speedKms: number
  visible: boolean
  sunlit: boolean
  highlighted: boolean
  launchYear?: number
}

export type PassEvent = {
  norad: number
  name: string
  aos: Date
  los: Date
  maxEl: number
  maxElTime: Date
  riseAz: number
  setAz: number
}

export type Calibration = {
  headingOffsetDeg: number
  fovVerticalDeg: number
}

export const HIGHLIGHT_NORAD = {
  ISS: 25544,
  TIANGONG: 48274,
} as const

export const LAUNCH_YEARS: Record<number, number> = {
  25544: 1998,
  48274: 2021,
}