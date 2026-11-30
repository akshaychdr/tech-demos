import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadCatalog } from '@/lib/catalog'
import type { Calibration, Catalog, Observer, SatelliteState } from '@/domain/types'
import { HIGHLIGHT_NORAD } from '@/domain/types'
import { usePropagator } from '@/hooks/usePropagator'
import { StartScreen } from '@/ui/StartScreen'
import { ArView } from '@/ui/ArView'
import { DesktopView } from '@/ui/DesktopView'
import { Hud } from '@/ui/Hud'
import { PassList } from '@/ui/PassList'
import { SatelliteCard } from '@/ui/SatelliteCard'
import { CalibrationSheet } from '@/ui/CalibrationSheet'
import { findPasses } from '@/domain/passes'
import {
  headingFromEvent,
  pitchFromEvent,
  requestOrientationPermission,
  smoothOrientation,
  type OrientationSample,
} from '@/sensors/orientation'
import { isSimMode, SIM_OBSERVER, simOrientation } from '@/sensors/sim'

type Phase = 'welcome' | 'live'

const DEFAULT_CAL: Calibration = { headingOffsetDeg: 0, fovVerticalDeg: 62 }
const CAL_INTRO_KEY = 'look-up-cal-intro-v1'

function useDesktopFallback() {
  const [desktop] = useState(() =>
    typeof window !== 'undefined' ? !('DeviceOrientationEvent' in window) || window.matchMedia('(pointer: fine)').matches : false,
  )
  return desktop
}

export default function App() {
  const sim = isSimMode()
  const [phase, setPhase] = useState<Phase>('welcome')
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [observer, setObserver] = useState<Observer | null>(sim ? SIM_OBSERVER : null)
  const [cal, setCal] = useState<Calibration>(DEFAULT_CAL)
  const [calOpen, setCalOpen] = useState(false)
  const [heading, setHeading] = useState(0)
  const [pitch, setPitch] = useState(35)
  const [selected, setSelected] = useState<number | null>(null)
  const desktop = useDesktopFallback()
  const { ready, states, getFrameStates } = usePropagator(catalog, observer)

  const frameStates = useMemo(() => getFrameStates(), [getFrameStates, states])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const c = await loadCatalog()
        if (!cancelled) setCatalog(c)
      } catch (e) {
        if (!cancelled) setLoadErr(e instanceof Error ? e.message : 'Failed to load catalog')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const onStart = useCallback(async () => {
    if (!catalog) return
    if (!sim) {
      await requestOrientationPermission()
      if (!observer && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            setObserver({
              lat: pos.coords.latitude,
              lon: pos.coords.longitude,
              altKm: (pos.coords.altitude ?? 0) / 1000,
            }),
          () => setObserver(SIM_OBSERVER),
          { enableHighAccuracy: true, timeout: 8000 },
        )
      }
    } else {
      setObserver(SIM_OBSERVER)
    }
    const seenIntro = localStorage.getItem(CAL_INTRO_KEY)
    setCalOpen(!seenIntro)
    setPhase('live')
  }, [catalog, observer, sim])

  const closeCal = useCallback(() => {
    localStorage.setItem(CAL_INTRO_KEY, '1')
    setCalOpen(false)
  }, [])

  useEffect(() => {
    if (phase !== 'live') return
    let last = performance.now()
    const onOrient = (e: DeviceOrientationEvent) => {
      const now = performance.now()
      const sample: OrientationSample = {
        alpha: e.alpha ?? 0,
        beta: e.beta ?? 0,
        gamma: e.gamma ?? 0,
        compass: headingFromEvent(e, cal),
        absolute: (e as DeviceOrientationEvent).absolute ?? false,
      }
      const sm = smoothOrientation(sample, (now - last) / 1000)
      last = now
      setHeading(sm.compass)
      setPitch(pitchFromEvent(e))
    }
    if (sim) {
      const id = setInterval(() => {
        const s = simOrientation()
        setHeading(s.compass)
        setPitch(s.beta)
      }, 50)
      return () => clearInterval(id)
    }
    window.addEventListener('deviceorientation', onOrient)
    return () => window.removeEventListener('deviceorientation', onOrient)
  }, [phase, cal, sim])

  const passes = useMemo(() => {
    if (!catalog || !observer) return []
    const iss = catalog.satellites.find((s) => s.n === HIGHLIGHT_NORAD.ISS)
    if (!iss) return []
    const issPasses = findPasses(iss.t1, iss.t2, iss.name, iss.n, observer, new Date(), 48, 5)
    const bright = catalog.satellites
      .filter((s) => s.group === 'visual' || s.group === 'stations')
      .slice(0, 3)
    const more = bright.flatMap((s) => findPasses(s.t1, s.t2, s.name, s.n, observer, new Date(), 36, 2))
    return [...issPasses, ...more].slice(0, 5)
  }, [catalog, observer])

  const picked: SatelliteState | null = frameStates.find((s) => s.norad === selected) ?? null

  if (phase === 'welcome') {
    return (
      <StartScreen onStart={onStart} loading={loading || !catalog} error={loadErr} sim={sim} />
    )
  }

  return (
    <div className="live-shell">
      {!desktop ? (
        <ArView
          states={frameStates}
          heading={heading}
          pitch={pitch}
          cal={cal}
          selected={selected}
          onPick={setSelected}
        />
      ) : (
        <DesktopView states={frameStates} onPick={setSelected} />
      )}
      {ready ? (
        <Hud
          heading={heading}
          dataEpoch={ready.fetchedAt}
          states={frameStates}
          onOpenCal={() => setCalOpen(true)}
        />
      ) : null}
      <CalibrationSheet open={calOpen} cal={cal} onChange={(p) => setCal((c) => ({ ...c, ...p }))} onClose={closeCal} />
      <PassList passes={passes} />
      {picked ? <SatelliteCard sat={picked} onClose={() => setSelected(null)} /> : null}
    </div>
  )
}