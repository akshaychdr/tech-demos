import { useEffect, useState } from 'react'
import type { PassEvent } from '@/domain/types'
import { formatCountdown } from '@/domain/passes'

type Props = {
  passes: PassEvent[]
  title: string
}

export function PassList({ passes, title }: Props) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <section className="pass-panel">
      <h2>{title}</h2>
      <ol>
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
    </section>
  )
}