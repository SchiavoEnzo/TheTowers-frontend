import React from 'react';
import { useLoaderData } from 'react-router';
import { api } from '../api';
import RecordEditor from '../components/RecordEditor.jsx';
import ObjectFields from '../components/ObjectFields';
import { objectFromForm } from '../components/object.js';

export const loader = ({ params }) => params.id ? api('objects/' + encodeURIComponent(params.id)) : null;

export default function Editor() {
  const record = useLoaderData();
  const back = record ? '/ficha/objects/' + record._id : '/arquivo/homebrews?category=object';
  return <RecordEditor key={record?._id ?? 'new'} record={record} kind="objects"
    title={record ? 'Editar objeto' : 'Novo objeto'} back={back} Fields={ObjectFields} parseForm={objectFromForm}><p>Os campos com * são obrigatórios.</p></RecordEditor>;
}
