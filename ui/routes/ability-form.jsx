import React from 'react';
import { useLoaderData } from 'react-router';
import { api } from '../api';
import RecordEditor from '../components/RecordEditor.jsx';
import AbilityFields from '../components/AbilityFields.jsx';
import { abilityFromForm } from '../components/ability.js';

export async function loader({ params }) {
  if (!params.id) return null;
  const record = await api('homebrews/' + encodeURIComponent(params.id));
  if (record.data.category !== 'ability') throw new Response('Habilidade indisponível', { status: 404 });
  return record;
}

export default function Editor() {
  const record = useLoaderData();
  const back = record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ability';
  return <RecordEditor key={record?._id ?? 'new'} record={record} kind="homebrews"
    title={record ? 'Editar habilidade' : 'Nova habilidade'} back={back} Fields={AbilityFields} parseForm={abilityFromForm}></RecordEditor>;
}
