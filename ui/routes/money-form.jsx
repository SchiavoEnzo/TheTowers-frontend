import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api } from '../api';
import { moneyTypeFromForm } from '../components/money.js';

export const loader = ({ params }) => params.id ? api('money/' + encodeURIComponent(params.id)) : null;

export async function action({ params, request }) {
  const form = await request.formData();
  try {
    const data = moneyTypeFromForm(form);
    const saved = await api(params.id ? 'money/' + encodeURIComponent(params.id) : 'money', params.id ? 'PUT' : 'POST', data);
    return redirect('/ficha/money/' + saved._id);
  } catch (failure) {
    if (failure instanceof Response) throw failure;
    return failure.message;
  }
}

export default function MoneyForm() {
  const record = useLoaderData(), error = useActionData(), busy = useNavigation().state !== 'idle';
  const back = record ? '/ficha/money/' + record._id : '/arquivo/homebrews?category=money';
  return <>
    <Link to={back}>← {record ? 'Tipo de dinheiro' : 'Tipos de dinheiro'}</Link>
    <h1>{record ? 'Editar tipo de dinheiro' : 'Novo tipo de dinheiro'}</h1>
    <Form method="post" className="money-type-form" key={record?._id || 'new'}>
      <label>Nome<input name="name" required pattern=".*\S.*" maxLength={8192} disabled={busy} defaultValue={record?.data.name || ''} /></label>
      <label>Descrição<textarea name="desc" maxLength={8192} rows={4} disabled={busy} defaultValue={record?.data.desc || ''} /></label>
      <p>As quantidades são definidas separadamente no inventário de cada personagem.</p>
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy}>{busy ? 'Salvando…' : 'Salvar tipo de dinheiro'}</button><Link to={back}>Cancelar</Link></div>
    </Form>
  </>;
}
