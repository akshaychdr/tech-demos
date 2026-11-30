import { SlidersHorizontal, X } from 'lucide-react'
import type { Calibration } from '@/domain/types'
import { Button } from '@/components/ui/button'

type Props = {
  open: boolean
  cal: Calibration
  onChange: (p: Partial<Calibration>) => void
  onClose: () => void
}

export function CalibrationSheet({ open, cal, onChange, onClose }: Props) {
  if (!open) return null
  return (
    <div className="cal-sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="cal-sheet"
        role="dialog"
        aria-label="Calibration"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cal-sheet-head">
          <SlidersHorizontal strokeWidth={1.5} />
          <h2>Calibrate sky</h2>
          <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </header>
        <p className="cal-sheet-lead">Point at the Moon or Sun, then adjust heading until labels line up.</p>
        <label className="cal-row">
          <span>Heading offset</span>
          <input
            type="range"
            min={-30}
            max={30}
            step={0.5}
            value={cal.headingOffsetDeg}
            onChange={(e) => onChange({ headingOffsetDeg: Number(e.target.value) })}
          />
          <span className="cal-val">{cal.headingOffsetDeg.toFixed(1)}°</span>
        </label>
        <label className="cal-row">
          <span>Camera FOV</span>
          <input
            type="range"
            min={50}
            max={75}
            step={0.5}
            value={cal.fovVerticalDeg}
            onChange={(e) => onChange({ fovVerticalDeg: Number(e.target.value) })}
          />
          <span className="cal-val">{cal.fovVerticalDeg.toFixed(0)}°</span>
        </label>
        <Button className="cal-done" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  )
}