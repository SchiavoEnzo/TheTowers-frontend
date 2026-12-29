import Button from './Button.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, recordName } from '../api';
import { ObjectValues } from './ObjectFields';

export function useLinkedObjects(ids) {
  const navigate = useNavigate();
  const [linked, setLinked] = useState([]);
  const idsKey = JSON.stringify(ids);
  useEffect(() => {
    let active = true;
    setLinked([]);
    Promise.all(JSON.parse(idsKey).map(async (id) => {
      try { return await api('objects/' + encodeURIComponent(id)); }
      catch (failure) {
        if (failure instanceof Response && active) navigate('/');
        return { _id: id, unavailable: true };
      }
    })).then((records) => { if (active) setLinked(records); });
    return () => { active = false; };
  }, [idsKey, navigate]);
  const current = new Map(linked.map((record) => [record._id, record]));
  return ids.map((id) => current.get(id));
}

export default function LinkedObjects({ ids, linkedItems, canEdit, busy, onChange }) {
  const navigate = useNavigate();
  const [options, setOptions] = useState([]);
  const [error, setError] = useState(''), [loading, setLoading] = useState(false), [selected, setSelected] = useState('');
  async function search(event) {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get('q');
    setLoading(true); setError('');
    try { setOptions(await api('objects?' + new URLSearchParams({ q: query }))); setSelected(''); }
    catch (failure) { if (failure instanceof Response) navigate('/'); else setError(failure.message); }
    finally { setLoading(false); }
  }
  const available = options.filter((record) => !ids.includes(record._id));
  return <div className="dossier-linked">
    <h3>Objetos vinculados · {ids.length}</h3>
    {canEdit && <>
      <Link to="/arquivo/homebrews?category=object">Gerenciar objetos no Homebrew →</Link>
      <form className="object-link-form" onSubmit={search}>
        <label>Pesquisar objetos cadastrados<input name="q" maxLength={100} disabled={busy || loading} /></label>
        <Button disabled={busy || loading}>{loading ? 'Pesquisando…' : 'Pesquisar objetos'}</Button>
        <label>Objeto para vincular<select value={selected} onChange={(event) => setSelected(event.target.value)} disabled={busy || loading}>
          <option value="">Selecione um objeto</option>{available.map((record) => <option key={record._id} value={record._id}>{recordName(record.data)}</option>)}
        </select></label>
        <Button type="button" disabled={busy || loading || !selected || ids.includes(selected) || ids.length >= 500} onClick={() => {
          onChange([...ids, selected]); setSelected('');
        }}>Vincular objeto</Button>
        <p>Pesquise pelo nome para localizar objetos no catálogo. Até 100 resultados por busca.</p>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    {!ids.length && <p>Nenhum objeto vinculado.</p>}
    {linkedItems.some((record) => !record) && <p role="status">Carregando objetos…</p>}
    {linkedItems.filter(Boolean).map((record) => <div className="dossier-entry" key={record._id}>
      <h3>{record.unavailable ? 'Objeto indisponível' : recordName(record.data)}</h3>
      {!record.unavailable && <><ObjectValues data={record.data} />
        {canEdit && <p><Link to={'/ficha/objects/' + record._id}>Abrir objeto para editar ou excluir →</Link></p>}</>}
      {canEdit && <Button type="button" className="secondary" disabled={busy} onClick={() => {
        if (window.confirm('Desvincular este objeto da ficha? O objeto continuará no catálogo.')) onChange(ids.filter((id) => id !== record._id));
      }}>Desvincular objeto</Button>}
    </div>)}
  </div>;
}
