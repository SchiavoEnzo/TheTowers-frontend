export function progressionClass(data, catalog) {
  if (data.habilities.extras.dossier?.classPreset === null) return null;
  return catalog?.classes.find(({ name }) => name.toLocaleLowerCase('pt-BR') === data.class?.trim().toLocaleLowerCase('pt-BR'))?.id ?? null;
}

export function progressionSelection(data, sheet, catalog) {
  const classId = progressionClass(data, catalog);
  return sheet.classProgression?.classId === classId ? sheet.classProgression : { classId, track: null, powers: [] };
}

export function withProgressionClass(draft, classId, catalog) {
  const preset = catalog.classes.find(({ id }) => id === classId);
  const classPreset = preset?.id ?? null;
  return { ...draft, sheet: { ...draft.sheet, classPreset }, data: {
    ...draft.data, class: preset?.name ?? '', habilities: {
      ...draft.data.habilities, extras: { ...draft.data.habilities.extras,
        dossier: { ...draft.data.habilities.extras.dossier, classPreset } },
    },
  } };
}

export function progressionOptions(catalog, classId, slot, track) {
  return catalog.abilities.filter(({ rules }) => rules.classes.includes(classId) && Math.ceil(rules.minNex / 5) * 5 <= slot &&
    (rules.type === 'power' || slot === 50 && rules.type === 'track' && rules.minNex === 10 && rules.track !== track));
}

export function progressionChanges(level, nex, previousLevel, previousNex) {
  if (!Number.isInteger(level) || level < 1 || !Number.isInteger(nex) || nex < 0 || nex > 100 || nex % 5 !== 0) return null;
  const levels = level - previousLevel, steps = (nex - Math.ceil(previousNex / 5) * 5) / 5;
  return { life: 2 * levels + 4 * steps, defense: levels, sanity: 3 * steps, armor: 1.75 * levels };
}
