import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moneyTypeFromForm, parseMoneyAmount, withMoneyBalance } from '../ui/components/money.js';
import { readDossier, withDossier } from '../ui/components/character.js';

const template = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
const id = 'c'.repeat(24);

test('formulário de tipos requer nome e omite descrição vazia', () => {
  const form = new FormData();
  assert.throws(() => moneyTypeFromForm(form));
  form.set('name', ' Créditos ');
  assert.deepEqual(moneyTypeFromForm(form), { name: 'Créditos' });
  form.set('desc', ' Moeda das torres ');
  assert.deepEqual(moneyTypeFromForm(form), { name: 'Créditos', desc: 'Moeda das torres' });
});

test('quantias aceitam zero e frações e rejeitam entradas inválidas', () => {
  assert.equal(parseMoneyAmount('0'), 0);
  assert.equal(parseMoneyAmount(' 2.5 '), 2.5);
  for (const value of ['', ' ', -1, 'Infinity', '2d6', null, Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => parseMoneyAmount(value));
});

test('rascunho adiciona, edita e remove quantias sem alterar outra ficha ou seus demais dados', () => {
  const before = structuredClone(template), other = structuredClone(template);
  const added = withMoneyBalance(template, { id, amount: 10 });
  const edited = withMoneyBalance(added, { id, amount: 0 });
  assert.deepEqual(edited.habilities.money, [id]);
  assert.equal(edited.habilities['money-balances'][id], 0);
  assert.deepEqual(template, before);
  assert.deepEqual(other, before);
  const customized = withDossier(edited, readDossier(edited));
  assert.equal(customized.habilities['money-balances'][id], 0);
  assert.deepEqual(customized.caractheristics, before.caractheristics);
  assert.deepEqual(customized.habilities['atained-objects'], before.habilities['atained-objects']);
  const removed = withMoneyBalance(customized, { id, remove: true });
  assert.deepEqual(removed.habilities.money, []);
  assert.deepEqual(removed.habilities['money-balances'], {});
});

test('fichas antigas mantêm vínculos sem inventar quantidade e não permitem tipos repetidos ou excesso', () => {
  const legacy = structuredClone(template);
  legacy.habilities.money = [id];
  assert.equal(legacy.habilities['money-balances'], undefined);
  const updated = withMoneyBalance(legacy, { id, amount: 5 });
  assert.deepEqual(updated.habilities.money, [id]);
  assert.equal(updated.habilities['money-balances'][id], 5);
  assert.throws(() => withMoneyBalance(legacy, { id: 'invalid', amount: 1 }));
  legacy.habilities.money = Array.from({ length: 500 }, (_, index) => index.toString(16).padStart(24, '0'));
  assert.throws(() => withMoneyBalance(legacy, { id, amount: 1 }));
});
