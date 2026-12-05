import React from 'react';
import { readAbility, abilityClasses, abilityTypes, abilityRuleLabels } from './ability.js';

export default function AbilityFields({ initial = {}, disabled = false, autoFocus = false }) {
  const rules = readAbility(initial);
  return <>
    <label>Nome<input name="name" required maxLength={8192} pattern=".*\S.*" defaultValue={initial.name ?? ''} disabled={disabled} autoFocus={autoFocus} /></label>
    <label>Descrição<textarea name="desc" required maxLength={8192} rows={6} defaultValue={initial.desc ?? ''} disabled={disabled} /></label>
    <fieldset className="ability-classes" disabled={disabled}>
      <legend>Classes</legend>
      <div className="agent-skill-list">
        {Object.entries(abilityClasses).map(([key, label]) => <label key={key}>
          <input type="checkbox" name="class" value={key} defaultChecked={rules.classes.includes(key)} />{label}
        </label>)}
      </div>
    </fieldset>
    <label>Tipo<select name="type" defaultValue={rules.type} disabled={disabled}>
      {Object.entries(abilityTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <label>NEX mínimo (%)<input name="minNex" type="number" min={0} max={99} step={1} required defaultValue={rules.minNex} disabled={disabled} /></label>
    {Object.entries(abilityRuleLabels).map(([key, label]) => <label key={key}>{label}
      <input name={key} maxLength={8192} defaultValue={rules[key]} disabled={disabled} />
    </label>)}
    <label className="ability-repeatable"><input type="checkbox" name="repeatable" defaultChecked={rules.repeatable} disabled={disabled} />
      Pode escolher mais de uma vez
    </label>
  </>;
}
