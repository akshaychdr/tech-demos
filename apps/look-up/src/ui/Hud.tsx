import { Navigation } from 'lucide-react'
import type { Calibration, SatelliteState } from '@/domain/types'
import { HIGHLIGHT_NORAD } from '@/domain/types'
import { wrapAzimuth } from '@/domain/orbit'

type Props = {
  heading: number
  dataEpoch: string
  cal: Calibration
  onCalChange: (c: Partial<Calibration>) => void
  states: SatelliteState[]
}

export function Hud({ heading, dataEpoch, cal, onCalChange, states }: Props) {
  const iss = states.find((s) => s.norad === HIGHLIGHT_NORAD.ISS && s.elevation > -5)
  const offScreen = iss && iss.elevation > 0 ? null : iss

  return (
    <div className="hud">
      <div className="hud-compass" style={{ ['--heading' as string]: `${heading}deg` }}>
        <Navigation className="hud-needle" strokeWidth={1.5} />
        <span className="hud-heading">{Math.round(wrapAzimuth(heading))}°</span>
      </div>
      <p className="hud-epoch">Data as of {new Date(dataEpoch).toLocaleString()}</p>
      <div className="hud-cal">
        <label>
          Heading offset
          <input
            type="range"
            min={-30}
            max={30}
            step={0.5}
            value={cal.headingOffsetDeg}
            onChange={(e) => onCalChange({ headingOffsetDeg: Number(e.target.value) })}
          />
        </label>
        <label>
          Camera FOV
          <input
            type="range"
            min={50}
            max={75}
            step={0.5}
            value={cal.fovVerticalDeg}
            onChange={(e) => onCalChange({ fovVerticalDeg: Number(e.target.value) })}
          />
        </label>
      </div>
      {offScreen && iss ? (
        <div className="hud-iss-arrow" style={{ ['--bear' as string]: `${iss.azimuth}deg` }}>
          ISS →
        </div>
      ) : null}
    </div>
  )
}