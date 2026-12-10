import React from 'react';
import { useLoaderData } from 'react-router';
import { api } from '../api';
import RecordEditor from '../components/RecordEditor.jsx';
import { RitualRecordFields } from '../components/RitualFields';
import { ritualRecordFromForm } from '../components/ritual.js';

export async function loader({ params }) {
  if (!params.id) return null;
  const record = await api('homebrews/' + encodeURIComponent(params.id));
  if (record.data.category !== 'ritual') throw new Response('Ritual indisponível', { status: 404 });
  return record;
}

export default function Editor() {
  const record = useLoaderData();
  const back = record ? '/ficha/homebrews/' + record._id : '/arquivo/homebrews?category=ritual';
  return <RecordEditor key={record?._id ?? 'new'} record={record} kind="homebrews"
    title={record ? 'Editar ritual' : 'Novo ritual'} back={back} Fields={RitualRecordFields} parseForm={ritualRecordFromForm}></RecordEditor>;
}
