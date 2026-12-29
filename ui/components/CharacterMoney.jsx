import Button from './Button.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { moneyTypeFromForm, newMoneyTypeId, parseMoneyAmount } from './money.js';
import DossierAddition from './DossierAddition.jsx';
import MoneyTypeFields from './MoneyTypeFields.jsx';

const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 20 });

function MoneyAmountField({ value = 0, disabled }) {
  return <label>Quantidade<input name="amount" type="number" min="0" max={Number.MAX_SAFE_INTEGER}
    step="any" required disabled={disabled} defaultValue={value} /></label>;
}

function MoneyAddition({ ids, busy, onChange, onClose }) {
  const creationIds = useRef(new Map());

  async function submit(form, { record, catalog } = {}) {
    const amount = parseMoneyAmount(form.get('amount'));
    if (catalog === 'homebrews') {
      if (await onChange({ id: record._id, amount })) onClose();
      return;
    }
    const preview = record?.data ?? moneyTypeFromForm(form);
    const creation = record ? { source: 'public', templateId: record._id } : { source: 'new', data: preview };
    const sourceKey = record?._id ?? 'new';
    if (!creationIds.current.has(sourceKey)) creationIds.current.set(sourceKey, newMoneyTypeId());
    if (await onChange({ id: creationIds.current.get(sourceKey), amount, creation, preview })) onClose();
  }

  return <DossierAddition category="money" label="moeda" originLabel="Origem da moeda" createLabel="Criar um novo tipo de moeda"
    busy={busy} excludeIds={ids} Fields={MoneyTypeFields} preview={(data) => <p className="money-description">{data.desc}</p>}
    extraFields={(disabled) => <MoneyAmountField disabled={disabled} />}
    onCreate={submit} onImport={(record, form, catalog) => submit(form, { record, catalog })} onCancel={onClose} />;
}

export default function CharacterMoney({ ids, balances, pending, canEdit, busy, onChange, onFormStateChange }) {
  const navigate = useNavigate();
  const [types, setTypes] = useState([]);
  const [mode, setMode] = useState(null);
  const [error, setError] = useState('');
  const idsKey = JSON.stringify(ids.filter((id) => !pending.some((entry) => entry.id === id)));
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

  function open(id) { setMode({ id }); setError(''); onFormStateChange(true); }
  function close() { setMode(null); setError(''); onFormStateChange(false); }
  async function editAmount(event) {
    event.preventDefault();
    try {
      setError('');
      const amount = parseMoneyAmount(new FormData(event.currentTarget).get('amount'));
      if (await onChange({ id: mode.id, amount })) close();
    } catch (failure) { setError(failure.message); }
  }
  const allTypes = [...types, ...pending.map(({ id, preview }) => ({ _id: id, data: preview, pending: true }))];
  return <div className="character-money">
    <div className="dossier-section-heading"><h3>Dinheiro do personagem</h3>
      {canEdit && !mode && <Button type="button" disabled={busy || ids.length >= 500} onClick={() => open(null)}>Adicionar dinheiro</Button>}
    </div>
    {canEdit && <p><Link to="/arquivo/homebrews?category=money">Consultar tipos de dinheiro no Homebrew →</Link></p>}
    {!ids.length && <p>Nenhum dinheiro adicionado ao personagem.</p>}
    {!!ids.length && !allTypes.length && <p role="status">Carregando tipos de dinheiro…</p>}
    {allTypes.map((type) => <div className="money-entry" key={type._id}>
      <h4>{type.unavailable ? 'Tipo de dinheiro indisponível' : type.data.name || 'Tipo sem nome'}</h4>
      <p className="money-amount">{balances[type._id] === undefined ? 'Quantidade não informada' : format.format(balances[type._id])}</p>
      {!type.unavailable && <p className="money-description">{type.data.desc}</p>}
      {canEdit && <div className="dossier-actions">
        {!type.unavailable && !type.pending && <Link to={'/ficha/money/' + type._id}>Consultar tipo</Link>}
        <Button type="button" className="secondary" disabled={busy || !!mode || type.unavailable} onClick={() => open(type._id)}>Editar quantia</Button>
        <Button type="button" className="secondary" disabled={busy || !!mode || type.unavailable} onClick={async () => {
          if (window.confirm('Remover este dinheiro do personagem?')) await onChange({ id: type._id, remove: true });
        }}>Remover dinheiro</Button>
      </div>}
    </div>)}
    {mode && !mode.id && <MoneyAddition ids={ids} busy={busy} onChange={onChange} onClose={close} />}
    {mode?.id && <div className="money-editor">
      <h4>Editar quantia do personagem</h4>
      <form className="money-amount-form" key={mode.id} onSubmit={editAmount}>
        <MoneyAmountField value={balances[mode.id]} disabled={busy} />
        <div className="dossier-actions"><Button disabled={busy}>Aplicar quantia</Button>
          <Button type="button" className="secondary" disabled={busy} onClick={close}>Cancelar</Button></div>
      </form>
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
