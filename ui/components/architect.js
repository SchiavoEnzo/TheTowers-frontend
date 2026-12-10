import { attributes, naturals, skills } from './character.js';
export const modeNames = { solo: 'Individual', sync: 'Multiplayer síncrono', async: 'Multiplayer assíncrono' };
export const roundNames = { open: 'Aguardando ações', processing: 'The Architect está narrando', failed: 'Recuperação necessária', uncertain: 'Resultado incerto', resolved: 'Resolvida' };
export function settingsFromForm(form) {
  const mode = form.get('mode');
  return { mode, maxPlayers: mode === 'solo' ? 1 : Number(form.get('maxPlayers')),
    roundSeconds: Number(form.get('roundMinutes')) * 60, absentPolicy: form.get('absentPolicy'),
    setting: form.get('setting'), style: form.get('style'), canon: form.get('canon') || '',
    difficulty: Number(form.get('difficulty')), tier: form.get('tier'), monthlyBudgetUsd: Number(form.get('monthlyBudgetUsd')) };
}
export function mergeEvents(older, current) {
  return [...new Map([...older, ...current].map((event) => [event._id, event])).values()].sort((a, b) => a._id.localeCompare(b._id));
}
export const skillNames = Object.fromEntries([...attributes, ...naturals, ...skills]);
