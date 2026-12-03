import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withAgentSelections } from '../ui/components/agent-creation.js';

const template = JSON.parse(readFileSync(new URL('../examples/agent.json', import.meta.url)));
function submit(entries) {
  const form = new FormData();
  for (const [key, value] of entries) form.append(key, value);
  return withAgentSelections(structuredClone(template), form);
}

test('envia origem, perícias do mestre, substituições e especialidades para validação no backend', () => {
  const agent = submit([
    ['class', 'especialista'], ['intellect', '2'], ['origin', 'amnesico'],
    ['origin-skill', 'science'], ['origin-skill', 'investigation'],
    ['additional-skill', 'art'], ['additional-skill', 'crime'],
    ['replacement-skill', 'medicine'], ['specialty', 'science'], ['specialty', 'investigation'],
  ]);
  assert.deepEqual(agent.originSelection, { id: 'amnesico', skills: ['science', 'investigation'], choices: {} });
  assert.deepEqual(agent.classSelection, { id: 'especialista', groupSkills: [], additionalSkills: ['art', 'crime'],
    replacementSkills: ['medicine'], specialties: ['science', 'investigation'] });
  assert.equal(agent.habilities.main.intelect, 2);
  assert.equal(agent.class, undefined);
  assert.equal(template.classSelection, undefined);
});

test('escolhas do poder preservam nome e descrição sem incorporar outros campos do formulário', () => {
  for (const [id, choices] of [
    ['engenheiro', { item: 'Lanterna' }], ['operario', { weapon: 'Marreta' }],
    ['cultista-arrependido', { paranormalPower: 'Poder escolhido', powerDescription: 'Descrição escolhida' }],
  ]) {
    const agent = submit([['class', 'custom'], ['custom-class', ' Investigador '], ['origin', id],
      ['name', 'Nome do agente'], ...Object.entries(choices).map(([key, value]) => ['origin-choice-' + key, value])]);
    assert.deepEqual(agent.originSelection, { id, skills: [], choices });
    assert.equal(agent.class, 'Investigador');
    assert.equal(agent.classSelection, undefined);
  }
});

test('origem personalizada mantém o cadastro manual junto a uma classe base', () => {
  const agent = submit([['class', 'ocultista'], ['intellect', '1'], ['class-skill', 'ocultism'], ['class-skill', 'force'],
    ['origin', 'custom'], ['custom-origin', ' Pesquisador de campo ']]);
  assert.equal(agent.caractheristics.origin, 'Pesquisador de campo');
  assert.equal(agent.originSelection, undefined);
  assert.deepEqual(agent.classSelection.groupSkills, ['ocultism', 'force']);
});
