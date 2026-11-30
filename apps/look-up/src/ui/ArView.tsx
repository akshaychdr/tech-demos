import { useEffect, useRef, useState } from 'react'
import type { Calibration, SatelliteState } from '@/domain/types'
import { createArOverlay } from '@/scene/ArOverlay'
import { isSimMode } from '@/sensors/sim'
import { SkyLabels } from '@/ui/SkyLabels'

type Props = {
  states: SatelliteState[]
  heading: number
  pitch: number
  cal: Calibration
  selected: number | null
  onPick: (norad: number) => void
}

export function ArView({ states, heading, pitch, cal, selected, onPick }: Props) {
  const shellRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<ReturnType<typeof createArOverlay> | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [aspect, setAspect] = useState(9 / 16)

  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return
    const w = shell.clientWidth
    const h = shell.clientHeight
    setAspect(w / h || 9 / 16)
    const overlay = createArOverlay(w, h, cal.fovVerticalDeg)
    overlayRef.current = overlay
    shell.appendChild(overlay.dom)
    overlay.dom.className = 'ar-overlay-canvas'
    overlay.dom.style.pointerEvents = 'none'

    const ro = new ResizeObserver(() => {
      const nw = shell.clientWidth
      const nh = shell.clientHeight
      setAspect(nw / nh || 9 / 16)
    })
    ro.observe(shell)

    return () => {
      ro.disconnect()
      overlay.dispose()
      overlay.dom.remove()
    }
  }, [])

  useEffect(() => {
    overlayRef.current?.setFov(cal.fovVerticalDeg)
  }, [cal.fovVerticalDeg])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const sim = isSimMode()
    if (sim) {
      video.style.display = 'none'
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        video.srcObject = stream
        await video.play()
      } catch {
        /* gradient fallback */
      }
    })()
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  useEffect(() => {
    const shell = shellRef.current
    const overlay = overlayRef.current
    if (!shell || !overlay) return
    let raf = 0
    const loop = () => {
      overlay.resize(shell.clientWidth, shell.clientHeight)
      overlay.setOrientation(heading, pitch)
      overlay.render(states, selected)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [states, heading, pitch, selected])

  return (
    <div className={`ar-shell ${isSimMode() ? 'ar-sim-sky' : ''}`} ref={shellRef}>
      <video ref={videoRef} className="ar-video" playsInline muted autoPlay />
      <SkyLabels
        states={states}
        heading={heading}
        pitch={pitch}
        cal={cal}
        aspect={aspect}
        selected={selected}
        onPick={onPick}
      />
      <button
        type="button"
        className="ar-hit"
        aria-label="Select satellite"
        onClick={() => {
          const top = states.filter((s) => s.elevation > 5).sort((a, b) => b.elevation - a.elevation)[0]
          if (top) onPick(top.norad)
        }}
      />
    </div>
  )
}