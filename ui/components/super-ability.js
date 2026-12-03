export const affinityLabels = { inteligence: 'Inteligência', wisdom: 'Sabedoria' };
export const promoneLabels = { field: 'Campo de promone', capacity: 'Capacidade de promones', none: 'Não apostar' };

export function naturalBonuses({ inteligence, wisdom }) {
  return { intelect: Math.floor(inteligence / 5) + Math.floor(wisdom / 15),
    willing: Math.floor(wisdom / 5) + Math.floor(inteligence / 15) };
}

export function promoneChance(target, affinity) {
  if (target === 'none' || !affinity) return 0;
  return 25 + (target === (affinity === 'inteligence' ? 'field' : 'capacity') ? 35 : 0);
}

export function superProgressionState(previous) {
  return previous.habilities.extras.dossier?.superProgression ?? {
    baselineNex: Math.ceil((previous.habilities.extras.dossier?.nex ?? 0) / 5) * 5, rolls: [],
  };
}

export function pendingPromoneMilestones(previous, nex) {
  const state = superProgressionState(previous);
  const pending = [];
  for (let value = state.baselineNex + 5; value <= Math.min(100, nex); value += 5)
    if (!state.rolls.some((entry) => entry.nex === value)) pending.push(value);
  return pending;
}

export function superProgressionPreview(data, previous, nex) {
  const baseline = superProgressionState(previous).baselineNex;
  const previousNex = Math.ceil((previous.habilities.extras.dossier?.nex ?? 0) / 5) * 5;
  const steps = Math.max(0, (nex - baseline) / 5) - Math.max(0, (previousNex - baseline) / 5);
  const naturals = { ...data.habilities.naturals, inteligence: data.habilities.naturals.inteligence + steps,
    wisdom: data.habilities.naturals.wisdom + steps };
  const before = naturalBonuses(previous.habilities.naturals), after = naturalBonuses(naturals);
  return { steps, naturals, intelect: after.intelect - before.intelect, willing: after.willing - before.willing };
}
