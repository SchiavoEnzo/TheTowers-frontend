import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { objectFromForm, inventoryEntryFromForm, inventoryLoad, rankCategory, readObject } from '../ui/components/object.js';
import { readDossier, withDossier } from '../ui/components/character.js';

const values = {
  category: 'VII', weight: '1.5',
  'caractheristics.name': 'Lanterna', 'caractheristics.desc': 'Ilumina o caminho', 'caractheristics.age': '2 anos',
  'caractheristics.formation': 'Metal', 'caractheristics.origin': 'Torre', 'caractheristics.personality': 'Instável',
  'caractheristics.history': 'Encontrada nas ruínas', 'atributes.status': 'Intacta', 'atributes.level': '0',
  'atributes.dp': '-1', 'atributes.sanity': '2.5', 'atributes.pv': '10', 'atributes.damage.physical': '0',
  'atributes.damage.mental': '2', 'atributes.damage.ethereal': '3', 'atributes.damage.type': 'Luz',
  'atributes.damage.desc': 'Dano da luz', 'atributes.benefits.desc': 'Iluminação', 'atributes.benefits.status': 'Ativo',
};
function form(overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...values, ...overrides })) data.set(key, value);
  return data;
}

test('formulário envia o modelo base completo, preservando zero, negativos e frações', () => {
  const data = objectFromForm(form());
  assert.equal(data.caractheristics.name, 'Lanterna');
  assert.equal(data.caractheristics.formation, 'Metal');
  assert.equal(data.category, 'VII');
  assert.equal(data.weight, 1.5);
  assert.equal(data.atributes.level, 0);
  assert.equal(data.atributes.dp, -1);
  assert.equal(data.atributes.sanity, 2.5);
  assert.deepEqual(data.atributes.damage, { physical: 0, mental: 2, ethereal: 3, type: 'Luz', desc: 'Dano da luz' });
  assert.deepEqual(data.atributes.benefits, { desc: 'Iluminação', status: 'Ativo' });
  assert.throws(() => objectFromForm(form({ 'caractheristics.name': ' ' })));
  assert.throws(() => objectFromForm(form({ 'atributes.benefits.status': '' })));
  assert.throws(() => objectFromForm(form({ 'atributes.damage.physical': '2d6' })));
  assert.throws(() => objectFromForm(form({ 'atributes.dp': 'Infinity' })));
  assert.throws(() => objectFromForm(form({ category: 'VIII' })));
  assert.throws(() => objectFromForm(form({ weight: '' })));
  assert.throws(() => objectFromForm(form({ weight: '-1' })));
});

test('carga soma objetos da ficha e do catálogo e distingue pesos desconhecidos', () => {
  assert.deepEqual(inventoryLoad(4, [{ weight: 1.5 }], [{ data: { weight: 3 } }]),
    { weight: 4.5, remaining: -0.5, incomplete: false });
  assert.deepEqual(inventoryLoad(4, [{ name: 'Antigo' }], [undefined]),
    { weight: 0, remaining: 4, incomplete: true });
  assert.equal(inventoryLoad(0.3, [{ weight: 0.1 }, { weight: 0.2 }], []).remaining, 0);
  assert.equal(inventoryLoad(undefined, [], []).remaining, null);
  assert.equal(rankCategory('Oficial de Operações'), 'IV');
  assert.equal(rankCategory('Recruta'), 'I');
  assert.equal(rankCategory(undefined), undefined);
});

test('campos opcionais vazios são removidos e não viram zero ou strings inválidas', () => {
  const overrides = Object.fromEntries(Object.keys(values).filter((key) => key.startsWith('atributes.damage.')).map((key) => [key, '']));
  const data = objectFromForm(form({ ...overrides, 'atributes.level': '', 'caractheristics.history': ' ' }));
  assert.equal(Object.hasOwn(data.atributes, 'damage'), false);
  assert.equal(Object.hasOwn(data.atributes, 'level'), false);
  assert.equal(Object.hasOwn(data.caractheristics, 'history'), false);
});

test('objetos antigos e completos do inventário mantêm dados ao adicionar, editar e excluir', () => {
  const data = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
  data.habilities.extras.dossier = { inventory: [{ name: 'Antigo', description: 'Preservar', custom: true }], custom: true };
  data.habilities['atained-objects'] = ['c'.repeat(24)];
  const sheet = readDossier(data);
  assert.equal(readObject(sheet.inventory[0]).caractheristics.desc, 'Preservar');
  assert.equal(Object.hasOwn(sheet.inventory[0], 'atributes'), false);
  sheet.inventory.push(inventoryEntryFromForm(form(), { custom: 'preservar' }));
  let saved = withDossier(data, sheet);
  assert.deepEqual(readDossier(saved).inventory, sheet.inventory);
  sheet.inventory[1] = inventoryEntryFromForm(form({ 'caractheristics.name': 'Editado', 'atributes.pv': '0' }), sheet.inventory[1]);
  saved = withDossier(saved, sheet);
  assert.equal(readDossier(saved).inventory[1].name, 'Editado');
  assert.equal(readDossier(saved).inventory[1].atributes.pv, 0);
  assert.equal(readDossier(saved).inventory[1].custom, 'preservar');
  sheet.inventory = sheet.inventory.filter((_, index) => index !== 1);
  saved = withDossier(saved, sheet);
  assert.equal(readDossier(saved).inventory.length, 1);
  assert.equal(readDossier(saved).inventory[0].custom, true);
  assert.deepEqual(saved.habilities['atained-objects'], data.habilities['atained-objects']);
  assert.deepEqual(saved.caractheristics, data.caractheristics);
});

test('objetos estruturados sem aliases legados usam a identificação do modelo', () => {
  const data = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
  data.habilities.extras.dossier = { inventory: [objectFromForm(form())] };
  const sheet = readDossier(data);
  assert.equal(sheet.inventory[0].name, 'Lanterna');
  assert.equal(sheet.inventory[0].description, 'Ilumina o caminho');
});
