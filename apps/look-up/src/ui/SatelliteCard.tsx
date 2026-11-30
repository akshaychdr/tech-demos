import { X } from 'lucide-react'
import type { SatelliteState } from '@/domain/types'
import { classifyOrbit } from '@/domain/orbit'
import { Button } from '@/components/ui/button'

type Props = {
  sat: SatelliteState
  onClose: () => void
}

export function SatelliteCard({ sat, onClose }: Props) {
  return (
    <div className="sat-card" role="dialog" aria-label={sat.name}>
      <Button variant="ghost" size="icon" className="sat-close" onClick={onClose} aria-label="Close">
        <X />
      </Button>
      <h3>{sat.name}</h3>
      <dl>
        <div>
          <dt>NORAD</dt>
          <dd>{sat.norad}</dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{sat.altKm.toFixed(0)} km</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{sat.speedKms.toFixed(2)} km/s</dd>
        </div>
        <div>
          <dt>Az / El</dt>
          <dd>
            {sat.azimuth.toFixed(1)}° / {sat.elevation.toFixed(1)}°
          </dd>
        </div>
        <div>
          <dt>Orbit</dt>
          <dd>{classifyOrbit(sat.altKm)}</dd>
        </div>
        {sat.launchYear ? (
          <div>
            <dt>Launch</dt>
            <dd>{sat.launchYear}</dd>
          </div>
        ) : null}
        <div>
          <dt>Visibility</dt>
          <dd>{sat.visible ? 'Sunlit & above horizon' : sat.sunlit ? 'Above horizon' : 'Below horizon / shadow'}</dd>
        </div>
      </dl>
    </div>
  )
}