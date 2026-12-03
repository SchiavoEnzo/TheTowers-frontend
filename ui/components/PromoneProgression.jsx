import React from 'react';
import { affinityLabels, promoneLabels, promoneChance, pendingPromoneMilestones, superProgressionState, superProgressionPreview } from './super-ability.js';

export default function PromoneProgression({ data, previous, nex, editing, busy, bets, onBetsChange, onAffinityChange }) {
  const affinity = data.habilities['super-ability-affinity'];
  const locked = Boolean(previous.habilities['super-ability-affinity']);
  const state = superProgressionState(previous);
  const preview = Number.isInteger(nex) && nex % 5 === 0 ? superProgressionPreview(data, previous, nex) : null;
  const pending = pendingPromoneMilestones(previous, nex);
  const latest = state.rolls.filter((entry) => entry.nex <= nex).at(-1);
  function choose(nex, target) {
    const next = bets.filter((bet) => bet.nex !== nex);
    if (target) next.push({ nex, target });
    onBetsChange(next.sort((a, b) => a.nex - b.nex));
  }
  return <section className="promone-progression" aria-label="Super habilidade e promones">
    <h3>Super habilidade e promones</h3>
    <dl className="promone-values">
      <div><dt>Campo de promone</dt><dd>{data.atributes['promone-field'] ?? 0}</dd></div>
      <div><dt>Capacidade de promones</dt><dd>{data.atributes['promone-capacity'] ?? 0}</dd></div>
    </dl>
    {editing && !locked ? <label>Facilidade com super habilidade
      <select form="dossier-customization" value={affinity ?? ''} disabled={busy} onChange={(event) => onAffinityChange(event.target.value)}>
        <option value="">Escolha a facilidade</option>{Object.entries(affinityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label> : <p><strong>Facilidade:</strong> {affinityLabels[affinity] ?? 'Ainda não escolhida'}</p>}
    <p>Inteligência favorece o campo; Sabedoria favorece a capacidade. A opção favorecida tem 60% de sucesso e concede 4 pontos; a outra tem 25% e concede 5. Se perder, ganha 2 no valor escolhido e 1 no outro. Não apostar não concede pontos de promone.</p>
    <p>Cada avanço de 5% de NEX concede +1 em Inteligência e +1 em Sabedoria. Inteligência concede Intelecto a cada 5 pontos e Vontade a cada 15; Sabedoria concede Vontade a cada 5 e Intelecto a cada 15.</p>
    {editing && preview && (preview.steps !== 0 || preview.intelect !== 0 || preview.willing !== 0) && <p role="status">
      Ao salvar: Inteligência {preview.naturals.inteligence}; Sabedoria {preview.naturals.wisdom};
      {' '}{preview.intelect >= 0 ? '+' : ''}{preview.intelect} Intelecto e {preview.willing >= 0 ? '+' : ''}{preview.willing} Vontade.
    </p>}
    {pending.length > 0 && !editing && <p>{pending.length} {pending.length === 1 ? 'aposta disponível' : 'apostas disponíveis'}. Abra Personalização para escolher.</p>}
    {editing && pending.map((value) => <label key={value}>Aposta de NEX {value}%
      <select form="dossier-customization" disabled={busy} value={bets.find((bet) => bet.nex === value)?.target ?? ''}
        onChange={(event) => choose(value, event.target.value)}>
        <option value="">Escolher depois</option>
        {['field', 'capacity'].map((target) => <option key={target} value={target} disabled={!affinity}>
          {promoneLabels[target]} · {promoneChance(target, affinity)}% de sucesso
        </option>)}
        <option value="none">Não apostar · nenhum ponto de promone</option>
      </select>
    </label>)}
    {editing && bets.some((bet) => bet.nex <= nex) && <p>As apostas escolhidas serão resolvidas ao salvar. Cada marco só pode ser resolvido uma vez.</p>}
    {latest && <p role="status">Última escolha · NEX {latest.nex}%: {latest.target === 'none' ? 'não apostou' : `${promoneLabels[latest.target]} · ${latest.success ? 'sucesso' : 'falha'}`}.
      {' '}+{latest.fieldGain} campo e +{latest.capacityGain} capacidade.</p>}
    {state.rolls.length > 0 && <p>Diminuir o NEX desativa os ganhos dos marcos superiores. Ao restaurá-lo, os mesmos resultados voltam, sem novo sorteio.</p>}
    {state.rolls.length > 0 && <details><summary>Histórico das apostas</summary><ul>
      {state.rolls.map((entry) => <li key={entry.nex}>NEX {entry.nex}% · {promoneLabels[entry.target]}:
        {' '}{entry.target === 'none' ? 'sem aposta' : `${entry.success ? 'sucesso' : 'falha'} (${entry.roll}/100; chance ${entry.chance}%)`}
        {' '}· +{entry.fieldGain} campo e +{entry.capacityGain} capacidade{entry.nex > nex ? ' · inativo neste NEX' : ''}.
      </li>)}
    </ul></details>}
  </section>;
}
