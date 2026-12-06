export const ritualLabels = {
  elements: 'Elementos', area: 'Área', circle: 'Círculo', execution: 'Execução',
  range: 'Alcance', effect: 'Efeito', resistances: 'Resistências',
  baseDice: 'Dados base', maxFinalDice: 'Dados finais máximos',
};

export function readRitual(entry = {}) {
  const result = { ...entry };
  result.elements = Array.isArray(entry.elements)
    ? entry.elements.filter((value) => typeof value === 'string') : [];
  for (const key of ['area', 'execution', 'range', 'effect', 'resistances']) {
    result[key] = typeof entry[key] === 'string' ? entry[key] : '';
  }
  for (const key of ['circle', 'baseDice', 'maxFinalDice']) {
    result[key] = Number.isSafeInteger(entry[key]) && entry[key] >= 0 ? entry[key] : 0;
  }
  return result;
}

export function ritualFromForm(form) {
  const result = {};
  for (const key of Object.keys(ritualLabels)) {
    const value = String(form.get(key) ?? '').trim();
    result[key] = key === 'elements' ? [...new Set(value.split(',').map((element) => element.trim()).filter(Boolean))]
      : ['circle', 'baseDice', 'maxFinalDice'].includes(key) ? Number(value) : value;
  }
  for (const key of ['circle', 'baseDice', 'maxFinalDice']) {
    if (!Number.isSafeInteger(result[key]) || result[key] < 0) throw new Error(`${ritualLabels[key]} deve ser um inteiro maior ou igual a zero.`);
  }
  if (result.elements.length > 50) throw new Error('Use no máximo 50 elementos.');
  if (result.maxFinalDice < result.baseDice) throw new Error('O máximo final de dados deve ser maior ou igual aos dados base.');
  return result;
}

export function ritualRecordFromForm(form, previous = {}) {
  const name = String(form.get('name') ?? '').trim(), desc = String(form.get('desc') ?? '').trim();
  if (!name || !desc) throw new Error('Preencha o nome e a descrição do ritual.');
  return { ...previous, ...ritualFromForm(form), category: 'ritual', name, desc };
}

export function dossierRitual(data, source) {
  const { desc, ...entry } = structuredClone(data);
  if (source && !entry.extras?.source) entry.extras = { ...entry.extras, source: structuredClone(source) };
  return { ...entry, description: desc };
}
