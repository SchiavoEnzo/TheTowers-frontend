import Icon from './Icon.jsx';
import Button from './Button.jsx';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { RitualValues } from './RitualFields';

export default function RitualDetail({ record }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function remove() {
    if (!window.confirm(`Excluir o ritual “${record.data.name}”?`)) return;
    setBusy(true); setError('');
    try {
      await api('homebrews/' + encodeURIComponent(record._id), 'DELETE', undefined, { revision: record.revision ?? 0 });
      navigate('/arquivo/homebrews?category=ritual');
    } catch (failure) {
      if (failure instanceof Response) navigate('/');
      else setError(failure.message);
    } finally { setBusy(false); }
  }
  return <>
    <Link to="/arquivo/homebrews?category=ritual"><Icon name="back" size="auxiliary" /> Rituais</Link>
    <h1>{record.data.name}</h1>
    <p className="ritual-description">{record.data.desc}</p>
    <RitualValues entry={record.data} />
    {error && <p role="alert">{error}</p>}
    {record.canEdit && <div className="dossier-actions">
      {!busy && <Link to={'/rituais/' + record._id + '/editar'}>Editar ritual</Link>}
      <Button type="button" className="secondary" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Excluir ritual'}</Button>
    </div>}
  </>;
}
