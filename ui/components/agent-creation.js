import { resources, derivedResources, calculatedMaximum } from './character.js';

export function withInitialResources(agent, form) {
  for (const key of Object.keys(agent.atributes)) {
    if (!key.startsWith('current-')) agent.atributes[key] = Number(form.get(key));
  }
  for (const [key, [base]] of Object.entries(derivedResources)) {
    agent.atributes[key] = calculatedMaximum(key, agent.atributes[base]);
  }
  for (const [key] of resources) {
    agent.atributes['current-' + key] = key === 'ammo' ? 0 : agent.atributes[key];
  }
  agent.atributes['promone-field'] = 0;
  agent.atributes['promone-capacity'] = 0;
  const affinity = form.get('super-ability-affinity');
  if (affinity) agent.habilities['super-ability-affinity'] = affinity;
  return agent;
}

// Selection payloads are resolved and validated against the catalogs by the API.
export function withAgentSelections(agent, form) {
  const classId = form.get('class');
  if (classId === 'custom') {
    agent.class = String(form.get('custom-class') ?? '').trim();
    agent.habilities.extras = { ...agent.habilities.extras, dossier: { ...agent.habilities.extras.dossier, classPreset: null } };
  } else {
    delete agent.class;
    agent.habilities.main.intelect = Number(form.get('intellect'));
    agent.classSelection = {
      id: classId,
      groupSkills: form.getAll('class-skill'),
      additionalSkills: form.getAll('additional-skill'),
      replacementSkills: form.getAll('replacement-skill'),
      specialties: form.getAll('specialty'),
    };
  }
  const originId = form.get('origin');
  if (originId === 'custom') {
    agent.caractheristics.origin = String(form.get('custom-origin') ?? '').trim();
  } else {
    agent.originSelection = {
      id: originId,
      skills: form.getAll('origin-skill'),
      choices: Object.fromEntries([...form.entries()]
        .filter(([key]) => key.startsWith('origin-choice-'))
        .map(([key, value]) => [key.slice('origin-choice-'.length), value])),
    };
  }
  return agent;
}
