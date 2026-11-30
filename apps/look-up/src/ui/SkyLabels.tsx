import { useMemo } from 'react'
import type { Calibration, SatelliteState } from '@/domain/types'
import { layoutLabels } from '@/domain/labelLayout'

type Props = {
  states: SatelliteState[]
  heading: number
  pitch: number
  cal: Calibration
  aspect: number
  selected: number | null
  onPick: (norad: number) => void
}

export function SkyLabels({ states, heading, pitch, cal, aspect, selected, onPick }: Props) {
  const labels = useMemo(
    () => layoutLabels(states, heading, pitch, cal.fovVerticalDeg, aspect, selected),
    [states, heading, pitch, cal.fovVerticalDeg, aspect, selected],
  )

  return (
    <div className="sky-labels" aria-hidden>
      {labels.map((l) => (
        <button
          key={l.id}
          type="button"
          className="sky-label"
          style={
            {
              left: `${l.x * 100}%`,
              top: `${l.y * 100}%`,
              opacity: l.opacity,
              '--pri': l.priority,
            } as React.CSSProperties
          }
          onClick={() => onPick(l.norad)}
        >
          {l.text}
        </button>
      ))}
    </div>
  )
}