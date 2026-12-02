import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ritualFromForm, readRitual } from '../ui/components/ritual.js';
import { readDossier, withDossier } from '../ui/components/character.js';

const fields = { elements: 'Fogo, Medo, Fogo, ', area: 'Esfera de 3 m', circle: '2', execution: 'Uma ação',
  range: '9 m', effect: 'Causa dano', resistances: 'Reflexos', baseDice: '2', maxFinalDice: '6' };
function form(values) {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}

test('formulário usa quantidades numéricas e múltiplos elementos sem duplicação', () => {
  assert.deepEqual(ritualFromForm(form(fields)), { ...fields, elements: ['Fogo', 'Medo'], circle: 2, baseDice: 2, maxFinalDice: 6 });
  for (const values of [{ baseDice: '2d6' }, { circle: '-1' }, { circle: '1.5' }, { maxFinalDice: '1' }, { maxFinalDice: 'Infinity' }]) {
    assert.throws(() => ritualFromForm(form({ ...fields, ...values })));
  }
});

test('rituais legados recebem campos vazios sem perder nome, descrição e propriedades próprias', () => {
  const legacy = { name: 'Antigo', description: 'Descrição', custom: true };
  const result = readRitual(legacy);
  assert.equal(result.name, legacy.name);
  assert.equal(result.description, legacy.description);
  assert.equal(result.custom, true);
  assert.deepEqual(result.elements, []);
  assert.equal(result.baseDice, 0);
  assert.equal(result.maxFinalDice, 0);
  assert.equal(result.effect, '');
  assert.equal(Object.hasOwn(legacy, 'circle'), false);
});

test('adição, edição e exclusão de rituais preservam a ficha e os demais registros', () => {
  const data = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
  data.habilities.extras.dossier = { rituals: [{ name: 'Antigo', description: 'Preservar' }], custom: true };
  const sheet = readDossier(data);
  sheet.rituals.push({ name: 'Novo', description: 'Descrição', ...ritualFromForm(form(fields)) });
  const added = withDossier(data, sheet);
  assert.deepEqual(readDossier(added).rituals, sheet.rituals);
  const editing = readDossier(added);
  editing.rituals[1] = { ...editing.rituals[1], effect: 'Efeito editado', maxFinalDice: 9 };
  const edited = withDossier(added, editing);
  assert.equal(readDossier(edited).rituals[1].maxFinalDice, 9);
  assert.equal(readDossier(edited).rituals[1].effect, 'Efeito editado');
  editing.rituals = editing.rituals.filter((_, index) => index !== 1);
  const removed = withDossier(edited, editing);
  assert.equal(readDossier(removed).rituals.length, 1);
  assert.equal(readDossier(removed).rituals[0].name, 'Antigo');
  assert.equal(removed.habilities.extras.dossier.custom, true);
  assert.deepEqual(removed.caractheristics, data.caractheristics);
});
