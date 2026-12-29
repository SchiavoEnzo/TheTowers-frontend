import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import React, { useState } from "react";
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";
import template from "../../examples/agent.json";
import { api } from "../api";
import { pendingInvitation } from '../components/campaign.js';
import { resources, derivedResources, calculatedMaximum, armorReductionLabel, skillLabels, skills } from "../components/character.js";
import AgentOrigin from "../components/AgentOrigin.jsx";
import { withAgentSelections, withInitialResources } from "../components/agent-creation.js";
const attributeLabels = Object.fromEntries(resources.map(([key, label]) => [key, label + " · Máximo"]));
const fields = {
  name: "Nome do agente",
  "player-name": "Nome do jogador",
  age: "Idade",
  formation: "Formação",
};

export async function loader() {
  const [classes, origins] = await Promise.all([api("agent-classes"), api("agent-origins")]);
  return { ...classes, origins: origins.origins };
}

export async function action({ request }) {
  const form = await request.formData(),
    agent = structuredClone(template);
  for (const key of Object.keys(fields))
    agent.caractheristics[key] = form.get(key);
  withAgentSelections(agent, form);
  withInitialResources(agent, form);
  try {
    const { _id } = await api("agents", "POST", agent);
    return redirect(pendingInvitation() || "/ficha/agents/" + _id);
  } catch (e) {
    if (e instanceof Response) throw e;
    return e.message;
  }
}

function SkillChoices({ legend, name, options, selected, limit, onChange }) {
  return <fieldset className="agent-skill-choices">
    <legend>{legend}</legend>
    <p aria-live="polite">{selected.length} de {limit} selecionadas</p>
    <div className="agent-skill-list">
      {options.map(([key, label]) => {
        const checked = selected.includes(key);
        return <label key={key}>
          <input type="checkbox" name={name} value={key} checked={checked}
            disabled={!checked && selected.length >= limit}
            onChange={() => onChange(checked ? selected.filter((item) => item !== key) : [...selected, key])} />
          {label}
        </label>;
      })}
    </div>
  </fieldset>;
}

function ClassSetup({ preset, skillKeys, originSkills }) {
  const [intellect, setIntellect] = useState(template.habilities.main.intelect);
  const [groupSkills, setGroupSkills] = useState(preset.skillGroups.map((group) => group.length === 1 ? group[0] : ""));
  const [additional, setAdditional] = useState([]);
  const [replacements, setReplacements] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const baseSkills = [...originSkills, ...groupSkills];
  const replacementCount = groupSkills.filter((key) => originSkills.includes(key)).length;
  const eligibleReplacements = replacements.filter((key) => !baseSkills.includes(key)).slice(0, replacementCount);
  const additionalLimit = preset.skillChoices + Number(intellect);
  const eligibleAdditional = additional.filter((key) => !baseSkills.includes(key) && !eligibleReplacements.includes(key)).slice(0, additionalLimit);
  const options = skills.filter(([key]) => skillKeys.includes(key) && !baseSkills.includes(key));
  const { specialty } = preset;
  const specialtyOptions = specialty && skills.filter(([key]) =>
    [...baseSkills, ...eligibleAdditional, ...eligibleReplacements].includes(key) && !specialty.excludedSkills.includes(key));
  const eligibleSpecialties = specialties.filter((key) => specialtyOptions?.some(([option]) => option === key));

  return <>
    <label>Intelecto
      <input type="number" name="intellect" min={0} max={3} step={1} required value={intellect}
        onChange={(event) => setIntellect(event.target.value)} />
    </label>
    {preset.skillGroups.length > 0 && <fieldset className="agent-class-groups">
      <legend>Perícias da classe</legend>
      {preset.skillGroups.map((group, index) => {
        const label = group.map((key) => skillLabels[key]).join(" ou ");
        return group.length === 1
          ? <div key={group[0]}>{label}<input type="hidden" name="class-skill" value={group[0]} /></div>
          : <label key={group[0]}>{label}
            <select name="class-skill" required value={groupSkills[index]} onChange={(event) => {
              const key = event.target.value;
              setGroupSkills(groupSkills.map((previous, position) => position === index ? key : previous));
              setAdditional(additional.filter((item) => item !== key));
            }}>
              <option value="">Selecione</option>
              {group.map((key) => <option key={key} value={key}>{skillLabels[key]}</option>)}
            </select>
          </label>;
      })}
    </fieldset>}
    {replacementCount > 0 && <SkillChoices legend="Substituir perícias de classe já treinadas pela origem" name="replacement-skill"
      options={options.filter(([key]) => !eligibleAdditional.includes(key))} selected={eligibleReplacements}
      limit={replacementCount} onChange={setReplacements} />}
    <SkillChoices legend="Perícias adicionais (+5 de treino)" name="additional-skill"
      options={options.filter(([key]) => !eligibleReplacements.includes(key))} selected={eligibleAdditional} limit={additionalLimit}
      onChange={(selected) => {
        setAdditional(selected);
        setSpecialties(specialties.filter((key) => selected.includes(key) || baseSkills.includes(key) || eligibleReplacements.includes(key)));
      }} />
    {specialty && <SkillChoices legend="Especialidades de Perito" name="specialty"
      options={specialtyOptions} selected={eligibleSpecialties} limit={specialty.count} onChange={setSpecialties} />}
    <fieldset className="agent-base-abilities">
      <legend>Habilidades de classe · NEX 5%</legend>
      <ul>{preset.abilities.map(({ name, description }) => <li key={name}><strong>{name}</strong><p>{description}</p></li>)}</ul>
    </fieldset>
  </>;
}

