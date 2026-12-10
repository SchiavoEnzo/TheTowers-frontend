import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import EditConflict from './EditConflict.jsx';
import UnsavedChanges, { useUnsavedChanges } from './UnsavedChanges.jsx';

export default function RecordEditor({ record, kind, title, back, Fields, parseForm, children }) {
  const navigate = useNavigate();
  // Freeze the snapshot that produced the form; loader revalidation must never
  // silently attach a newer revision to values typed against an older record.
  const [base, setBase] = useState(record), [initial, setInitial] = useState(record?.data);
  const [formKey, setFormKey] = useState(0), [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [conflict, setConflict] = useState(null);
  const guard = useUnsavedChanges(dirty || !!conflict);
  const path = base ? `${kind}/${encodeURIComponent(base._id)}` : kind;
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(''); setNotice('');
    try {
      const data = parseForm(form, base?.data);
      try {
        const saved = await api(path, base ? 'PUT' : 'POST', data, base ? { revision: base.revision ?? 0 } : {});
        guard.allowNavigation(); setDirty(false);
        navigate(`/ficha/${kind}/${saved._id}`);
      } catch (failure) {
        if (failure.status === 412) setConflict({ base: base.data, local: data });
        throw failure;
      }
    } catch (failure) {
      setError(failure instanceof Response ? 'Sua sessão expirou. Seu rascunho continua aqui; entre novamente antes de salvar.' : failure.message);
    } finally { setBusy(false); }
  }
  return <>
    <UnsavedChanges blocker={guard.blocker} />
    <Link to={back}>← Voltar</Link><h1>{title}</h1>
    {conflict && <EditConflict path={path} {...conflict} onResolve={(latest, data) => {
      setBase(latest); setInitial(data); setFormKey((key) => key + 1); setDirty(true); setConflict(null);
      setError(''); setNotice('Alterações reunidas. Revise o formulário e salve quando estiver pronto.');
    }} />}
    {notice && <p role="status">{notice}</p>}
    <form onSubmit={submit} onChangeCapture={() => setDirty(true)} key={formKey}>
      {children}<Fields initial={initial} disabled={busy || !!conflict} />
      {error && <p role="alert">{error}</p>}
      <div className="dossier-actions"><button disabled={busy || !!conflict}>{busy ? 'Salvando…' : 'Salvar'}</button><Link to={back}>Cancelar</Link></div>
    </form>
  </>;
}
