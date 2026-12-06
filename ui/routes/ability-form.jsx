import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api } from '../api';
import AbilityFields from '../components/AbilityFields.jsx';
import { abilityFromForm } from '../components/ability.js';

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
  const back = record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ability';
  return <>
    <Link to={back}>← Habilidades</Link>
    <h1>{record ? 'Editar habilidade' : 'Nova habilidade'}</h1>
    <Form method="post" className="ability-form" key={record?._id ?? 'new'}>
      <AbilityFields initial={record?.data} disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy}>{busy ? 'Salvando…' : 'Salvar habilidade'}</button><Link to={back}>Cancelar</Link></div>
    </Form>
  </>;
}
