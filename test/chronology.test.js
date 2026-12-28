import test from 'node:test';
import assert from 'node:assert/strict';
import { chronogramLayout, dateRange, timelinePosition, timelineScale } from '../ui/components/chronology.js';
const row = (id, kind, startYear, endYear, extra = {}) => ({ _id: id, data: { kind, worldId: 'world' }, timeline: { hasDate: startYear !== null || endYear !== null, orderYear: startYear ?? endYear ?? 0, startYear, endYear, startLabel: startYear === null ? '' : String(startYear), endLabel: endYear === null ? '' : String(endYear), ...extra } });
test('escala e intervalos preservam começo desconhecido, presente narrativo e ano zero', () => {
  const items = [row('a', 'period', null, 0, { openStart: true }), row('b', 'period', 10, 20), row('c', 'event', 30, null)];
  const scale = timelineScale(items); assert.deepEqual(scale, { min: 0, max: 30 });
  const before = timelinePosition(items[0], scale); assert.equal(before.left, 0); assert.ok(before.width > 0);
  const finite = timelinePosition(items[1], scale); assert.ok(finite.width > before.width);
  const present = row('d', 'period', 20, null, { endPresent: true, openEnd: true, endLabel: 'hoje' });
  assert.equal(dateRange(present), '20 — até o presente'); assert.ok(timelinePosition(present, scale).width > 0);
  assert.equal(dateRange(items[0]), 'Início não conhecido — até 0');
});
test('registros sem data não usam a data de criação para posicionamento', () => {
  const unknown = row('c', 'event', null, null);
  unknown.data.fictionalCreationDate = '500';
  assert.equal(dateRange(unknown), 'Data ainda não conhecida');
  assert.equal(chronogramLayout([unknown], 1200).events.length, 0);
});

test('um único eixo combina intervalos e pontos sem transformar acontecimentos duradouros em períodos', () => {
  const period = row('era', 'period', 0, 100);
  const event = row('marco', 'event', 25, 30);
  const sameYear = row('outro-marco', 'event', 25, null);
  const unknown = row('sem-data', 'event', null, null);
  const layout = chronogramLayout([period, event, sameYear, unknown], 1200);
  assert.equal(layout.periods.length, 1);
  assert.equal(layout.events.length, 2);
  assert.deepEqual(layout.scale, { min: 0, max: 100 });
  assert.equal(layout.events[0].left, 27);
  assert.equal(layout.events[0].left, layout.events[1].left);
  assert.notEqual(layout.events[0].lane, layout.events[1].lane);
  assert.ok(layout.periods[0].left < layout.events[0].left);
  assert.ok(layout.periods[0].left + layout.periods[0].width > layout.events[0].left);
});
test('sobreposição de períodos preserva intervalos e separa legendas na mesma escala', () => {
  const items = [row('a', 'period', 0, 100), row('b', 'period', 10, 20), row('c', 'period', 90, null, { openEnd: true })];
  const { periods } = chronogramLayout(items, 1200);
  assert.notEqual(periods[0].lane, periods[1].lane);
  assert.equal(periods[0].left, 4);
  assert.equal(periods[0].width, 92);
  assert.equal(periods[2].left + periods[2].width, 100);
  const noStart = chronogramLayout([row('event', 'event', null, 10, { openStart: true }), row('era', 'period', 0, 20)], 1200);
  assert.equal(noStart.events[0].left, 50);
});
