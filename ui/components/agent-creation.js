// Selection payloads are resolved and validated against the catalogs by the API.
export function withAgentSelections(agent, form) {
  const classId = form.get('class');
  if (classId === 'custom') {
    agent.class = String(form.get('custom-class') ?? '').trim();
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
