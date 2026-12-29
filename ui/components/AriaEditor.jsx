import Button from './Button.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import EditConflict from './EditConflict.jsx';
import UnsavedChanges, { useUnsavedChanges } from './UnsavedChanges.jsx';
import { downloadDraft, equalEditValue } from './editing.js';
import AriaBlockEditor from './AriaBlockEditor.jsx';
import { canonNames, kindNames, blankEntity } from './aria.js';

export function emptyResource(type, entityId) {
  return { entities: blankEntity(), chapters: { entityId, title: '', order: 0, blocks: [] },
    facts: { entityId: entityId || '', title: '', statement: '', status: 'PROPOSED', perspective: 'objective', knowledge: 'secret', sourceIds: [], justification: '' },
    relations: { from: entityId || '', to: '', type: '', note: '', fictionalPeriod: '', sourceIds: [] },
    media: { title: '', alt: '', description: '', caption: '', author: '', origin: '', category: '', status: 'UNKNOWN', entityIds: [] } }[type];
}
export default function AriaEditor({ type, record, entities, assets, categories, onSaved, onClose, entityId }) {
  const [base, setBase] = useState(record || { data: emptyResource(type, entityId) }), [draft, setDraft] = useState(() => structuredClone(record?.data || emptyResource(type, entityId)));
  const [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [auto, setAuto] = useState(false), [conflict, setConflict] = useState(null), [history, setHistory] = useState(null), [comparison, setComparison] = useState(null), [epoch, setEpoch] = useState(0);
  const [automaticSaving, setAutomaticSaving] = useState(false);
  const saving = useRef(false), lastSave = useRef(0), current = useRef(draft); current.current = draft;
  const dirty = !equalEditValue(base.data, draft), guard = useUnsavedChanges(dirty);
  const update = (key, value) => setDraft((previous) => ({ ...previous, [key]: value }));
  function reset(row) { setBase(row); setDraft(structuredClone(row.data)); setEpoch((n) => n + 1); setHistory(null); setComparison(null); onSaved(row); }
  function failure(e) { setError(e instanceof Response ? 'Sua sessão expirou. Baixe o rascunho antes de entrar novamente.' : e.message); }
  async function save(automatic = false) {
    if (saving.current || conflict) return;
    const submitted = structuredClone(current.current), before = base;
    saving.current = true; setAutomaticSaving(automatic); setBusy(true); setError(''); setNotice('');
    try {
      const row = await api('aria/' + type + (before._id ? '/' + before._id : ''), before._id ? 'PUT' : 'POST', { data: submitted, reason }, { revision: before._id ? before.revision : undefined });
      setBase(row); setDraft((value) => equalEditValue(value, submitted) ? row.data : value);
      setNotice(equalEditValue(current.current, submitted) ? (automatic ? 'Rascunho salvo automaticamente.' : 'Rascunho salvo.') : 'Uma revisão foi salva; suas alterações mais recentes continuam no rascunho.'); lastSave.current = Date.now(); setHistory(null);
      onSaved(row);
    } catch (e) {
      setAuto(false); failure(e);
      if (e.status === 412) setConflict({ base: before.data, local: structuredClone(current.current) });
    } finally { saving.current = false; setAutomaticSaving(false); setBusy(false); }
  }
  useEffect(() => {
    if (!auto || !dirty || !base._id || busy || conflict) return;
    const timer = setTimeout(() => save(true), Math.max(2000, 15000 - (Date.now() - lastSave.current)));
    return () => clearTimeout(timer);
  }, [auto, dirty, draft, busy, conflict, base.revision, reason]);
  async function command(action) {
    if (dirty) { setError('Salve o rascunho antes de publicar ou arquivar.'); return; }
    const justification = reason.trim(); if (!justification) { setError('Registre uma justificativa para publicar ou arquivar.'); return; }
    setBusy(true); setError('');
    try {
      const review = action === 'publish' ? await api(`aria/${type}/${base._id}/review`) : null;
      if (review && review.revision !== base.revision) throw new Error('A unidade mudou. Reabra a edição para revisar antes de publicar.');
      const details = review ? `Fixar esta revisão, ${review.chapters.length} capítulos, ${review.facts.length} afirmações e ${review.assets.length} imagens?\n${review.chapters.map((c) => c.title + ' · revisão ' + c.revision).join('\n')}\nA publicação permanece exclusiva do administrador.` : 'Arquivar esta unidade? O histórico será preservado.';
      if (!window.confirm(details)) return;
      reset(await api(`aria/${type}/${base._id}/${action}`, 'POST', { reason: justification, ...(review ? { manifest: review.signature } : {}) }, { revision: base.revision })); setNotice(action === 'publish' ? 'Revisão publicada internamente. O acesso continua exclusivo da conta administradora.' : 'Unidade arquivada.');
    }
    catch (e) { failure(e); } finally { setBusy(false); }
  }
  async function loadHistory(before, append = false) {
    try { const result = await api(`aria/${type}/${base._id}/revisions${before === undefined ? '' : '?before=' + before}`); setHistory((old) => ({ ...result, items: append ? [...old.items, ...result.items] : result.items })); }
    catch (e) { failure(e); }
  }
  async function restore(revision) {
    if (dirty && !window.confirm('Descartar o rascunho não salvo para restaurar esta revisão?')) return;
    if (!window.confirm('A restauração criará um novo rascunho e preservará a publicação atual. Continuar?')) return;
    setBusy(true); setAuto(false);
    try { reset(await api(`aria/${type}/${base._id}/restore`, 'POST', { revisionId: revision._id }, { revision: base.revision })); setNotice('Versão recuperada como novo rascunho.'); }
    catch (e) { failure(e); } finally { setBusy(false); }
  }
  const field = (key, label, multiline = false) => <label key={key}>{label}{multiline ? <textarea rows={4} value={draft[key] || ''} onChange={(e) => update(key, e.target.value)} /> : <input value={draft[key] || ''} onChange={(e) => update(key, e.target.value)} />}</label>;
  const select = (key, label, options, nullable = true) => <label key={key}>{label}<select aria-label={label} value={draft[key] || ''} onChange={(e) => update(key, e.target.value || (nullable ? null : ''))}><option value="">Selecione</option>{options.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>;
  const multi = (key, label, options) => <fieldset><legend>{label}</legend>{options.map((e) => <label key={e._id}><input type="checkbox" checked={(draft[key] || []).includes(e._id)} onChange={(event) => update(key, event.target.checked ? [...draft[key], e._id] : draft[key].filter((id) => id !== e._id))} />{e.data.title}</label>)}</fieldset>;
  const entityOptions = entities.filter((e) => e._id !== base._id).map((e) => [e._id, e.data.title]);
  return <section className="aria-editor"><UnsavedChanges blocker={guard.blocker} /><div className="aria-section-heading"><h2>{base._id ? 'Editar rascunho' : 'Novo cadastro'}</h2><Button type="button" className="secondary" disabled={busy} onClick={() => { if (!dirty || window.confirm('Descartar o rascunho não salvo?')) onClose(); }}>Fechar editor</Button></div>
    {error && <p role="alert" className="message error">{error}</p>}{notice && <p role="status">{notice}</p>}
    {conflict && <EditConflict path={`aria/${type}/${base._id}`} {...conflict} onResolve={(latest, merged) => { setBase(latest); setDraft(merged); setEpoch((n) => n + 1); setConflict(null); setError(''); }} />}
    <form onSubmit={(e) => { e.preventDefault(); save(); }}><fieldset disabled={busy && !automaticSaving}><legend>Conteúdo</legend>
      {['entities', 'chapters', 'facts', 'media'].includes(type) && <label>Título<input required maxLength={200} value={draft.title} onChange={(e) => update('title', e.target.value)} /></label>}
      {type === 'entities' && <>
        {select('kind', 'Tipo de entidade', Object.entries(kindNames), false)}{field('subtitle', 'Subtítulo')}{field('summary', 'Apresentação resumida', true)}
        <label>Nomes alternativos, um por linha<textarea value={draft.aliases.join('\n')} onChange={(e) => update('aliases', e.target.value.split('\n').filter(Boolean))} /></label>
        <label>Categoria<input list="aria-categories" value={draft.category} onChange={(e) => update('category', e.target.value)} /><datalist id="aria-categories">{categories.map((c) => <option key={c}>{c}</option>)}</datalist></label>
        {select('parentId', 'Pertence a / organização territorial', entityOptions)}{select('worldId', 'Mundo', entities.filter((e) => e.data.kind === 'world').map((e) => [e._id, e.data.title]))}
        {select('coverId', 'Imagem de apresentação', assets.map((e) => [e._id, e.data.title]))}{select('institutionId', 'Instituição responsável', entityOptions)}
        {field('realAuthor', 'Autor real')}{field('fictionalAuthor', 'Autor fictício')}{field('fictionalCreationDate', 'Data de criação da entidade (opcional)')}{field('fictionalDate', 'Data de início / acontecimento conhecida (opcional)')}{field('fictionalEndDate', 'Data de fim (opcional)')}<p>Informe datas ou anos do calendário fictício. Use o fim para intervalos; “hoje” mantém o limite presente em aberto.</p>
        <label>Perspectiva<select value={draft.perspective} onChange={(e) => update('perspective', e.target.value)}><option value="objective">Objetiva</option><option value="belief">Crença</option><option value="testimony">Testemunho</option><option value="interpretation">Interpretação</option></select></label>
        <label><input type="checkbox" checked={!!draft.recordRef} onChange={(e) => update('recordRef', e.target.checked ? { kind: 'agents', id: '' } : null)} />Vincular uma ficha ou campanha existente</label>
        {draft.recordRef && <><label>Tipo de registro<select value={draft.recordRef.kind} onChange={(e) => update('recordRef', { ...draft.recordRef, kind: e.target.value })}>{[['agents', 'Agente'], ['beings', 'Ser'], ['threats', 'Ameaça'], ['campaigns', 'Campanha'], ['locals', 'Local']].map(([k, label]) => <option value={k} key={k}>{label}</option>)}</select></label><label>ID do registro existente<input required pattern="[a-f0-9]{24}" value={draft.recordRef.id} onChange={(e) => update('recordRef', { ...draft.recordRef, id: e.target.value })} /></label><p>A vinculação exige acesso ao registro. A identidade narrativa permanece independente dos atributos de RPG.</p></>}
      </>}
      {type === 'chapters' && <>{select('entityId', 'Documento ou entidade', entityOptions, false)}<label>Ordem do capítulo<input type="number" min={0} value={draft.order} onChange={(e) => update('order', Number(e.target.value))} /></label><AriaBlockEditor blocks={draft.blocks} onChange={(blocks) => update('blocks', blocks)} entities={entities} assets={assets} epoch={epoch} /></>}
      {type === 'facts' && <>{select('entityId', 'Entidade', entityOptions, false)}{field('statement', 'Afirmação', true)}{select('status', 'Condição canônica', Object.entries(canonNames), false)}{select('perspective', 'Natureza', [['objective', 'Objetiva'], ['belief', 'Crença'], ['testimony', 'Testemunho'], ['interpretation', 'Interpretação']], false)}{select('knowledge', 'Conhecimento dentro da ficção', [['public', 'Público'], ['regional', 'Regional'], ['individual', 'Individual'], ['secret', 'Segredo']], false)}{multi('sourceIds', 'Fontes documentais', entities)}{field('justification', 'Justificativa editorial', true)}</>}
      {type === 'relations' && <>{select('from', 'Entidade de origem', entityOptions, false)}{select('to', 'Entidade de destino', entityOptions, false)}{field('type', 'Tipo de relação')}{field('note', 'Contexto e fontes', true)}{field('fictionalPeriod', 'Período fictício conhecido (opcional)')}{multi('sourceIds', 'Fontes', entities)}</>}
      {type === 'media' && <>{field('alt', 'Texto alternativo (obrigatório)')}{field('description', 'Descrição', true)}{field('caption', 'Legenda')}{field('author', 'Autoria')}{field('origin', 'Origem, licença ou referência')}{field('category', 'Categoria')}{select('status', 'Classificação canônica', Object.entries(canonNames), false)}{multi('entityIds', 'Entidades relacionadas', entities)}<p>Depois de salvar os metadados, envie a imagem na biblioteca. Arquivos e miniaturas continuam privados.</p></>}
      <label>Motivo desta gravação<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} /></label>
      <div className="aria-actions"><Button disabled={busy || !!conflict}>Salvar rascunho</Button><Button type="button" className="secondary" onClick={() => downloadDraft({ resourceType: type, data: draft })}>Baixar rascunho JSON</Button></div>
    </fieldset></form>
    {base._id && <><label><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Salvar rascunho automaticamente após a edição</label><p>Revisão {base.revision} · {dirty ? 'Há alterações não salvas.' : 'Rascunho salvo.'} Publicar não concede acesso a outras contas.</p><div className="aria-actions"><Button type="button" disabled={busy || dirty} onClick={() => command('publish')}>Publicar revisão interna</Button><Button type="button" className="secondary" disabled={busy || dirty} onClick={() => command('archive')}>Arquivar</Button><Button type="button" className="secondary" onClick={() => loadHistory()}>Histórico e comparação</Button></div></>}
    {history && <section><h3>Revisões preservadas</h3><ol>{history.items.map((r) => <li key={r._id}><strong>Revisão {r.number}</strong> · {r.reason} · {new Date(r.createdAt).toLocaleString('pt-BR')}<div className="aria-actions"><Button type="button" onClick={() => setComparison(r)}>Comparar</Button><Button type="button" disabled={busy} onClick={() => restore(r)}>Restaurar como rascunho</Button></div></li>)}</ol>{history.nextCursor !== null && <Button type="button" onClick={() => loadHistory(history.nextCursor, true)}>Mais revisões</Button>}</section>}
    {comparison && <section><h3>Comparação com a revisão {comparison.number}</h3><div className="aria-comparison"><div><h4>Versão histórica</h4><pre>{JSON.stringify(comparison.data, null, 2)}</pre></div><div><h4>Rascunho atual</h4><pre>{JSON.stringify(draft, null, 2)}</pre></div></div><Button type="button" onClick={() => setComparison(null)}>Fechar comparação</Button></section>}
  </section>;
}
