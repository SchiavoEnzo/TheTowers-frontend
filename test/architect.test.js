import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsFromForm, mergeEvents, modeNames } from '../ui/components/architect.js';
test('modalidade solo limita a uma vaga e cânone inicia vazio', () => {
  const values = { mode: 'solo', maxPlayers: '7', roundMinutes: '60', difficulty: '2', tier: 'economy', absentPolicy: 'wait', setting: 'Uma torre', style: 'Mistério', monthlyBudgetUsd: '3' };
  const parsed = settingsFromForm({ get: (key) => values[key] });
  assert.equal(parsed.maxPlayers, 1); assert.equal(parsed.canon, ''); assert.equal(parsed.roundSeconds, 3600);
  assert.equal(Object.keys(modeNames).length, 3);
});
test('paginação do histórico preserva ordem e evita duplicatas', () => {
  const result = mergeEvents([{ _id: '02', text: 'antigo' }, { _id: '01' }], [{ _id: '02', text: 'atual' }, { _id: '03' }]);
  assert.deepEqual(result.map(({ _id }) => _id), ['01', '02', '03']); assert.equal(result[1].text, 'atual');
});
