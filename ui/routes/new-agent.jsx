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
import { resources, derivedResources, calculatedMaximum, skillLabels, skills } from "../components/character.js";
const attributeLabels = Object.fromEntries(resources.flatMap(([key, label]) => [[key, label + " · Máximo"], ["current-" + key, label + " · Atual"]]));
const fields = {
  name: "Nome do agente",
  "player-name": "Nome do jogador",
  age: "Idade",
  formation: "Formação",
};

export function loader() {
  return api("agent-classes");
}

export async function action({ request }) {
  const form = await request.formData(),
    agent = structuredClone(template);
  for (const key of Object.keys(fields))
    agent.caractheristics[key] = form.get(key);
  const classId = form.get("class");
  if (classId === "custom") {
    agent.class = String(form.get("custom-class") ?? "").trim();
  } else {
    delete agent.class;
    agent.habilities.main.intelect = Number(form.get("intellect"));
    agent.classSelection = {
      id: classId,
      groupSkills: form.getAll("class-skill"),
      additionalSkills: form.getAll("additional-skill"),
      specialties: form.getAll("specialty"),
    };
  }
  for (const key of Object.keys(agent.atributes)) {
    const value = form.get(key);
    if (value === "" && key.startsWith("current-") && Object.hasOwn(derivedResources, key.slice(8)))
      delete agent.atributes[key];
    else agent.atributes[key] = Number(value);
  }
  try {
    const { _id } = await api("agents", "POST", agent);
    return redirect("/ficha/agents/" + _id);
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

function ClassSetup({ preset, skillKeys }) {
  const [intellect, setIntellect] = useState(template.habilities.main.intelect);
  const [groupSkills, setGroupSkills] = useState(preset.skillGroups.map((group) => group.length === 1 ? group[0] : ""));
  const [additional, setAdditional] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const options = skills.filter(([key]) => skillKeys.includes(key) && !groupSkills.includes(key));
  const { specialty } = preset;
  const specialtyOptions = specialty && skills.filter(([key]) =>
    [...groupSkills, ...additional].includes(key) && !specialty.excludedSkills.includes(key));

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
    <SkillChoices legend="Perícias adicionais (+5 de treino)" name="additional-skill"
      options={options} selected={additional} limit={preset.skillChoices + Number(intellect)}
      onChange={(selected) => {
        setAdditional(selected);
        setSpecialties(specialties.filter((key) => selected.includes(key) || groupSkills.includes(key)));
      }} />
    {specialty && <SkillChoices legend="Especialidades de Perito" name="specialty"
      options={specialtyOptions} selected={specialties} limit={specialty.count} onChange={setSpecialties} />}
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
    {Object.entries(template.atributes).map(([key, value]) => {
      const label = key === "level" ? "Nível" : attributeLabels[key] || key;
      const resource = key.replace(/^current-/, "");
      const rule = derivedResources[resource];
      const isBase = Object.hasOwn(limits, key);
      const calculated = rule && calculatedMaximum(resource, limits[rule[0]]);
      return <label key={key}>{label}
        {rule && key === resource ? <input type="number" step="any" name={key} value={calculated} readOnly />
          : rule ? <input type="number" step="any" name={key} placeholder={calculated} />
            : isBase ? <input type="number" step="any" name={key} required value={limits[key]}
              onChange={(event) => setLimits({ ...limits, [key]: event.target.value })} />
              : <input type="number" required name={key} defaultValue={value} />}
      </label>;
    })}
    <p className="agent-resource-hint">Armadura máxima = 1,75 × Defesa máxima. Determinação máxima = 2 × Sanidade máxima. Deixe os atuais desses dois recursos em branco para começar com o máximo.</p>
  </fieldset>;
}

export default function NewAgent() {
  const { classes, skillKeys } = useLoaderData();
  const [classId, setClassId] = useState("");
  const preset = classes.find(({ id }) => id === classId);
  const error = useActionData(),
    busy = useNavigation().state !== "idle";
  return (
    <>
      <Link to="/arquivo/agents">← Agentes</Link>
      <h1>Novo agente</h1>
      <Form method="post" className="new-agent-form">
        {Object.entries(fields).map(([key, label]) => (
          <label key={key}>
            {label}
            <input name={key} required />
          </label>
        ))}
        <label>
          Classe
          <select name="class" required value={classId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Selecione uma classe</option>
            {classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            <option value="custom">Classe personalizada</option>
          </select>
        </label>
        {classId === "custom" && <label>Nome da classe<input name="custom-class" required maxLength={8192} pattern=".*\S.*" /></label>}
        {preset && <ClassSetup key={preset.id} preset={preset} skillKeys={skillKeys} />}
        <InitialResources />
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>Registrar agente</button>
      </Form>
    </>
  );
}
