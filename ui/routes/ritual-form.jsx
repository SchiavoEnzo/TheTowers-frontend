import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api } from '../api';
import { RitualRecordFields } from '../components/RitualFields';
import { ritualRecordFromForm } from '../components/ritual.js';

async function existingRitual(id) {
  const record = await api('homebrews/' + encodeURIComponent(id));
  if (record.data.category !== 'ritual') throw new Response('Ritual indisponível', { status: 404 });
  return record;
}

export const loader = ({ params }) => params.id ? existingRitual(params.id) : null;

export async function action({ params, request }) {
  const form = await request.formData();
  try {
    const previous = params.id ? await existingRitual(params.id) : null;
    const data = ritualRecordFromForm(form, previous?.data);
    const saved = await api(params.id ? 'homebrews/' + encodeURIComponent(params.id) : 'homebrews', params.id ? 'PUT' : 'POST', data);
    return redirect('/ficha/homebrews/' + saved._id);
  } catch (failure) {
    if (failure instanceof Response) throw failure;
    return failure.message;
  }
}

export default function RitualForm() {
  const record = useLoaderData(), error = useActionData();
  const busy = useNavigation().state !== 'idle';
  return <>
    <Link to={record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ritual'}>← {record ? 'Ritual' : 'Rituais'}</Link>
    <h1>{record ? 'Editar ritual' : 'Novo ritual'}</h1>
    <Form method="post" className="ritual-form" key={record?._id || 'new'}>
      <RitualRecordFields initial={record?.data} disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy}>{busy ? 'Salvando…' : 'Salvar ritual'}</button>
        <Link to={record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ritual'}>Cancelar</Link></div>
    </Form>
  </>;
}
