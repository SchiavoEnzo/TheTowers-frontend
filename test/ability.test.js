import test from 'node:test';
import assert from 'node:assert/strict';
import { abilityFromForm, dossierAbility, readAbility } from '../ui/components/ability.js';

function form(overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ name: 'Hacker', desc: 'Invade sistemas.', type: 'power', minNex: '15',
    prerequisites: 'Treinado em Tecnologia', ...overrides })) data.set(key, value);
  data.append('class', 'especialista');
  return data;
}
test('habilidades públicas copiadas mantêm fonte, extras e progressão ao editar o Homebrew', () => {
  const previous = { name: 'Hacker', desc: 'Descrição original', category: 'ability', extras: {
    source: { type: 'book', page: 29 }, custom: { note: 'Preservar' },
    rules: { classes: ['especialista'], type: 'power', minNex: 15, nexMilestones: [15, 30], frequency: 'Original' },
  } };
  const saved = abilityFromForm(form({ name: ' Minha versão ', desc: ' Nova descrição ', peCost: '2 PE' }), previous);
  assert.equal(saved.name, 'Minha versão');
  assert.equal(saved.desc, 'Nova descrição');
  assert.equal(saved.category, 'ability');
  assert.deepEqual(saved.extras.source, previous.extras.source);
  assert.deepEqual(saved.extras.custom, previous.extras.custom);
  assert.deepEqual(saved.extras.rules.nexMilestones, [15, 30]);
  assert.equal(saved.extras.rules.frequency, undefined);
  assert.equal(saved.extras.rules.peCost, '2 PE');
  assert.equal(previous.name, 'Hacker');
});
test('formulário valida nome, descrição, NEX e classe sem converter entradas inválidas', () => {
  for (const overrides of [{ name: ' ' }, { desc: '' }, { minNex: '-1' }, { minNex: '100' },
    { minNex: '15.5' }, { minNex: 'abc' }, { type: 'invalido' }, { name: 'x'.repeat(8193) }])
    assert.throws(() => abilityFromForm(form(overrides)));
  const invalid = form(); invalid.append('class', 'invalida');
  assert.throws(() => abilityFromForm(invalid));
  const repeatable = abilityFromForm(form({ repeatable: 'on' }));
  assert.equal(repeatable.extras.rules.repeatable, true);
  assert.deepEqual(repeatable.extras.rules.classes, ['especialista']);
});
test('habilidades antigas ou com extras incompletos continuam legíveis', () => {
  assert.equal(readAbility({}).minNex, 0);
  assert.deepEqual(readAbility({ extras: { rules: { classes: ['especialista', 'invalida'], type: 'invalido', minNex: -1,
    prerequisites: 10, repeatable: 'true' } } }), {
    classes: ['especialista'], type: 'power', minNex: 0, repeatable: false, track: '', prerequisites: '',
    peCost: '', action: '', frequency: '', choices: '', element: '',
  });
});
test('a cópia para o dossiê mantém os campos do catálogo e a fonte do modelo público', () => {
  const data = abilityFromForm(form({ track: 'Técnico', peCost: '2 PE', action: 'Livre', frequency: 'Uma vez por cena',
    choices: 'Escolha um dispositivo', repeatable: 'on' }), { extras: { rules: { nexMilestones: [15, 30] } } });
  const source = { type: 'book', page: 29 };
  const entry = dossierAbility(data, source);
  assert.equal(entry.description, data.desc);
  assert.equal(entry.name, data.name);
  assert.equal(entry.category, 'ability');
  assert.deepEqual(entry.extras, { ...data.extras, source });
  entry.extras.rules.classes.push('ocultista');
  assert.deepEqual(data.extras.rules.classes, ['especialista']);
});
