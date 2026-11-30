import { Satellite, Shield, Compass, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = {
  onStart: () => void
  loading: boolean
  error: string | null
  sim: boolean
}

export function StartScreen({ onStart, loading, error, sim }: Props) {
  return (
    <div className="start-screen">
      <div className="start-aurora" aria-hidden />
      <header className="start-header">
        <Satellite className="start-logo" strokeWidth={1.25} />
        <p className="start-kicker">Live orbital radar</p>
        <h1>Look Up</h1>
        <p className="start-lead">
          Point at the sky. See satellites crossing overhead in real time — including the ISS — with a
          countdown to the next bright pass.
        </p>
      </header>

      <ul className="start-perms">
        <li>
          <Compass strokeWidth={1.5} />
          <span>Compass &amp; motion so labels lock to the real sky</span>
        </li>
        <li>
          <MapPin strokeWidth={1.5} />
          <span>Location to compute passes for where you stand</span>
        </li>
        <li>
          <Shield strokeWidth={1.5} />
          <span>Camera stays on-device; catalog is a static daily snapshot</span>
        </li>
      </ul>

      {error ? <p className="start-error">{error}</p> : null}
      {sim ? <p className="start-sim">Simulation mode — sensors and sky are emulated.</p> : null}

      <Button className="start-cta" size="lg" disabled={loading} onClick={onStart}>
        {loading ? 'Loading catalog…' : 'Start sky view'}
      </Button>

      <p className="start-foot">Nothing is uploaded. CelesTrak data is baked at build time.</p>
    </div>
  )
}