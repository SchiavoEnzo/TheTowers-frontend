import React from 'react';
import { useLoaderData } from 'react-router';
import { api } from '../api';
import RecordEditor from '../components/RecordEditor.jsx';
import MoneyTypeFields from '../components/MoneyTypeFields.jsx';
import { moneyTypeFromForm } from '../components/money.js';

export const loader = ({ params }) => params.id ? api('money/' + encodeURIComponent(params.id)) : null;

export default function Editor() {
  const record = useLoaderData();
  const back = record ? '/ficha/money/' + record._id : '/arquivo/homebrews?category=money';
  return <RecordEditor key={record?._id ?? 'new'} record={record} kind="money"
    title={record ? 'Editar tipo de dinheiro' : 'Novo tipo de dinheiro'} back={back} Fields={MoneyTypeFields} parseForm={moneyTypeFromForm}><p>As quantidades são definidas separadamente no inventário de cada personagem.</p></RecordEditor>;
}
