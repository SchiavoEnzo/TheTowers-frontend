import { chronogramLayout, dateRange } from './chronology.js';

export default function AriaChronogram({ items, zoom, selected, onSelect }) {
  const width = 1200 * zoom;
  const { scale, periods, events, axisTop, eventLanes } = chronogramLayout(items, width);
  const ticks = [...new Set(Array.from({ length: 7 }, (_, i) => Math.round(scale.min + (scale.max - scale.min) * i / 6)))];
  return <div className="aria-time-scroll" tabIndex={0} role="region" aria-label="Linha cronológica única; desloque horizontalmente para explorar os anos">
    <div className="aria-time-track" style={{ width, height: axisTop + 90 + eventLanes * 90, '--axis-top': `${axisTop}px` }}>
      <span className="aria-time-axis-title">PERÍODOS · INTERVALOS</span>
      <div className="aria-time-axis" aria-hidden="true">{ticks.map((year) => <span key={year} style={{ left: `${4 + 92 * (year - scale.min) / (scale.max - scale.min)}%` }}>{year}</span>)}</div>
      {periods.map(({ row, left, width: span, lane, labelWidth }) => <button key={row._id} type="button"
        aria-label={`${row.data.title}: ${dateRange(row)}`} aria-pressed={selected === row._id}
        className={`aria-time-period ${row.timeline.openStart ? 'open-start' : ''} ${row.timeline.openEnd ? 'open-end' : ''} ${row.timeline.approximate ? 'is-approximate' : ''}`}
        style={{ left: `${left}%`, width: `${span}%`, top: 42 + lane * 76 }} onClick={() => onSelect(row)}>
        <span className="aria-time-period-caption" style={{ width: labelWidth }}><strong>{row.data.title}</strong><small>{dateRange(row)}</small></span>
        <span className="aria-time-band" aria-hidden="true"><i>{row.timeline.openStart ? '←' : '│'}</i><i>{row.timeline.openEnd ? '→' : '│'}</i></span>
      </button>)}
      {events.map(({ row, left, lane }) => <button key={row._id} type="button"
        aria-label={`${row.data.title}: ${dateRange(row)}`} aria-pressed={selected === row._id}
        className="aria-time-event" style={{ left: `${left}%`, top: axisTop, '--event-offset': `${65 + lane * 90}px` }} onClick={() => onSelect(row)}>
        <span className="aria-time-dot" aria-hidden="true">◆</span><span className="aria-time-stem" aria-hidden="true" />
        <span className="aria-time-event-caption"><strong>{row.data.title}</strong><small>{dateRange(row)}</small></span>
      </button>)}
    </div>
  </div>;
}
