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
  const end = t.endYear !== null ? percent(t.endYear) : t.openEnd ? Math.min(100, start + 6) : start;
  return { left: Math.max(0, Math.min(100, start)), width: Math.max(0, Math.min(100 - start, end - start)) };
}
export function chronologicalGroups(items, worlds) {
  const groups = new Map();
  for (const row of items) {
    const id = row.data.worldId || 'none';
    if (!groups.has(id)) groups.set(id, { id, title: worlds.find((w) => w._id === id)?.data.title || (id === 'none' ? 'Sem mundo definido' : 'Mundo relacionado'), items: [] });
    groups.get(id).items.push(row);
  }
  for (const group of groups.values()) group.items.sort((a, b) => Number(b.timeline.hasDate) - Number(a.timeline.hasDate)
    || a.timeline.orderYear - b.timeline.orderYear || a._id.localeCompare(b._id));
  return [...groups.values()];
}
