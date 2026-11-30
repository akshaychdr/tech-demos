import { useEffect, useState } from 'react'
import { ChevronUp } from 'lucide-react'
import type { PassEvent } from '@/domain/types'
import { formatCountdown } from '@/domain/passes'

type Props = {
  passes: PassEvent[]
}

export function PassList({ passes }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  if (!passes.length) return null
  const next = passes[0]!

  return (
    <section className={`pass-sheet ${expanded ? 'pass-sheet--open' : ''}`}>
      <button type="button" className="pass-sheet-head" onClick={() => setExpanded((e) => !e)}>
        <div className="pass-sheet-primary">
          <span className="pass-kicker">Next pass</span>
          <span className="pass-name">{next.name}</span>
        </div>
        <span className="pass-eta">in {formatCountdown(next.aos, now)}</span>
        <ChevronUp className={`pass-chev ${expanded ? 'pass-chev--open' : ''}`} strokeWidth={1.5} />
      </button>
      {expanded ? (
        <ol className="pass-sheet-list">
          {passes.map((p) => (
            <li key={`${p.norad}-${p.aos.toISOString()}`}>
              <span className="pass-name">{p.name}</span>
              <span className="pass-eta">in {formatCountdown(p.aos, now)}</span>
              <span className="pass-meta">
                Max {p.maxEl.toFixed(0)}° · {p.aos.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="pass-sheet-mini">
          Max {next.maxEl.toFixed(0)}° · {next.aos.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      )}
    </section>
  )
}