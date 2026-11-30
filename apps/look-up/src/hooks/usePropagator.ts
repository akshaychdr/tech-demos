import { useCallback, useEffect, useRef, useState } from 'react'
import type { Catalog, Observer, SatelliteState } from '@/domain/types'

type WorkerReady = { fetchedAt: string; count: number }

export function usePropagator(catalog: Catalog | null, observer: Observer | null) {
  const workerRef = useRef<Worker | null>(null)
  const [ready, setReady] = useState<WorkerReady | null>(null)
  const [states, setStates] = useState<SatelliteState[]>([])
  const latestRef = useRef<{ time: number; states: SatelliteState[] } | null>(null)
  const prevRef = useRef<{ time: number; states: SatelliteState[] } | null>(null)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const interpolated = useCallback((now: number): SatelliteState[] => {
    const a = prevRef.current
    const b = latestRef.current
    if (!b) return []
    if (!a || a.time === b.time) return b.states
    const f = Math.min(1, Math.max(0, (now - a.time) / (b.time - a.time)))
    const byId = new Map<number, SatelliteState>()
    for (const s of a.states) byId.set(s.norad, s)
    return b.states.map((s) => {
      const p = byId.get(s.norad)
      if (!p) return s
      return {
        ...s,
        azimuth: lerpAngle(p.azimuth, s.azimuth, f),
        elevation: p.elevation + (s.elevation - p.elevation) * f,
      }
    })
  }, [])

  useEffect(() => {
    if (!catalog) return
    const w = new Worker(new URL('@/workers/propagate.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = w
    w.onmessage = (ev: MessageEvent) => {
      const data = ev.data
      if (data.type === 'ready') {
        setReady({ fetchedAt: data.fetchedAt, count: data.count })
      } else if (data.type === 'states') {
        prevRef.current = latestRef.current
        latestRef.current = { time: data.time, states: data.states }
        setStates(data.states)
      }
    }
    w.postMessage({ type: 'init', catalog })
    return () => {
      w.terminate()
    }
  }, [catalog])

  useEffect(() => {
    if (!observer || !ready) return
    const post = () => {
      workerRef.current?.postMessage({
        type: 'tick',
        time: Date.now(),
        observer,
      })
    }
    post()
    tickRef.current = setInterval(post, 500)
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [observer, ready])

  const getFrameStates = useCallback(
    (now = performance.now()) => interpolated(now),
    [interpolated],
  )

  return { ready, states, getFrameStates, interpolated: () => interpolated(performance.now()) }
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = ((b - a + 540) % 360) - 180
  return (a + d * t + 360) % 360
}