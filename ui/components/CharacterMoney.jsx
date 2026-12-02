import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { parseMoneyAmount } from './money.js';

const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 20 });

export default function CharacterMoney({ ids, balances, canEdit, busy, onChange, onFormStateChange }) {
  const navigate = useNavigate();
  const [types, setTypes] = useState([]), [options, setOptions] = useState([]);
  const [mode, setMode] = useState(null), [selected, setSelected] = useState('');
  const [error, setError] = useState(''), [loading, setLoading] = useState(false);
  const idsKey = JSON.stringify(ids);
  useEffect(() => {
    let active = true;
    setTypes([]);
    Promise.all(JSON.parse(idsKey).map(async (id) => {
      try { return await api('money/' + encodeURIComponent(id)); }
      catch (failure) {
        if (failure instanceof Response && active) navigate('/');
        return { _id: id, unavailable: true };
      }
    })).then((records) => { if (active) setTypes(records); });
    return () => { active = false; };
  }, [idsKey, navigate]);
  function open(id) { setMode({ id }); setError(''); setSelected(''); onFormStateChange(true); }
  function close() { setMode(null); setError(''); onFormStateChange(false); }
  async function search(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('money-query');
    setLoading(true); setError('');
    try { setOptions(await api('money?' + new URLSearchParams({ q }))); setSelected(''); }
    catch (failure) { if (failure instanceof Response) navigate('/'); else setError(failure.message); }
    finally { setLoading(false); }
  }
  async function submit(event) {
    event.preventDefault();
    try {
      setError('');
      const amount = parseMoneyAmount(new FormData(event.currentTarget).get('amount'));
      if (await onChange({ id: mode.id || selected, amount })) close();
    } catch (failure) { setError(failure.message); }
  }
  return <div className="character-money">
    <div className="dossier-section-heading"><h3>Dinheiro do personagem</h3>
      {canEdit && !mode && <button type="button" disabled={busy || ids.length >= 500} onClick={() => open(null)}>Adicionar dinheiro</button>}
    </div>
    {canEdit && <p><Link to="/arquivo/homebrews?category=money">Consultar e criar tipos de dinheiro no Homebrew →</Link></p>}
    {!ids.length && <p>Nenhum dinheiro adicionado ao personagem.</p>}
    {!!ids.length && !types.length && <p role="status">Carregando tipos de dinheiro…</p>}
    {types.map((type) => <div className="money-entry" key={type._id}>
      <h4>{type.unavailable ? 'Tipo de dinheiro indisponível' : type.data.name || 'Tipo sem nome'}</h4>
      <p className="money-amount">{balances[type._id] === undefined ? 'Quantidade não informada' : format.format(balances[type._id])}</p>
      {!type.unavailable && <p className="money-description">{type.data.desc}</p>}
      {canEdit && <div className="dossier-actions">
        {!type.unavailable && <><Link to={'/ficha/money/' + type._id}>Consultar tipo</Link>
          <button type="button" className="secondary" disabled={busy || !!mode} onClick={() => open(type._id)}>Editar quantia</button></>}
        <button type="button" className="secondary" disabled={busy || !!mode || type.unavailable} onClick={async () => {
          if (window.confirm('Remover este dinheiro do personagem? O tipo continuará no Homebrew.')) await onChange({ id: type._id, remove: true });
        }}>Remover dinheiro</button>
      </div>}
    </div>)}
    {mode && <div className="money-editor">
      <h4>{mode.id ? 'Editar quantia do personagem' : 'Adicionar dinheiro ao personagem'}</h4>
      {!mode.id && <form className="money-search-form" onSubmit={search}>
        <label>Pesquisar tipos de dinheiro<input name="money-query" maxLength={100} disabled={busy || loading} /></label>
        <button disabled={busy || loading}>{loading ? 'Pesquisando…' : 'Pesquisar tipos'}</button>
        <p>Até 100 resultados por busca.</p>
      </form>}
      <form className="money-amount-form" key={mode.id || 'add'} onSubmit={submit}>
        {!mode.id && <label>Tipo de dinheiro<select name="money-type" required value={selected} disabled={busy || loading} onChange={(event) => setSelected(event.target.value)}>
          <option value="">Selecione um tipo</option>{options.filter((type) => !ids.includes(type._id)).map((type) => <option key={type._id} value={type._id}>{type.data.name || 'Tipo sem nome'}</option>)}
        </select></label>}
        <label>Quantidade<input name="amount" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="any" required disabled={busy || loading} defaultValue={mode.id ? balances[mode.id] ?? 0 : 0} /></label>
        <div className="dossier-actions"><button disabled={busy || loading || !mode.id && (!selected || ids.includes(selected))}>{mode.id ? 'Aplicar quantia' : 'Adicionar quantia'}</button>
          <button type="button" className="secondary" disabled={busy} onClick={close}>Cancelar</button></div>
      </form>
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
