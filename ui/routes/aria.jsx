import React, { useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import { api } from '../api';
import AriaEditor from '../components/AriaEditor.jsx';
import { PrivateImage, PrivateDownload } from '../components/AriaContent.jsx';
import { kindNames, canonNames } from '../components/aria.js';

export async function loader() {
  // Authorization must succeed before fetching any editorial content.
  const bootstrap = await api('aria/bootstrap');
  const [entities, media] = await Promise.all([api('aria/entities?limit=100'), api('aria/media?limit=100')]);
  return { bootstrap, entities, media };
}
export default function AriaArchive() {
  const initial = useLoaderData(), [bootstrap, setBootstrap] = useState(initial.bootstrap), [entities, setEntities] = useState(initial.entities), [media, setMedia] = useState(initial.media);
  const [section, setSection] = useState('entities'), [other, setOther] = useState({ items: [], nextCursor: null }), [editing, setEditing] = useState(null);
  const [query, setQuery] = useState(''), [kind, setKind] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const allEntities = entities.items, assets = media.items;
  function report(e) { setError(e instanceof Response ? 'Entre novamente para acessar o arquivo.' : e.message); }
  async function refresh() { const [e, m, b] = await Promise.all([api('aria/entities?limit=100'), api('aria/media?limit=100'), api('aria/bootstrap')]); setEntities(e); setMedia(m); setBootstrap(b); }
  async function choose(next) {
    if (editing && !window.confirm('Feche o editor depois de salvar ou baixar o rascunho antes de trocar de seção. Continuar?')) return;
    setEditing(null); setSection(next); setQuery(''); setError('');
    if (['facts', 'relations'].includes(next)) { try { setOther(await api('aria/' + next)); } catch (e) { report(e); } }
  }
  async function initialize() { setBusy(true); setError(''); try { await api('aria/initialize', 'POST'); await refresh(); } catch (e) { report(e); } finally { setBusy(false); } }
  async function search(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { const params = new URLSearchParams({ limit: '100', ...(query ? { q: query } : {}), ...(section === 'entities' && kind ? { kind } : {}) }); const result = await api('aria/' + section + '?' + params); ({ entities: setEntities, media: setMedia }[section] || setOther)(result); }
    catch (e) { report(e); } finally { setBusy(false); }
  }
  async function loadMore(type) {
    const page = type === 'entities' ? entities : type === 'media' ? media : other;
    if (!page.nextCursor) return;
    try { const params = new URLSearchParams({ before: page.nextCursor, limit: '100', ...(query && type === section ? { q: query } : {}), ...(kind && type === 'entities' ? { kind } : {}) }); const next = await api('aria/' + type + '?' + params); ({ entities: setEntities, media: setMedia }[type] || setOther)({ ...next, items: [...page.items, ...next.items] }); }
    catch (e) { report(e); }
  }
  async function edit(row, type = section) { try { const data = await api(`aria/${type}/${row._id}`); setEditing({ type, row: data }); } catch (e) { report(e); } }
  async function upload(row, file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('Envie uma imagem de até 2 MiB.'); return; }
    setBusy(true); setError('');
    try {
      const current = await api('aria/media/' + row._id);
      const response = await fetch('/api/aria-upload?id=' + row._id, { method: 'POST', headers: { Authorization: 'Bearer ' + sessionStorage.getItem('torres.session'), 'If-Match': `"${current.revision}"`, 'Content-Type': file.type || 'application/octet-stream' }, body: file });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Falha ao enviar imagem.');
      await refresh();
    } catch (e) { report(e); } finally { setBusy(false); }
  }
  const page = section === 'entities' ? entities : section === 'media' ? media : other;
  const labels = { entities: 'Enciclopédia', media: 'Biblioteca visual', facts: 'Afirmações canônicas', relations: 'Relações' };
  return <article className="aria-page"><Link to="/central">← Central</Link><div className="aria-hero"><small>THE TOWERS · ARQUIVO DO MUNDO</small><h1>Ária</h1><p>Um mundo, muitas perspectivas. Preserve suas histórias, seus lugares e as conexões entre eles.</p><p className="aria-private">Área reservada · visível somente à conta administradora.</p></div>
    {error && <p role="alert" className="message error">{error}</p>}
    {!bootstrap.initialized && <section className="aria-empty"><h2>Abra o primeiro volume</h2><p>O arquivo começa somente com os nomes fornecidos: The Towers, Ária, Terras Molhadas, A penúltima dívida e Promethia Djanavan. Os demais conteúdos ficam vazios para sua autoria.</p><button onClick={initialize} disabled={busy}>Inicializar os cinco cadastros</button></section>}
    <nav className="aria-tabs" aria-label="Áreas do arquivo">{Object.entries(labels).map(([key, label]) => <button key={key} aria-pressed={section === key} onClick={() => choose(key)}>{label}</button>)}</nav>
    <p>Atlas e cronologia serão integrados nas próximas fases. Nenhum mapa ou acontecimento será gerado para preencher espaços desconhecidos.</p>
    {editing ? <AriaEditor key={editing.type + ':' + (editing.row?._id || 'new')} type={editing.type} record={editing.row} entities={allEntities} assets={assets} categories={bootstrap.categories} onClose={() => { setEditing(null); refresh().catch(report); }} onSaved={(row) => {
      const update = (old) => ({ ...old, items: [row, ...old.items.filter((r) => r._id !== row._id)] });
      ({ entities: setEntities, media: setMedia }[editing.type] || setOther)(update);
    }} /> : <>
      <div className="aria-section-heading"><h2>{labels[section]}</h2><button onClick={() => setEditing({ type: section, row: null })}>Novo cadastro</button></div>
      <form className="aria-search" onSubmit={search}><label>Pesquisar no arquivo<input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={100} /></label>{section === 'entities' && <label>Categoria de entidade<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">Todas</option>{Object.entries(kindNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>}<button disabled={busy}>Pesquisar</button></form>
      {!page.items.length && <p>Nenhum conteúdo cadastrado nesta seleção.</p>}
      <div className="aria-cards">{page.items.map((row) => <section key={row._id} className="aria-card"><small>{section === 'entities' ? kindNames[row.data.kind] : section === 'facts' ? canonNames[row.data.status] : labels[section]}</small><h3>{section === 'entities' ? <Link to={'/aria/entidades/' + row._id}>{row.data.title}</Link> : row.data.title || row.data.type}</h3><p>{row.data.summary || row.data.description || row.data.statement || row.data.note}</p>
        {section === 'media' && <>{row.hasFile && <PrivateImage key={row._id + ':' + row.revision} id={row._id} thumbnail alt={row.data.alt} />}{row.hasFile && <PrivateDownload id={row._id} />}<label>Enviar imagem PNG, JPEG ou WebP<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => { upload(row, e.target.files[0]); e.target.value = ''; }} /></label><button className="secondary" onClick={async () => { try { const usage = await api('aria/media/' + row._id + '/usage'); window.alert(usage.unreferenced ? 'Esta imagem ainda não tem referências editoriais.' : `Referências: ${usage.entities} entidades, ${usage.chapters} capítulos e ${usage.historical} revisões preservadas.`); } catch (e) { report(e); } }}>Consultar referências da imagem</button></>}
        {section === 'relations' && <p>{allEntities.find((e) => e._id === row.data.from)?.data.title || 'Entidade'} → {allEntities.find((e) => e._id === row.data.to)?.data.title || 'Entidade'}</p>}
        <p>{row.published ? 'Possui revisão publicada internamente' : 'Rascunho privado'}</p><button className="secondary" onClick={() => edit(row)}>Editar e revisar</button>
      </section>)}</div>{page.nextCursor && <button onClick={() => loadMore(section)}>Carregar mais</button>}
    </>}
    {editing && <div className="aria-actions">{entities.nextCursor && <button onClick={() => loadMore('entities')}>Carregar mais entidades para referências</button>}{media.nextCursor && <button onClick={() => loadMore('media')}>Carregar mais imagens para referências</button>}</div>}
  </article>;
}
