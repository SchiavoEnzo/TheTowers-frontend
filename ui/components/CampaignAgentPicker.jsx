import Button from './Button.jsx';
import React, { useEffect, useState } from 'react';
import { Form, Link, useNavigate } from 'react-router';
import { api, recordName } from '../api';
import { addAgentOptions } from './campaign.js';

export default function CampaignAgentPicker({ excludeIds = [], busy, submitLabel = 'Adicionar agente', action, children }) {
  const navigate = useNavigate();
  const [request, setRequest] = useState({ q: '', before: '' });
  const [records, setRecords] = useState([]), [next, setNext] = useState('');
  const [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (request.q) query.set('q', request.q);
    if (request.before) query.set('before', request.before);
    api('agents?' + query).then((page) => {
      if (!active) return;
      setRecords((previous) => addAgentOptions(request.before ? previous : [], page));
      setNext(page.length === 100 ? page.at(-1)._id : '');
    }).catch((failure) => {
      if (!active) return;
      if (failure instanceof Response) navigate('/'); else setError(failure.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, navigate]);
  const available = addAgentOptions([], records, excludeIds);
  return <div className="campaign-agent-picker">
    <form onSubmit={(event) => {
      event.preventDefault(); setLoading(true); setError(''); setSelected('');
      setRequest({ q: new FormData(event.currentTarget).get('q').trim(), before: '' });
    }}>
      <label>Pesquisar meus agentes<input name="q" maxLength={100} disabled={busy || loading} /></label>
      <Button disabled={busy || loading}>Pesquisar</Button>
    </form>
    {loading && <p role="status">Carregando seus agentes…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !available.length && <p>Nenhum agente disponível nesta página. Você pode pesquisar outro nome, carregar mais resultados ou <Link to="/agentes/novo">criar um agente</Link>.</p>}
    {!!available.length && <Form method="post" action={action}>
      {children}<input type="hidden" name="intent" value="add-agent" />
      <label>Agente para a campanha<select name="agent" required value={available.some(({ _id }) => _id === selected) ? selected : ''}
        onChange={(event) => setSelected(event.target.value)} disabled={busy || loading}>
        <option value="">Selecione um agente seu</option>
        {available.map((record) => <option key={record._id} value={record._id}>{recordName(record.data)}</option>)}
      </select></label>
      <Button disabled={busy || loading || !available.some(({ _id }) => _id === selected)}>{submitLabel}</Button>
    </Form>}
    {next && <Button type="button" className="secondary" disabled={busy || loading} onClick={() => {
      setLoading(true); setError(''); setRequest({ ...request, before: next });
    }}>Carregar mais agentes</Button>}
  </div>;
}
