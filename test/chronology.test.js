import test from 'node:test';
import assert from 'node:assert/strict';
import { chronologicalGroups, dateRange, timelinePosition, timelineScale } from '../ui/components/chronology.js';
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
test('mundos são separados e registros sem data não usam a data de criação para posicionamento', () => {
  const unknown = row('c', 'event', null, null), other = row('d', 'period', 1, 2); other.data.worldId = 'other';
  const groups = chronologicalGroups([row('a', 'event', 10, null), unknown, row('b', 'period', 2, 3), other], [{ _id: 'world', data: { title: 'Mundo de teste' } }]);
  assert.equal(groups.length, 2); assert.deepEqual(groups[0].items.map((r) => r._id), ['b', 'a', 'c']);
  assert.equal(dateRange(unknown), 'Data ainda não conhecida');
});
