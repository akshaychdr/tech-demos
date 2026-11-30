import { useEffect, useRef, useState } from 'react'
import type { SatelliteState } from '@/domain/types'
import { createGlobeView } from '@/scene/GlobeView'
import { createSkyDome } from '@/scene/SkyDome'
import { Button } from '@/components/ui/button'

type Props = {
  states: SatelliteState[]
  onPick: (norad: number) => void
}

export function DesktopView({ states, onPick }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const skyRef = useRef<ReturnType<typeof createSkyDome> | null>(null)
  const globeRef = useRef<ReturnType<typeof createGlobeView> | null>(null)
  const statesRef = useRef(states)
  const modeRef = useRef<'sky' | 'globe'>('sky')
  const viewRef = useRef({ yaw: 0, pitch: 15 })
  const [mode, setMode] = useState<'sky' | 'globe'>('sky')
  const [yaw, setYaw] = useState(0)
  const [pitch, setPitch] = useState(15)
  const drag = useRef<{ x: number; y: number } | null>(null)

  statesRef.current = states
  modeRef.current = mode
  viewRef.current = { yaw, pitch }

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const w = mount.clientWidth
    const h = mount.clientHeight
    const sky = createSkyDome(w, h)
    const globe = createGlobeView(w, h)
    skyRef.current = sky
    globeRef.current = globe
    mount.insertBefore(sky.dom, mount.firstChild)
    mount.insertBefore(globe.dom, mount.firstChild?.nextSibling ?? null)
    sky.dom.className = 'desktop-canvas'
    globe.dom.className = 'desktop-canvas'
    globe.dom.style.display = 'none'

    const onResize = () => {
      const nw = mount.clientWidth
      const nh = mount.clientHeight
      sky.resize(nw, nh)
      globe.resize(nw, nh)
    }
    window.addEventListener('resize', onResize)

    let raf = 0
    const loop = () => {
      const m = modeRef.current
      const st = statesRef.current
      const v = viewRef.current
      if (m === 'sky') sky.render(st, v.yaw, v.pitch)
      else globe.render(st)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      sky.dispose()
      globe.dispose()
      sky.dom.remove()
      globe.dom.remove()
    }
  }, [])

  useEffect(() => {
    const sky = skyRef.current
    const globe = globeRef.current
    if (!sky || !globe) return
    sky.dom.style.display = mode === 'sky' ? 'block' : 'none'
    globe.dom.style.display = mode === 'globe' ? 'block' : 'none'
  }, [mode])

  return (
    <div
      className="desktop-shell"
      ref={mountRef}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('.desktop-toolbar')) return
        drag.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerMove={(e) => {
        if (!drag.current || mode !== 'sky') return
        setYaw((y) => y - (e.clientX - drag.current!.x) * 0.2)
        setPitch((p) => Math.max(-10, Math.min(85, p + (e.clientY - drag.current!.y) * 0.15)))
        drag.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('.desktop-toolbar')) return
        if (drag.current) return
        const top = states.filter((s) => s.elevation > 10).sort((a, b) => b.elevation - a.elevation)[0]
        if (top) onPick(top.norad)
      }}
    >
      <div className="desktop-toolbar" onClick={(e) => e.stopPropagation()}>
        <Button variant={mode === 'sky' ? 'default' : 'outline'} size="sm" onClick={() => setMode('sky')}>
          Sky dome
        </Button>
        <Button variant={mode === 'globe' ? 'default' : 'outline'} size="sm" onClick={() => setMode('globe')}>
          3D globe
        </Button>
        <span className="desktop-hint">Drag to look around</span>
      </div>
    </div>
  )
}