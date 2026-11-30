import { Navigation, SlidersHorizontal } from 'lucide-react'
import type { SatelliteState } from '@/domain/types'
import { HIGHLIGHT_NORAD } from '@/domain/types'
import { wrapAzimuth } from '@/domain/orbit'
import { Button } from '@/components/ui/button'

type Props = {
  heading: number
  dataEpoch: string
  states: SatelliteState[]
  onOpenCal: () => void
}

export function Hud({ heading, dataEpoch, states, onOpenCal }: Props) {
  const iss = states.find((s) => s.norad === HIGHLIGHT_NORAD.ISS)
  const offScreen = iss && iss.elevation <= 0

  const epochShort = new Date(dataEpoch).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="hud-layer">
        <div className="hud-compass" style={{ ['--heading' as string]: `${heading}deg` }} aria-hidden>
          <Navigation className="hud-needle" strokeWidth={1.5} />
          <span className="hud-heading">{Math.round(wrapAzimuth(heading))}°</span>
        </div>

        <Button
          variant="outline"
          size="icon"
          className="hud-cal-btn"
          aria-label="Open calibration"
          onClick={onOpenCal}
        >
          <SlidersHorizontal strokeWidth={1.5} />
        </Button>

        {offScreen && iss ? (
          <div className="hud-iss-arrow" style={{ ['--bear' as string]: `${iss.azimuth}deg` }} aria-hidden>
            ISS →
          </div>
        ) : null}

      <footer className="hud-footer-chip">Data {epochShort}</footer>
    </div>
  )
}