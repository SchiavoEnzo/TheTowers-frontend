import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api';
import AbilityFields from './AbilityFields.jsx';
import AbilityValues from './AbilityValues.jsx';
import { abilityFromForm, dossierAbility } from './ability.js';

function AbilityCatalogForm({ catalog, busy, onAdd }) {
  const navigate = useNavigate();
  const [request, setRequest] = useState({ q: '', before: '' });
  const [records, setRecords] = useState([]);
  const [nextPage, setNextPage] = useState('');
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ category: 'ability' });
    if (request.q) params.set('q', request.q);
    if (request.before) params.set('before', request.before);
    api(`${catalog}?${params}`).then((page) => {
      if (!active) return;
      const abilities = page.filter(({ data }) => data.category === 'ability');
      setRecords((previous) => request.before ? [...previous, ...abilities] : abilities);
      setNextPage(page.length === 100 ? page.at(-1)._id : '');
    }).catch((failure) => {
      if (!active) return;
      if (failure instanceof Response) navigate('/');
      else setError(failure.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [catalog, request, navigate]);

  function load(q, before = '') {
    setLoading(true);
    setError('');
    setRequest({ q, before });
  }

  const record = records.find(({ _id }) => _id === selected);
  return <form className="dossier-entry-form" onSubmit={(event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    setSelected('');
    setRecords([]);
    setNextPage('');
    load(q);
  }}>
    <label>Pesquisar habilidade pelo nome<input name="q" maxLength={100} disabled={busy || loading} /></label>
    <button disabled={busy || loading}>Pesquisar</button>
    {loading && <p role="status">Carregando habilidades…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !records.length && <p>Nenhuma habilidade encontrada.</p>}
    {records.length > 0 && <label>Habilidade para adicionar
      <select value={selected} onChange={(event) => setSelected(event.target.value)} disabled={busy || loading}>
        <option value="">Selecione uma habilidade</option>
        {records.map(({ _id, data }) => <option key={_id} value={_id}>{data.name}</option>)}
      </select>
    </label>}
    {nextPage && <button type="button" className="secondary" disabled={busy || loading}
      onClick={() => load(request.q, nextPage)}>Carregar mais habilidades</button>}
    {record && <div className="dossier-ability-preview"><h3>{record.data.name}</h3><AbilityValues data={record.data} /></div>}
    {records.length > 0 && <button type="button" disabled={busy || loading || !record}
      onClick={() => onAdd(dossierAbility(record.data, record.source))}>Adicionar à ficha</button>}
  </form>;
}

export default function CharacterAbilityForm({ busy, onAdd, onCancel }) {
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  return <div className="dossier-ability-form">
    <div className="dossier-actions">
      <label>Origem da habilidade<select value={source} disabled={busy} onChange={(event) => {
        setSource(event.target.value); setError('');
      }}>
        <option value="">Selecione uma opção</option>
        <option value="new">Criar uma nova habilidade</option>
        <option value="homebrews">Adicionar do Homebrew</option>
        <option value="public">Adicionar dos Modelos públicos</option>
      </select></label>
      <button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancelar adição</button>
    </div>
    {source === 'new' && <form className="dossier-entry-form" onSubmit={(event) => {
      event.preventDefault();
      try {
        setError('');
        onAdd(dossierAbility(abilityFromForm(new FormData(event.currentTarget))));
      } catch (failure) { setError(failure.message); }
    }}>
      <AbilityFields disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>Adicionar à ficha</button>
    </form>}
    {['homebrews', 'public'].includes(source) && <AbilityCatalogForm key={source} catalog={source} busy={busy} onAdd={onAdd} />}
  </div>;
}
