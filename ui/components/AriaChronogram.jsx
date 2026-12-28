import { dateRange, timelinePosition, timelineScale } from './chronology.js';

export default function AriaChronogram({ items, zoom, selected, onSelect }) {
  const scale = timelineScale(items), ticks = Array.from({ length: 6 }, (_, i) => Math.round(scale.min + (scale.max - scale.min) * i / 5));
  return <div className="aria-time-scroll" tabIndex={0} role="region" aria-label="Linha cronológica; desloque horizontalmente para explorar os anos">
    <div className="aria-time-grid" style={{ '--plot-width': `${900 * zoom}px` }}>
      <div className="aria-time-axis-title">Anos informados</div>
      <div className="aria-time-axis" aria-hidden="true">{[...new Set(ticks)].map((year) => <span key={year} style={{ left: `${4 + 92 * (year - scale.min) / (scale.max - scale.min)}%` }}>{year}</span>)}</div>
      {items.map((row) => {
        const t = row.timeline, p = timelinePosition(row, scale), isRange = row.data.kind === 'period' || t.endLabel;
        return <div className="aria-time-row" key={row._id}>
          <div className="aria-time-label"><small>{row.data.kind === 'period' ? 'Período histórico' : 'Acontecimento'}</small><button type="button" aria-pressed={selected === row._id} onClick={() => onSelect(row)}>{row.data.title}</button><span>{dateRange(row)}</span></div>
          <div className="aria-time-plot"><button type="button" aria-label={`${row.data.title}: ${dateRange(row)}`} aria-pressed={selected === row._id}
            className={`aria-time-mark ${isRange ? 'is-period' : 'is-event'} ${t.openStart ? 'open-start' : ''} ${t.openEnd ? 'open-end' : ''} ${t.approximate ? 'is-approximate' : ''}`}
            style={{ left: `${p.left}%`, width: isRange ? `${p.width}%` : undefined }} onClick={() => onSelect(row)}><span>{t.openStart ? '←' : t.openEnd ? '→' : isRange ? '↔' : '◆'}</span></button>
          </div>
        </div>;
      })}
    </div>
  </div>;
}
