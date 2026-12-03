import test from 'node:test';
import assert from 'node:assert/strict';
import { progressionClass, progressionSelection, progressionOptions, progressionChanges, withProgressionClass } from '../ui/components/progression.js';
import { readDossier, withDossier } from '../ui/components/character.js';
import { readFileSync } from 'node:fs';

const agent = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
const catalog = { classes: [{ id: 'combatente', name: 'Combatente' }], abilities: [
  { id: 'power', rules: { classes: ['combatente'], type: 'power', minNex: 15 } },
  { id: 'high', rules: { classes: ['combatente'], type: 'power', minNex: 60 } },
  { id: 'other-class', rules: { classes: ['ocultista'], type: 'power', minNex: 15 } },
  { id: 'main-track', rules: { classes: ['combatente'], type: 'track', track: 'Guerreiro', minNex: 10 } },
  { id: 'other-track', rules: { classes: ['combatente'], type: 'track', track: 'Aniquilador', minNex: 10 } },
  { id: 'advanced-track', rules: { classes: ['combatente'], type: 'track', track: 'Aniquilador', minNex: 40 } },
] };

test('prévia calcula os ganhos combinados e a reversão de nível e NEX', () => {
  assert.deepEqual(progressionChanges(3, 20, 1, 5), { life: 16, defense: 2, sanity: 9, armor: 3.5 });
  assert.deepEqual(progressionChanges(1, 5, 3, 20), { life: -16, defense: -2, sanity: -9, armor: -3.5 });
  assert.deepEqual(progressionChanges(1, 100, 1, 99), { life: 0, defense: 0, sanity: 0, armor: 0 });
  for (const nex of ['', 7, 99, 105, -5]) assert.equal(progressionChanges(1, nex, 1, 5), null);
});

test('poderes respeitam classe e marco; Versatilidade oferece somente o primeiro poder de outra trilha', () => {
  assert.deepEqual(progressionOptions(catalog, 'combatente', 15, 'Guerreiro').map(({ id }) => id), ['power']);
  assert.deepEqual(progressionOptions(catalog, 'combatente', 50, 'Guerreiro').map(({ id }) => id), ['power', 'other-track']);
  assert.deepEqual(progressionOptions(catalog, 'combatente', 60, 'Guerreiro').map(({ id }) => id), ['power', 'high']);
});

test('classes personalizadas não ativam progressão automática e escolhas permanecem ao baixar NEX', () => {
  const data = structuredClone(agent); data.class = 'Combatente';
  assert.equal(progressionClass(data, catalog), 'combatente');
  const selected = { classId: 'combatente', track: 'Guerreiro', powers: [{ nex: 15, templateId: 'power' }] };
  assert.deepEqual(progressionSelection(data, { nex: 5, classProgression: selected }, catalog), selected);
  data.habilities.extras.dossier = { classPreset: null };
  assert.equal(progressionClass(data, catalog), null);
  data.class = 'Classe da campanha';
  assert.equal(progressionClass(data, catalog), null);
});

test('Adições futuras não reaparecem nem são reenviadas no dossiê', () => {
  const data = structuredClone(agent);
  data.habilities.extras.dossier = { futureNotes: 'Campo antigo', custom: 'Preservar' };
  const sheet = readDossier(data);
  assert.equal(Object.hasOwn(sheet, 'futureNotes'), false);
  const saved = withDossier(data, sheet);
  assert.equal(saved.habilities.extras.dossier.futureNotes, undefined);
  assert.equal(saved.habilities.extras.dossier.custom, 'Preservar');
});

test('NEX legado de 99% aparece como 100% para manter o passo de 5%', () => {
  const data = structuredClone(agent);
  data.habilities.extras.dossier = { nex: 99 };
  assert.equal(readDossier(data).nex, 100);
});

test('troca de classe persiste a distinção entre personalizada e predefinida ao salvar a ficha', () => {
  const data = structuredClone(agent);
  data.habilities.extras.dossier = { classPreset: null };
  const draft = { data, sheet: readDossier(data) };
  const predefined = withProgressionClass(draft, 'combatente', catalog);
  const saved = withDossier(predefined.data, predefined.sheet);
  assert.equal(saved.class, 'Combatente');
  assert.equal(progressionClass(saved, catalog), 'combatente');
  const custom = withProgressionClass(predefined, 'custom', catalog);
  custom.data.class = 'Minha classe';
  const customSaved = withDossier(custom.data, custom.sheet);
  assert.equal(progressionClass(customSaved, catalog), null);
  assert.equal(customSaved.class, 'Minha classe');
  assert.equal(draft.data.class, agent.class);
});
