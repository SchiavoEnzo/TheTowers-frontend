import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withInitialResources } from '../ui/components/agent-creation.js';
import { withDossier, readDossier } from '../ui/components/character.js';
import { promoneChance, naturalBonuses, pendingPromoneMilestones, superProgressionPreview } from '../ui/components/super-ability.js';

const template = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
test('criação envia a facilidade e inicia ambos os valores de promone em zero', () => {
  for (const affinity of ['inteligence', 'wisdom']) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ level: 1, pv: 30, sanity: 20, defense: 8, ammo: 12,
      'super-ability-affinity': affinity })) form.set(key, String(value));
    const data = withInitialResources(structuredClone(template), form);
    assert.equal(data.habilities['super-ability-affinity'], affinity);
    assert.equal(data.atributes['promone-field'], 0);
    assert.equal(data.atributes['promone-capacity'], 0);
    const saved = withDossier(data, readDossier(data));
    assert.equal(saved.habilities['super-ability-affinity'], affinity);
    assert.equal(saved.atributes['promone-field'], 0);
    assert.equal(saved.atributes['promone-capacity'], 0);
  }
});

test('inteligência e sabedoria favorecem respectivamente campo e capacidade', () => {
  assert.equal(promoneChance('field', 'inteligence'), 60);
  assert.equal(promoneChance('capacity', 'inteligence'), 25);
  assert.equal(promoneChance('field', 'wisdom'), 25);
  assert.equal(promoneChance('capacity', 'wisdom'), 60);
  assert.equal(promoneChance('none', 'wisdom'), 0);
  assert.equal(promoneChance('field', undefined), 0);
});

test('marcos pendentes ignoram apostas já resolvidas inclusive ao reduzir e restaurar NEX', () => {
  const data = structuredClone(template);
  data.habilities.extras.dossier = { nex: 10, superProgression: { baselineNex: 5, rolls: [
    { nex: 10, target: 'none', fieldGain: 0, capacityGain: 0 },
  ] } };
  assert.deepEqual(pendingPromoneMilestones(data, 20), [15, 20]);
  assert.deepEqual(pendingPromoneMilestones(data, 5), []);
  assert.deepEqual(pendingPromoneMilestones(data, 10), []);
  const legacy = structuredClone(template);
  legacy.habilities.extras.dossier = { nex: 50 };
  assert.deepEqual(pendingPromoneMilestones(legacy, 60), [55, 60]);
});

test('prévia soma ambas as naturais e combina bônus de 5 e 15 sem modificar a ficha', () => {
  const data = structuredClone(template);
  data.habilities.naturals.inteligence = 4;
  data.habilities.naturals.wisdom = 4;
  data.habilities.extras.dossier = { nex: 5, superProgression: { baselineNex: 5, rolls: [] } };
  const preview = superProgressionPreview(data, data, 60);
  assert.equal(preview.steps, 11);
  assert.equal(preview.naturals.inteligence, 15);
  assert.equal(preview.naturals.wisdom, 15);
  assert.equal(preview.intelect, 4);
  assert.equal(preview.willing, 4);
  assert.equal(data.habilities.naturals.inteligence, 4);
  assert.deepEqual(naturalBonuses({ inteligence: 15, wisdom: 15 }), { intelect: 4, willing: 4 });
});
