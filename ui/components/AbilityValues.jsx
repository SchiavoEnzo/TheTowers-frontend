import React from 'react';
import { readAbility, abilityClasses, abilityTypes, abilityRuleLabels } from './ability.js';

export default function AbilityValues({ data }) {
  const rules = readAbility(data);
  return <>
    <p className="ability-description">{data.desc}</p>
    <dl className="ability-values">
      <div><dt>Tipo</dt><dd>{abilityTypes[rules.type]}</dd></div>
      {rules.classes.length > 0 && <div><dt>Classes</dt><dd>{rules.classes.map((key) => abilityClasses[key]).join(', ')}</dd></div>}
      {(rules.minNex > 0 || !['paranormal', 'reference'].includes(rules.type)) &&
        <div><dt>NEX mínimo</dt><dd>{rules.minNex}%</dd></div>}
      {Object.entries(abilityRuleLabels).map(([key, label]) => rules[key] && <div key={key}><dt>{label}</dt><dd>{rules[key]}</dd></div>)}
      {rules.repeatable && <div><dt>Repetível</dt><dd>Pode escolher mais de uma vez.</dd></div>}
    </dl>
  </>;
}
