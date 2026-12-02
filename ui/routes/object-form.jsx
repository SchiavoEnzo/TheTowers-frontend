import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api } from '../api';
import ObjectFields from '../components/ObjectFields';
import { objectFromForm } from '../components/object.js';

export const loader = ({ params }) => params.id ? api('objects/' + encodeURIComponent(params.id)) : null;

export async function action({ params, request }) {
  const form = await request.formData();
  try {
    const data = objectFromForm(form);
    const saved = await api(params.id ? 'objects/' + encodeURIComponent(params.id) : 'objects', params.id ? 'PUT' : 'POST', data);
    return redirect('/ficha/objects/' + saved._id);
  } catch (failure) {
    if (failure instanceof Response) throw failure;
    return failure.message;
  }
}

export default function ObjectForm() {
  const record = useLoaderData(), error = useActionData(), busy = useNavigation().state !== 'idle';
  const back = record ? '/ficha/objects/' + record._id : '/arquivo/homebrews?category=object';
  return <>
    <Link to={back}>← {record ? 'Objeto' : 'Objetos do inventário'}</Link>
    <h1>{record ? 'Editar objeto' : 'Novo objeto'}</h1>
    <Form method="post" className="object-form" key={record?._id || 'new'}>
      <p>Os campos com * são obrigatórios.</p>
      <ObjectFields initial={record?.data} disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy}>{busy ? 'Salvando…' : 'Salvar objeto'}</button><Link to={back}>Cancelar</Link></div>
    </Form>
  </>;
}
