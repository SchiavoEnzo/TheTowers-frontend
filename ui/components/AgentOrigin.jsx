import React from 'react';
import { skillLabels, skills } from './character.js';

export default function AgentOrigin({ origins, originId, onOriginChange, selectedSkills, onSkillsChange, skillKeys }) {
  const preset = origins.find(({ id }) => id === originId);
  return <fieldset className="agent-base-abilities">
    <legend>Origem</legend>
    <label>Origem do agente
      <select name="origin" required value={originId} onChange={(event) => onOriginChange(event.target.value)}>
        <option value="">Selecione uma origem</option>
        {origins.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        <option value="custom">Origem personalizada</option>
      </select>
    </label>
    {originId === 'custom' && <label>Nome da origem<input name="custom-origin" required maxLength={8192} pattern=".*\S.*" /></label>}
    {preset && <>
      {preset.skills.length > 0 && <p><strong>Perícias treinadas (+5): </strong>
        {preset.skills.map((key) => skillLabels[key] + (key === 'profession' && preset.profession ? ` (${preset.profession})` : '')).join(' e ')}.
      </p>}
      {preset.skillChoices > 0 && <fieldset className="agent-skill-choices">
        <legend>{preset.skillChoiceHint}</legend>
        <p aria-live="polite">{selectedSkills.length} de {preset.skillChoices} selecionadas</p>
        <div className="agent-skill-list">{skills.filter(([key]) => skillKeys.includes(key)).map(([key, label]) => {
          const checked = selectedSkills.includes(key);
          return <label key={key}><input type="checkbox" name="origin-skill" value={key} checked={checked}
            disabled={!checked && selectedSkills.length >= preset.skillChoices}
            onChange={() => onSkillsChange(checked ? selectedSkills.filter((item) => item !== key) : [...selectedSkills, key])} />{label}</label>;
        })}</div>
      </fieldset>}
      <h3>{preset.ability.name}</h3>
      <p>{preset.ability.description}</p>
      {preset.choice && <label>{preset.choice.label}
        <input key={preset.id} name={`origin-choice-${preset.choice.key}`} required maxLength={8192} pattern=".*\S.*" />
      </label>}
      {preset.choice?.description && <label>Descrição do poder paranormal escolhido
        <textarea name="origin-choice-powerDescription" required maxLength={8192} />
      </label>}
      <p>As perícias e habilidades da origem serão cadastradas na ficha. Bônus em recursos, dano e efeitos condicionais ficam descritos nas habilidades para aplicação durante o jogo.</p>
    </>}
    {originId === 'custom' && <p>Cadastre as perícias e habilidades da origem personalizada ao editar a ficha.</p>}
  </fieldset>;
}
