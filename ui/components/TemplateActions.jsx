import Icon from './Icon.jsx';
import Button from './Button.jsx';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';

export default function TemplateActions({ record, kind }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const isPublic = record.visibility === 'public';
  const source = record.source ?? record.data.extras?.source;
  async function perform() {
    setBusy(true); setError('');
    try {
      const saved = isPublic ? await api('public/' + record._id + '/copy', 'POST')
        : await api('public', 'POST', { kind, recordId: record._id });
      navigate('/ficha/' + (isPublic ? saved.kind : 'public') + '/' + saved._id);
    } catch (failure) { if (failure instanceof Response) navigate('/'); else setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="template-actions">
    {source?.type === 'book' && <p>Fonte: {source.title}, p. {source.page}{source.continuationPage ? ` (continua na p. ${source.continuationPage})` : ''} · numeração impressa.</p>}
    {isPublic ? <>
      <p>Modelo público. Crie uma cópia pessoal para editar.</p>
      <Link to="/arquivo/public"><Icon name="back" size="auxiliary" /> Modelos públicos</Link>
    </> : record.canEdit && <p>Ao publicar, uma cópia deste registro ficará disponível para todos os usuários.</p>}
    {(isPublic || record.canEdit) && <p><Button type="button" disabled={busy} onClick={perform}>
      {busy ? 'Salvando…' : isPublic ? record.kind === 'threats' ? 'Copiar para minhas ameaças' : 'Copiar para meu Homebrew' : 'Publicar como modelo'}
    </Button></p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
