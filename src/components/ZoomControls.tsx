import { COARSE } from '../lib/pointer'
import { tr } from '../lib/i18n'
import type { PanZoom } from '../lib/zoom'

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** − / + / reset buttons for a pan-zoom box, with a hint for the gestures */
export function ZoomControls({ zoom, className }: { zoom: PanZoom; className?: string }) {
  const { s } = zoom.view
  const zoomed = s > 1.01
  return (
    <div className={className ? `zoombar ${className}` : 'zoombar'} role="group" aria-label={tr('Zoom', 'Zoom')}>
      <button type="button" className="zoombar__button" aria-label={tr('Zoom out', 'Diminuir zoom')} onClick={() => zoom.zoomBy(1 / 2)} disabled={!zoomed}>
        −
      </button>
      <span className="zoombar__level" aria-live="polite">
        {s < 10 ? s.toFixed(1) : Math.round(s)}×
      </span>
      <button type="button" className="zoombar__button" aria-label={tr('Zoom in', 'Aumentar zoom')} onClick={() => zoom.zoomBy(2)} disabled={s >= zoom.max - 0.01}>
        +
      </button>
      {zoomed ? (
        <button type="button" className="zoombar__reset" onClick={zoom.reset}>
          {tr('Reset', 'Redefinir')}
        </button>
      ) : (
        <span className="zoombar__hint">{COARSE ? tr('Pinch to zoom', 'Pince para dar zoom') : tr(`Pinch or ${mac ? '⌘' : 'Ctrl'}-scroll to zoom`, `Pince ou role com ${mac ? '⌘' : 'Ctrl'} para dar zoom`)}</span>
      )}
    </div>
  )
}
