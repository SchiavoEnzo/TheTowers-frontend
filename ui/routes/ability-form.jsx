import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api } from '../api';
import { abilityFromForm, readAbility, abilityClasses, abilityTypes, abilityRuleLabels } from '../components/ability.js';

async function existing(id) {
  const record = await api('homebrews/' + encodeURIComponent(id));
  if (record.data.category !== 'ability') throw new Response('Habilidade indisponível', { status: 404 });
  return record;
}
export const loader = ({ params }) => params.id ? existing(params.id) : null;
export async function action({ params, request }) {
  const form = await request.formData();
  try {
    const previous = params.id ? await existing(params.id) : null;
    const data = abilityFromForm(form, previous?.data);
    const saved = await api(params.id ? 'homebrews/' + encodeURIComponent(params.id) : 'homebrews', params.id ? 'PUT' : 'POST', data);
    return redirect('/ficha/homebrews/' + saved._id);
  } catch (failure) { if (failure instanceof Response) throw failure; return failure.message; }
}
export default function AbilityForm() {
  const record = useLoaderData(), error = useActionData(), busy = useNavigation().state !== 'idle';
  const rules = readAbility(record?.data ?? {});
  const back = record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ability';
  return <>
    <Link to={back}>← Habilidades</Link>
    <h1>{record ? 'Editar habilidade' : 'Nova habilidade'}</h1>
    <Form method="post" className="ability-form" key={record?._id ?? 'new'}>
      <label>Nome<input name="name" required maxLength={8192} pattern=".*\S.*" defaultValue={record?.data.name ?? ''} disabled={busy} /></label>
      <label>Descrição<textarea name="desc" required maxLength={8192} rows={6} defaultValue={record?.data.desc ?? ''} disabled={busy} /></label>
      <fieldset className="agent-skill-choices"><legend>Classes</legend><div className="agent-skill-list">
        {Object.entries(abilityClasses).map(([key, label]) => <label key={key}><input type="checkbox" name="class" value={key} defaultChecked={rules.classes.includes(key)} disabled={busy} />{label}</label>)}
      </div></fieldset>
      <label>Tipo<select name="type" defaultValue={rules.type} disabled={busy}>{Object.entries(abilityTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>NEX mínimo (%)<input name="minNex" type="number" min={0} max={99} step={1} required defaultValue={rules.minNex} disabled={busy} /></label>
      {Object.entries(abilityRuleLabels).map(([key, label]) => <label key={key}>{label}<input name={key} maxLength={8192} defaultValue={rules[key]} disabled={busy} /></label>)}
      <label><input type="checkbox" name="repeatable" defaultChecked={rules.repeatable} disabled={busy} />Pode escolher mais de uma vez</label>
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy}>{busy ? 'Salvando…' : 'Salvar habilidade'}</button><Link to={back}>Cancelar</Link></div>
    </Form>
  </>;
}
