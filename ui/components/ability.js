export const abilityClasses = { combatente: 'Combatente', especialista: 'Especialista', ocultista: 'Ocultista' };
export const abilityTypes = { class: 'Habilidade de classe', power: 'Poder de classe', track: 'Habilidade de trilha',
  progression: 'Progressão', paranormal: 'Poder paranormal', reference: 'Referência de regras' };
export const abilityRuleLabels = { track: 'Trilha', prerequisites: 'Pré-requisitos', peCost: 'Custo em PE',
  action: 'Ação', frequency: 'Frequência', choices: 'Escolhas', element: 'Elemento' };
const text = (value) => typeof value === 'string' ? value : '';

export function readAbility(data) {
  const rules = data.extras?.rules;
  return { classes: Array.isArray(rules?.classes) ? rules.classes.filter((key) => Object.hasOwn(abilityClasses, key)) : [],
    type: Object.hasOwn(abilityTypes, rules?.type) ? rules.type : 'power',
    minNex: Number.isInteger(rules?.minNex) && rules.minNex >= 0 && rules.minNex <= 99 ? rules.minNex : 0,
    repeatable: rules?.repeatable === true,
    ...Object.fromEntries(Object.keys(abilityRuleLabels).map((key) => [key, text(rules?.[key])])),
  };
}

export function abilityFromForm(form, previous = {}) {
  const name = String(form.get('name') ?? '').trim(), desc = String(form.get('desc') ?? '').trim();
  if (!name || !desc || name.length > 8192 || desc.length > 8192) throw new Error('Preencha nome e descrição com até 8192 caracteres.');
  const minNex = Number(form.get('minNex'));
  if (!Number.isInteger(minNex) || minNex < 0 || minNex > 99) throw new Error('O NEX mínimo deve estar entre 0% e 99%.');
  const classes = form.getAll('class'), type = form.get('type');
  if (classes.some((key) => !Object.hasOwn(abilityClasses, key)) || !Object.hasOwn(abilityTypes, type))
    throw new Error('Classe ou tipo de habilidade inválido.');
  const rules = { ...previous.extras?.rules, classes: [...new Set(classes)], type, minNex,
    repeatable: form.get('repeatable') === 'on' };
  for (const key of Object.keys(abilityRuleLabels)) {
    const value = String(form.get(key) ?? '').trim();
    if (value.length > 8192) throw new Error('Use até 8192 caracteres por campo.');
    if (value) rules[key] = value;
    else delete rules[key];
  }
  return { ...previous, name, desc, category: 'ability', extras: { ...previous.extras, rules } };
}

export function dossierAbility(data, source) {
  const { desc, ...entry } = structuredClone(data);
  if (source && !entry.extras?.source) entry.extras = { ...entry.extras, source: structuredClone(source) };
  return { ...entry, description: desc };
}
