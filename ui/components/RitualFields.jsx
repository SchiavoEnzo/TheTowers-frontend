import React, { useState } from 'react';
import { readRitual, ritualLabels } from './ritual.js';

export default function RitualFields({ initial, disabled = false }) {
  const ritual = readRitual(initial);
  const [baseDice, setBaseDice] = useState(ritual.baseDice);
  return <fieldset className="ritual-fields" disabled={disabled}>
    <legend>Detalhes do ritual</legend>
    <label>Elementos (separados por vírgula)<input name="elements" maxLength={8192} defaultValue={ritual.elements.join(', ')} /></label>
    <label>Círculo<input name="circle" type="number" min="0" step="1" required defaultValue={ritual.circle} /></label>
    {['area', 'execution', 'range'].map((key) => <label key={key}>{ritualLabels[key]}<input name={key} maxLength={8192} defaultValue={ritual[key]} /></label>)}
    {['effect', 'resistances'].map((key) => <label key={key}>{ritualLabels[key]}<textarea name={key} maxLength={8192} rows={3} defaultValue={ritual[key]} /></label>)}
    <label>Dados base<input name="baseDice" type="number" min="0" step="1" required value={baseDice}
      onChange={(event) => setBaseDice(event.target.value)} /></label>
    <label>Dados finais máximos<input name="maxFinalDice" type="number" min={baseDice || 0} step="1" required defaultValue={ritual.maxFinalDice} /></label>
    <p className="ritual-hint">Informe quantidades de dados. O máximo final deve ser maior ou igual aos dados base.</p>
  </fieldset>;
}

export function RitualRecordFields({ initial = {}, disabled = false }) {
  return <>
    <label>Nome<input name="name" required pattern=".*\S.*" maxLength={8192} defaultValue={initial.name || ''} disabled={disabled} /></label>
    <label>Descrição<textarea name="desc" required maxLength={8192} rows={4} defaultValue={initial.desc || ''} disabled={disabled} /></label>
    <RitualFields initial={initial} disabled={disabled} />
  </>;
}

export function RitualValues({ entry }) {
  const ritual = readRitual(entry);
  return <dl className="ritual-values">{Object.entries(ritualLabels).map(([key, label]) => <div key={key}>
    <dt>{label}</dt><dd>{key === 'elements' ? ritual.elements.join(', ') || 'Não informado' : ritual[key] === '' ? 'Não informado' : ritual[key]}</dd>
  </div>)}
    {Number.isInteger(entry.extras?.peCost) && <div><dt>Custo base</dt><dd>{entry.extras.peCost} PE</dd></div>}
  </dl>;
}
