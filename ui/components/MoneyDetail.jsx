import Icon from './Icon.jsx';
import Button from './Button.jsx';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';

export default function MoneyDetail({ record }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function remove() {
    if (!window.confirm(`Excluir o tipo de dinheiro “${record.data.name || 'Sem nome'}”?`)) return;
    setBusy(true); setError('');
    try { await api('money/' + encodeURIComponent(record._id), 'DELETE', undefined, { revision: record.revision ?? 0 }); navigate('/arquivo/homebrews?category=money'); }
    catch (failure) { if (failure instanceof Response) navigate('/'); else setError(failure.message); }
    finally { setBusy(false); }
  }
  return <>
    <Link to="/arquivo/homebrews?category=money"><Icon name="back" size="auxiliary" /> Tipos de dinheiro no Homebrew</Link>
    <h1>{record.data.name || 'Tipo de dinheiro sem nome'}</h1>
    <p className="money-description">{record.data.desc || 'Sem descrição.'}</p>
    <p>A quantidade deste tipo de dinheiro é registrada individualmente em cada personagem.</p>
    {error && <p role="alert">{error}</p>}
    {record.canEdit && <><p>Remova este tipo de dinheiro das fichas antes de excluí-lo do Homebrew.</p>
      <div className="dossier-actions">{!busy && <Link to={'/dinheiro/' + record._id + '/editar'}>Editar tipo de dinheiro</Link>}
        <Button type="button" className="secondary" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Excluir tipo de dinheiro'}</Button>
      </div></>}
  </>;
}