function InitialResources() {
  const [limits, setLimits] = useState({ defense: template.atributes.defense, sanity: template.atributes.sanity });
  return <fieldset>
    <legend>Recursos iniciais</legend>
    <label>Facilidade com super habilidade
      <select name="super-ability-affinity" required defaultValue="">
        <option value="">Escolha a facilidade</option>
        <option value="inteligence">Inteligência · Campo de promone favorecido (60%)</option>
        <option value="wisdom">Sabedoria · Capacidade de promones favorecida (60%)</option>
      </select>
    </label>
    {Object.entries(template.atributes).filter(([key]) => !key.startsWith("current-")).map(([key, value]) => {
      const label = key === "level" ? "Nível" : attributeLabels[key] || key;
      const rule = derivedResources[key];
      const isBase = Object.hasOwn(limits, key);
      const calculated = rule && calculatedMaximum(key, limits[rule[0]]);
      return <label key={key}>{label}{key === "shield" && <> {armorReductionLabel(calculated)}</>}
        {rule ? <input type="number" step="any" name={key} value={calculated} readOnly />
            : isBase ? <input type="number" step="any" name={key} required value={limits[key]}
              onChange={(event) => setLimits({ ...limits, [key]: event.target.value })} />
              : <input type="number" required name={key} min={key === "level" ? 1 : undefined} defaultValue={value} />}
      </label>;
    })}
    <label>Campo de promone<input type="number" value={0} readOnly /></label>
    <label>Capacidade de promones<input type="number" value={0} readOnly /></label>
    <p className="agent-resource-hint">A facilidade escolhida é permanente. Cada avanço de 5% de NEX concede +1 em Inteligência e +1 em Sabedoria, além de uma aposta opcional para os promones.</p>
    <p className="agent-resource-hint">Armadura máxima = 1,75 × Defesa máxima. Determinação máxima = 2 × Sanidade máxima. Os recursos atuais começam iguais aos máximos, exceto a munição atual, que começa em 0.</p>
  </fieldset>;
}

export default function NewAgent() {
  const { classes, skillKeys, origins } = useLoaderData();
  const [classId, setClassId] = useState("");
  const [originId, setOriginId] = useState("");
  const [originChoices, setOriginChoices] = useState([]);
  const originPreset = origins.find(({ id }) => id === originId);
  const originSkills = originPreset ? [...originPreset.skills, ...originChoices] : [];
  const preset = classes.find(({ id }) => id === classId);
  const error = useActionData(),
    busy = useNavigation().state !== "idle";
  return (
    <>
      <Link to="/arquivo/agents"><Icon name="back" size="auxiliary" /> Agentes</Link>
      <h1>Novo agente</h1>
      <Form method="post" className="new-agent-form">
        {Object.entries(fields).map(([key, label]) => (
          <label key={key}>
            {label}
            <input name={key} required />
          </label>
        ))}
        <AgentOrigin key={originId} origins={origins} originId={originId} skillKeys={skillKeys}
          selectedSkills={originChoices} onSkillsChange={setOriginChoices} onOriginChange={(id) => {
            setOriginId(id);
            setOriginChoices([]);
          }} />
        <label>
          Classe
          <select name="class" required value={classId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Selecione uma classe</option>
            {classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            <option value="custom">Classe personalizada</option>
          </select>
        </label>
        {classId === "custom" && <label>Nome da classe<input name="custom-class" required maxLength={8192} pattern=".*\S.*" /></label>}
        {preset && <ClassSetup key={`${preset.id}:${originId}:${originChoices.join(',')}`} preset={preset} skillKeys={skillKeys} originSkills={originSkills} />}
        <InitialResources />
        {error && <p role="alert">{error}</p>}
        <Button disabled={busy}>Registrar agente</Button>
      </Form>
    </>
  );
}
