import Icon from './Icon.jsx';
import Button from './Button.jsx';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { ObjectValues } from './ObjectFields';

export default function ObjectDetail({ record }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function remove() {
    if (!window.confirm(`Excluir o objeto “${record.data.caractheristics.name}”?`)) return;
    setBusy(true); setError('');
    try {
      await api('objects/' + encodeURIComponent(record._id), 'DELETE', undefined, { revision: record.revision ?? 0 });
      navigate('/arquivo/homebrews?category=object');
    } catch (failure) {
      if (failure instanceof Response) navigate('/');
      else setError(failure.message);
    } finally { setBusy(false); }
  }
  return <>
    <Link to="/arquivo/homebrews?category=object"><Icon name="back" size="auxiliary" /> Objetos no Homebrew</Link>
    <h1>{record.data.caractheristics.name}</h1>
    <ObjectValues data={record.data} />
    {error && <p role="alert">{error}</p>}
    {record.canEdit && <>
      <p>Para excluir um objeto vinculado, primeiro desvincule-o das fichas que o utilizam e salve as alterações.</p>
      <div className="dossier-actions">{!busy && <Link to={'/objetos/' + record._id + '/editar'}>Editar objeto</Link>}
        <Button type="button" className="secondary" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Excluir objeto'}</Button>
      </div>
    </>}
  </>;
}
