import React from 'react';
import { progressionClass, progressionSelection, progressionOptions } from './progression.js';

export default function ClassProgression({ data, sheet, catalog, editing, busy, onChange }) {
  const classId = progressionClass(data, catalog);
  if (!catalog) return null;
  if (!classId) return <p className="dossier-hint">Classe personalizada: sem habilidades automáticas por NEX.</p>;
  const selection = progressionSelection(data, sheet, catalog);
  const tracks = [...new Set(catalog.abilities.filter(({ rules }) => rules.type === 'track' && rules.classes.includes(classId)).map(({ rules }) => rules.track))];
  const slots = [...catalog.powerMilestones, 50].filter((slot) => slot <= sheet.nex).sort((a, b) => a - b);
  const pending = (sheet.nex >= 10 && !selection.track ? 1 : 0) + slots.filter((nex) => !selection.powers.some((entry) => entry.nex === nex)).length;
  function choose(nex, templateId, choice) {
    const powers = selection.powers.filter((entry) => entry.nex !== nex);
    if (templateId) powers.push({ nex, templateId, ...(choice ? { choice } : {}) });
    onChange({ ...selection, powers: powers.sort((a, b) => a.nex - b.nex) });
  }
  return <section className="class-progression" aria-label="Progressão da classe">
    <h3>Progressão da classe</h3>
    <p>Habilidades fixas são ajustadas ao salvar o NEX. Escolha os poderes opcionais e uma trilha. Os pré-requisitos de cada poder aparecem abaixo da seleção.</p>
    {pending > 0 && <p role="status">{pending} {pending === 1 ? 'escolha pendente' : 'escolhas pendentes'}. {editing ? 'Você pode escolher agora ou completar depois.' : 'Abra Personalização para escolher.'}</p>}
    {sheet.nex >= 10 && (editing ? <label>Trilha
      <select form="dossier-customization" disabled={busy} value={selection.track ?? ''}
        onChange={(event) => onChange({ ...selection, track: event.target.value || null,
          powers: selection.powers.filter((entry) => entry.nex !== 50 || catalog.abilities.find(({ id }) => id === entry.templateId)?.rules.track !== event.target.value) })}>
        <option value="">Escolher depois</option>{tracks.map((track) => <option key={track} value={track}>{track}</option>)}
      </select>
    </label> : <p><strong>Trilha:</strong> {selection.track || 'Ainda não escolhida'}</p>)}
    {editing && slots.map((nex) => {
      const selected = selection.powers.find((entry) => entry.nex === nex);
      const options = progressionOptions(catalog, classId, nex, selection.track);
      const ability = options.find(({ id }) => id === selected?.templateId);
      return <fieldset key={nex} disabled={busy}>
        <legend>NEX {nex}% · {nex === 50 ? 'Versatilidade' : 'Poder de classe'}</legend>
        <label>Habilidade<select form="dossier-customization" value={selected?.templateId ?? ''}
          onChange={(event) => choose(nex, event.target.value)}>
          <option value="">Escolher depois</option>{options.map(({ id, name, rules }) => <option key={id} value={id}
            disabled={!rules.repeatable && selection.powers.some((entry) => entry.nex !== nex && entry.nex <= sheet.nex && entry.templateId === id)}>
            {name}{rules.type === 'track' ? ` · ${rules.track}` : ''}
          </option>)}
        </select></label>
        {ability && <>
          <p>{ability.description}</p>
          {ability.rules.prerequisites && <p><strong>Pré-requisitos:</strong> {ability.rules.prerequisites}</p>}
          {ability.rules.choices && <label>{ability.rules.choices}
            <input form="dossier-customization" required maxLength={8192} value={selected?.choice ?? ''}
              onChange={(event) => choose(nex, selected.templateId, event.target.value)} />
          </label>}
        </>}
      </fieldset>;
    })}
    {sheet.nex < 10 && <p>A escolha de trilha começa em NEX 10%; os poderes opcionais começam em NEX 15%.</p>}
  </section>;
}
