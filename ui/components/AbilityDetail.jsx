import Icon from './Icon.jsx';
import Button from './Button.jsx';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import AbilityValues from './AbilityValues.jsx';

export default function AbilityDetail({ record }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function remove() {
    if (!window.confirm(`Excluir a habilidade “${record.data.name}”?`)) return;
    setBusy(true); setError('');
    try { await api('homebrews/' + record._id, 'DELETE', undefined, { revision: record.revision ?? 0 }); navigate('/arquivo/homebrews?category=ability'); }
    catch (failure) { if (failure instanceof Response) navigate('/'); else setError(failure.message); }
    finally { setBusy(false); }
  }
  return <>
    <Link to="/arquivo/homebrews?category=ability"><Icon name="back" size="auxiliary" /> Habilidades no Homebrew</Link>
    <h1>{record.data.name}</h1>
    <AbilityValues data={record.data} />
    {error && <p role="alert">{error}</p>}
    {record.canEdit && <div className="dossier-actions">
      <Link to={'/habilidades/' + record._id + '/editar'}>Editar habilidade</Link>
      <Button type="button" className="secondary" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Excluir habilidade'}</Button>
    </div>}
  </>;
}
