import Button from './Button.jsx';
import React, { useState } from 'react';
import { api } from '../api';
import { downloadDraft, mergeEdits } from './editing.js';

const labels = { caractheristics: 'Identificação', atributes: 'Recursos', habilities: 'Habilidades', extras: 'Detalhes',
  dossier: 'Dossiê', name: 'Nome', desc: 'Descrição', description: 'Descrição', history: 'História', origin: 'Origem',
  personality: 'Personalidade', wishes: 'Desejos', age: 'Idade', formation: 'Formação', 'player-name': 'Jogador',
  pv: 'Vida máxima', 'current-pv': 'Vida atual', defense: 'Defesa máxima', 'current-defense': 'Defesa atual',
  sanity: 'Sanidade máxima', 'current-sanity': 'Sanidade atual', dp: 'Determinação máxima', 'current-dp': 'Determinação atual',
  shield: 'Armadura máxima', 'current-shield': 'Armadura atual', ammo: 'Munição máxima', 'current-ammo': 'Munição atual',
  level: 'Nível', nex: 'NEX', class: 'Classe', rank: 'Patente', category: 'Categoria', weight: 'Peso', space: 'Espaço',
  rituals: 'Rituais', abilities: 'Habilidades', inventory: 'Inventário', attacks: 'Ataques', notes: 'Anotações',
  'atained-objects': 'Objetos vinculados', money: 'Dinheiro', 'money-balances': 'Quantias',
  benefits: 'Benefícios', status: 'Estado', damage: 'Dano', physical: 'Físico', mental: 'Mental', ethereal: 'Etéreo',
  type: 'Tipo', naturals: 'Naturais', main: 'Principais', lasts: 'Perícias', users: 'Agentes', enemies: 'Ameaças' };
const label = (path) => path.map((key) => labels[key] ?? key).join(' / ') || 'Registro';
function Value({ value }) {
  if (value === undefined) return <span>Removido</span>;
  if (value === null || value === '') return <span>Vazio</span>;
  if (Array.isArray(value)) return value.length ? <ul>{value.map((entry, index) =>
    <li key={index}><Value value={entry} /></li>)}</ul> : <span>Nenhum</span>;
  if (typeof value === 'object') return <dl>{Object.entries(value).map(([key, entry]) =>
    <div key={key}><dt>{labels[key] ?? key}</dt><dd><Value value={entry} /></dd></div>)}</dl>;
  return <span>{String(value)}</span>;
}

export default function EditConflict({ path, base, local, onResolve }) {
  const [latest, setLatest] = useState(null), [choices, setChoices] = useState({});
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const merged = latest && mergeEdits(base, local, latest.data, choices);
  async function compare() {
    setBusy(true); setError('');
    try { setLatest(await api(path)); setChoices({}); }
    catch (failure) { setError(failure instanceof Response ? 'Entre novamente para consultar a versão salva. Você pode baixar seu rascunho.' : failure.message); }
    finally { setBusy(false); }
  }
  // Show every divergent field even after choosing a side.
  const fields = latest ? mergeEdits(base, local, latest.data).conflicts : [];
  return <section className="edit-conflict" aria-label="Recuperar alterações">
    <h2>O registro mudou em outra aba ou sessão</h2>
    <p>Seu rascunho continua aqui. Compare as versões antes de salvar novamente.</p>
    <div className="dossier-actions"><Button type="button" disabled={busy} onClick={compare}>
      {busy ? 'Consultando…' : latest ? 'Atualizar comparação' : 'Comparar com versão salva'}</Button>
      <Button type="button" className="secondary" onClick={() => downloadDraft({ data: local })}>Baixar rascunho</Button></div>
    {error && <p role="alert">{error}</p>}
    {latest && <>
      <p>As alterações em campos diferentes serão reunidas. Nos campos abaixo, escolha qual valor manter.</p>
      {fields.map((field) => <fieldset key={field.key}><legend>{label(field.path)}</legend>
        <div className="edit-conflict-values"><div><h3>Meu rascunho</h3><Value value={field.local} /></div>
          <div><h3>Versão salva</h3><Value value={field.remote} /></div></div>
        <label><input type="radio" name={`conflict-${field.key}`} checked={choices[field.key] === 'local'}
          onChange={() => setChoices((previous) => ({ ...previous, [field.key]: 'local' }))} /> Manter meu valor</label>
        <label><input type="radio" name={`conflict-${field.key}`} checked={choices[field.key] === 'remote'}
          onChange={() => setChoices((previous) => ({ ...previous, [field.key]: 'remote' }))} /> Manter valor salvo</label>
      </fieldset>)}
      {!fields.length && <p>Não há campos em conflito.</p>}
      <Button type="button" disabled={busy || merged.conflicts.length > 0}
        onClick={() => onResolve(latest, merged.data)}>Reaplicar alterações para revisar</Button>
      <p>Você ainda precisará clicar em Salvar. Se houver outra mudança, o sistema verificará novamente.</p>
    </>}
  </section>;
}
