import type { Calibration } from '@/domain/types'

export type OrientationSample = {
  alpha: number
  beta: number
  gamma: number
  compass: number
  absolute: boolean
}

const smoothing = { heading: 0, pitch: 0, roll: 0, t: 0 }

export function smoothOrientation(sample: OrientationSample, dt: number): OrientationSample {
  const k = dt > 0 ? Math.min(1, dt * 6) : 0.15
  smoothing.heading += (sample.compass - smoothing.heading) * k
  smoothing.pitch += (sample.beta - smoothing.pitch) * k
  smoothing.roll += (sample.gamma - smoothing.roll) * k
  return {
    ...sample,
    compass: smoothing.heading,
    beta: smoothing.pitch,
    gamma: smoothing.roll,
  }
}

export function headingFromEvent(e: DeviceOrientationEvent, cal: Calibration): number {
  let h = 0
  if (typeof (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading === 'number') {
    h = (e as DeviceOrientationEvent & { webkitCompassHeading: number }).webkitCompassHeading
  } else if (e.alpha != null) {
    h = 360 - e.alpha
  }
  return (h + cal.headingOffsetDeg + 360) % 360
}

export function pitchFromEvent(e: DeviceOrientationEvent): number {
  return e.beta ?? 0
}

export async function requestOrientationPermission(): Promise<boolean> {
  const req = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> })
    .requestPermission
  if (typeof req === 'function') {
    const r = await req()
    return r === 'granted'
  }
  return true
}