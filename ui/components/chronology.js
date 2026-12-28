export function dateRange(row) {
  const t = row.timeline;
  if (t.invalid) return 'Intervalo a revisar';
  if (!t.hasDate) return t.startLabel || t.endLabel || 'Data ainda não conhecida';
  if (t.openStart) return `Início não conhecido — até ${t.endLabel}`;
  if (t.endPresent) return `${t.startLabel} — até o presente`;
  if (t.endLabel) return `${t.startLabel || 'Início não conhecido'} — ${t.endLabel}`;
  return row.data.kind === 'period' ? `${t.startLabel} — fim não informado` : t.startLabel;
}
export function timelineScale(items) {
  const years = items.flatMap((r) => [r.timeline.startYear, r.timeline.endYear]).filter((v) => v !== null && Number.isFinite(v));
  if (!years.length) return { min: 0, max: 1 };
  const min = Math.min(...years), max = Math.max(...years);
  return min === max ? { min: min - 1, max: max + 1 } : { min, max };
}
export function timelinePosition(row, scale) {
  const percent = (year) => 4 + 92 * (year - scale.min) / (scale.max - scale.min);
  const t = row.timeline, start = t.startYear === null ? 0 : percent(t.startYear);
  const end = t.endYear !== null ? percent(t.endYear) : t.openEnd ? 100 : start;
  return { left: Math.max(0, Math.min(100, start)), width: Math.max(0, Math.min(100 - start, end - start)) };
}
// Lanes only separate overlapping labels. Every item keeps the same horizontal year scale.
export function chronogramLayout(items, width) {
  const scale = timelineScale(items), periodEnds = [], eventEnds = [];
  const ordered = items.filter((row) => row.timeline.hasDate).toSorted((a, b) => a.timeline.orderYear - b.timeline.orderYear || a._id.localeCompare(b._id));
  function laneFor(ends, left, right) {
    let lane = ends.findIndex((end) => end + 16 <= left);
    if (lane === -1) lane = ends.length;
    ends[lane] = right;
    return lane;
  }
  const periods = [], events = [];
  for (const row of ordered) {
    const p = timelinePosition(row, scale), x = p.left * width / 100;
    if (row.data.kind === 'period') {
      const labelWidth = 220;
      const lane = laneFor(periodEnds, x, x + Math.max(p.width * width / 100, labelWidth));
      periods.push({ row, ...p, lane, labelWidth });
    } else {
      // Events remain points, even when their full date description includes an interval.
      const point = row.timeline.startYear === null ? { ...row, timeline: { ...row.timeline, startYear: row.timeline.endYear } } : row;
      const left = timelinePosition(point, scale).left, center = left * width / 100;
      const lane = laneFor(eventEnds, center - 110, center + 110);
      events.push({ row, left, lane });
    }
  }
  return { scale, periods, events, axisTop: 60 + periodEnds.length * 76, eventLanes: eventEnds.length };
}
