import Button from './Button.jsx';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, recordName } from '../api';

function AdditionForm({ busy, children, onSubmit }) {
  const [error, setError] = useState('');
  return <form className="dossier-entry-form" onSubmit={async (event) => {
    event.preventDefault();
    setError('');
    try { await onSubmit(new FormData(event.currentTarget)); }
    catch (failure) { setError(failure.message); }
  }}>
    {children}
    {error && <p role="alert">{error}</p>}
    <Button disabled={busy}>Adicionar à ficha</Button>
  </form>;
}

function CatalogPicker({ catalog, category, label, busy, excludeIds, preview, extraFields, onImport }) {
  const navigate = useNavigate();
  const [request, setRequest] = useState({ q: '', before: '' });
  const [records, setRecords] = useState([]);
  const [nextPage, setNextPage] = useState('');
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ category });
    if (request.q) params.set('q', request.q);
    if (request.before) params.set('before', request.before);
    api(`${catalog}?${params}`).then((page) => {
      if (!active) return;
      setRecords((previous) => request.before ? [...previous, ...page] : page);
      setNextPage(page.length === 100 ? page.at(-1)._id : '');
    }).catch((failure) => {
      if (!active) return;
      if (failure instanceof Response) navigate('/');
      else setError(failure.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [catalog, category, request, navigate]);

  function load(q, before = '') {
    setLoading(true);
    setError('');
    setRequest({ q, before });
  }

  const available = excludeIds ? records.filter(({ _id }) => !excludeIds.includes(_id)) : records;
  const record = available.find(({ _id }) => _id === selected);
  return <>
    <form className="dossier-entry-form" onSubmit={(event) => {
      event.preventDefault();
      const q = new FormData(event.currentTarget).get('q').trim();
      setSelected('');
      setRecords([]);
      setNextPage('');
      load(q);
    }}>
      <label>{`Pesquisar ${label} pelo nome`}<input name="q" maxLength={100} disabled={busy || loading} /></label>
      <Button disabled={busy || loading}>Pesquisar</Button>
      {loading && <p role="status">Carregando resultados…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !available.length && <p>Nenhum resultado disponível.</p>}
      {available.length > 0 && <label>{`Selecionar ${label}`}
        <select value={selected} onChange={(event) => setSelected(event.target.value)} disabled={busy || loading}>
          <option value="">Selecione uma opção</option>
          {available.map(({ _id, data }) => <option key={_id} value={_id}>{recordName(data)}</option>)}
        </select>
      </label>}
      {nextPage && <Button type="button" className="secondary" disabled={busy || loading}
        onClick={() => load(request.q, nextPage)}>Carregar mais resultados</Button>}
    </form>
    {record && <AdditionForm key={record._id} busy={busy || loading} onSubmit={(form) => onImport(record, form, catalog)}>
      <div className="dossier-catalog-preview"><h3>{recordName(record.data)}</h3>{preview(record.data)}</div>
      {extraFields && extraFields(busy || loading, record)}
    </AdditionForm>}
  </>;
}

export default function DossierAddition({ category, label, originLabel, createLabel, busy, excludeIds,
  Fields, preview, extraFields, onCreate, onImport, onCancel }) {
  const [source, setSource] = useState('');
  return <div className="dossier-addition">
    <div className="dossier-actions">
      <label>{originLabel}<select value={source} disabled={busy} onChange={(event) => setSource(event.target.value)}>
        <option value="">Selecione uma opção</option>
        <option value="new">{createLabel}</option>
        <option value="homebrews">Adicionar do Homebrew</option>
        <option value="public">Adicionar dos Modelos públicos</option>
      </select></label>
      <Button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancelar adição</Button>
    </div>
    {source === 'new' && <AdditionForm busy={busy} onSubmit={onCreate}>
      <Fields disabled={busy} />
      {extraFields && extraFields(busy)}
    </AdditionForm>}
    {['homebrews', 'public'].includes(source) && <CatalogPicker key={source} catalog={source}
      category={category} label={label} busy={busy} excludeIds={source === 'homebrews' ? excludeIds : undefined}
      preview={preview} extraFields={extraFields} onImport={onImport} />}
  </div>;
}
