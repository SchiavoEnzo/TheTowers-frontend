export const objectCategories = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const rankCategories = new Map([
  ['recruta', 'I'], ['operador', 'II'], ['agente especial', 'III'],
  ['oficial de operacoes', 'IV'], ['agente de elite', 'IV'],
]);

export function rankCategory(rank) {
  return rankCategories.get(rank?.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase());
}

export function inventoryLoad(space, entries, linkedItems) {
  let weight = 0, incomplete = false;
  for (const entry of [...entries, ...linkedItems.map((record) => record?.data)]) {
    if (!Number.isFinite(entry?.weight) || entry.weight < 0) incomplete = true;
    else weight += entry.weight;
  }
  const difference = space - weight;
  const remaining = Number.isFinite(space) ?
    Math.abs(difference) <= Number.EPSILON * Math.max(space, weight) ? 0 : difference : null;
  return { weight, incomplete, remaining };
}

export const objectGroups = [
  ['Identificação', [
    ['caractheristics.name', 'Nome', 'text', true],
    ['caractheristics.desc', 'Descrição', 'textarea', true],
    ['caractheristics.age', 'Idade / tempo de existência', 'text', true],
    ['caractheristics.formation', 'Formação / fabricação', 'text', true],
    ['category', 'Categoria', 'category', true],
    ['weight', 'Peso', 'number', true],
    ['caractheristics.origin', 'Origem', 'text'],
    ['caractheristics.personality', 'Personalidade', 'textarea'],
    ['caractheristics.history', 'História', 'textarea'],
  ]],
  ['Atributos', [
    ['atributes.status', 'Estado do objeto', 'text', true],
    ['atributes.level', 'Nível', 'number'],
    ['atributes.dp', 'Determinação', 'number'],
    ['atributes.sanity', 'Sanidade', 'number'],
    ['atributes.pv', 'Vida', 'number'],
  ]],
  ['Danos', [
    ['atributes.damage.physical', 'Dano físico', 'number'],
    ['atributes.damage.mental', 'Dano mental', 'number'],
    ['atributes.damage.ethereal', 'Dano etéreo', 'number'],
    ['atributes.damage.type', 'Tipo de dano', 'text'],
    ['atributes.damage.desc', 'Descrição do dano', 'textarea'],
  ]],
  ['Benefícios', [
    ['atributes.benefits.desc', 'Descrição dos benefícios', 'textarea', true],
    ['atributes.benefits.status', 'Estado dos benefícios', 'text', true],
  ]],
];

export const objectValue = (data, path) => path.split('.').reduce((value, key) => value?.[key], data);

export function readObject(data = {}) {
  return { ...data, caractheristics: { name: data.name || '', desc: data.description || '', ...data.caractheristics },
    atributes: { ...data.atributes, benefits: { ...data.atributes?.benefits }, damage: { ...data.atributes?.damage } } };
}

export function objectFromForm(form) {
  const data = { caractheristics: {}, atributes: { benefits: {} } };
  for (const [, fields] of objectGroups) for (const [path, label, type, required] of fields) {
    const raw = String(form.get(path) ?? '').trim();
    if (!raw) {
      if (required) throw new Error(`Preencha ${label.toLowerCase()}.`);
      continue;
    }
    const value = type === 'number' ? Number(raw) : raw;
    if (type === 'category' && !objectCategories.includes(value)) throw new Error('Selecione uma categoria de I a VII.');
    if (type === 'number' && !Number.isFinite(value)) throw new Error(`${label} deve ser um número finito.`);
    if (path === 'weight' && value < 0) throw new Error('O peso deve ser maior ou igual a zero.');
    if (type !== 'number' && raw.length > 8192) throw new Error(`${label} deve ter no máximo 8192 caracteres.`);
    const keys = path.split('.');
    const target = keys.slice(0, -1).reduce((entry, key) => entry[key] ??= {}, data);
    target[keys.at(-1)] = value;
  }
  return data;
}

export function inventoryEntry(data, source) {
  return { ...structuredClone(data), name: data.caractheristics.name, description: data.caractheristics.desc,
    ...(source ? { source: structuredClone(source) } : {}) };
}

export function inventoryEntryFromForm(form, previous = {}) {
  return { ...previous, ...inventoryEntry(objectFromForm(form)) };
}
