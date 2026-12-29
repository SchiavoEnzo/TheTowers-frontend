import Button from '../components/Button.jsx';
import React, { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Link, useLoaderData } from 'react-router';
import { api, sessionFetch } from '../api';
import AriaCategoryFilter from '../components/AriaCategoryFilter.jsx';
import AriaEditor from '../components/AriaEditor.jsx';
import { PrivateImage, PrivateDownload } from '../components/AriaContent.jsx';
import { kindNames, canonNames } from '../components/aria.js';

const allKinds = Object.keys(kindNames);
function entityParams({ q, kinds }, before) {
  const params = new URLSearchParams({ limit: '100' });
  if (q) params.set('q', q);
  if (kinds.length !== allKinds.length) params.set('kinds', kinds.join(','));
  if (before) params.set('before', before);
  return params;
}

export async function loader() {
  // Authorization must succeed before fetching any editorial content.
  const bootstrap = await api('aria/bootstrap');
  const [entities, media] = await Promise.all([api('aria/entities?limit=100'), api('aria/media?limit=100')]);
  return { bootstrap, entities, media };
}
export default function AriaArchive() {
  const initial = useLoaderData(), [bootstrap, setBootstrap] = useState(initial.bootstrap), [entities, setEntities] = useState(initial.entities), [media, setMedia] = useState(initial.media);
  const [section, setSection] = useState('entities'), [other, setOther] = useState({ items: [], nextCursor: null }), [editing, setEditing] = useState(null);
  const [query, setQuery] = useState(''), [kinds, setKinds] = useState(allKinds), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [entityPage, setEntityPage] = useState(initial.entities), [entityFilter, setEntityFilter] = useState({ q: '', kinds: allKinds });
  const allEntities = entities.items, assets = media.items;
  function report(e) { setError(e instanceof Response ? 'Entre novamente para acessar o arquivo.' : e.message); }
  async function refresh() {
    const references = api('aria/entities?limit=100');
    const selected = entityFilter.q || entityFilter.kinds.length !== allKinds.length
      ? api('aria/entities?' + entityParams(entityFilter)) : references;
    const [e, m, b, page] = await Promise.all([references, api('aria/media?limit=100'), api('aria/bootstrap'), selected]);
    setEntities(e); setMedia(m); setBootstrap(b); setEntityPage(page);
  }
  async function choose(next) {
    if (editing && !window.confirm('Feche o editor depois de salvar ou baixar o rascunho antes de trocar de seção. Continuar?')) return;
    setEditing(null); setSection(next); setQuery(next === 'entities' ? entityFilter.q : ''); setError('');
    if (next === 'entities') setKinds(entityFilter.kinds);
    if (['facts', 'relations'].includes(next)) { try { setOther(await api('aria/' + next)); } catch (e) { report(e); } }
  }
  async function initialize() { setBusy(true); setError(''); try { await api('aria/initialize', 'POST'); await refresh(); } catch (e) { report(e); } finally { setBusy(false); } }
  async function search(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const selection = { q: query, kinds };
      const params = section === 'entities' ? entityParams(selection) : new URLSearchParams({ limit: '100', ...(query ? { q: query } : {}) });
      const result = await api('aria/' + section + '?' + params);
      if (section === 'entities') { setEntityPage(result); setEntityFilter(selection); }
      else (section === 'media' ? setMedia : setOther)(result);
    }
    catch (e) { report(e); } finally { setBusy(false); }
  }
  async function loadMore(type, references = false) {
    const page = type === 'entities' ? (references ? entities : entityPage) : type === 'media' ? media : other;
    if (!page.nextCursor) return;
    try {
      const params = type === 'entities' && !references ? entityParams(entityFilter, page.nextCursor)
        : new URLSearchParams({ before: page.nextCursor, limit: '100', ...(query && type === section && !references ? { q: query } : {}) });
      const next = await api('aria/' + type + '?' + params);
      const update = type === 'entities' ? (references ? setEntities : setEntityPage) : type === 'media' ? setMedia : setOther;
      update({ ...next, items: [...page.items, ...next.items] });
    } catch (e) { report(e); }
  }
  async function edit(row, type = section) { try { const data = await api(`aria/${type}/${row._id}`); setEditing({ type, row: data }); } catch (e) { report(e); } }
  async function upload(row, file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('Envie uma imagem de até 2 MiB.'); return; }
    setBusy(true); setError('');
    try {
      const current = await api('aria/media/' + row._id);
      const response = await sessionFetch('/api/aria-upload?id=' + row._id, { method: 'POST', headers: { 'If-Match': `"${current.revision}"`, 'Content-Type': file.type || 'application/octet-stream' }, body: file });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Falha ao enviar imagem.');
      await refresh();
    } catch (e) { report(e); } finally { setBusy(false); }
  }
  const page = section === 'entities' ? entityPage : section === 'media' ? media : other;
  const labels = { entities: 'Enciclopédia', media: 'Biblioteca visual', facts: 'Afirmações canônicas', relations: 'Relações' };
  return <article className="aria-page"><Link to="/central"><Icon name="back" size="auxiliary" /> Central</Link><div className="aria-hero"><small>THE TOWERS · ARQUIVO DO MUNDO</small><h1>Ária</h1><p>Um mundo, muitas perspectivas. Preserve suas histórias, seus lugares e as conexões entre eles.</p><p className="aria-private">Área reservada · visível somente à conta administradora.</p></div>
    {error && <p role="alert" className="message error">{error}</p>}
    {!bootstrap.initialized && <section className="aria-empty"><h2>Abra o primeiro volume</h2><p>O arquivo começa somente com os nomes fornecidos: The Towers, Ária, Terras Molhadas, A penúltima dívida e Promethia Djanavan. Os demais conteúdos ficam vazios para sua autoria.</p><Button onClick={initialize} disabled={busy}>Inicializar os cinco cadastros</Button></section>}
    <nav className="aria-tabs" aria-label="Áreas do arquivo">{Object.entries(labels).map(([key, label]) => <Button key={key} aria-pressed={section === key} onClick={() => choose(key)}><Icon name={{ entities: "document", media: "media", facts: "canon", relations: "relations" }[key]} size="auxiliary" />{label}</Button>)}</nav>
    <p><Link className="aria-timeline-entry" to="/aria/cronologia"><Icon name="calendar" />Explorar a linha cronológica →</Link></p>
    {editing ? <AriaEditor key={editing.type + ':' + (editing.row?._id || 'new')} type={editing.type} record={editing.row} entities={allEntities} assets={assets} categories={bootstrap.categories} onClose={() => { setEditing(null); refresh().catch(report); }} onSaved={(row) => {
      const update = (old) => ({ ...old, items: [row, ...old.items.filter((r) => r._id !== row._id)] });
      ({ entities: setEntities, media: setMedia }[editing.type] || setOther)(update);
    }} /> : <>
      <div className="aria-section-heading"><h2>{labels[section]}</h2><Button onClick={() => setEditing({ type: section, row: null })}>Novo cadastro</Button></div>
      <form className="aria-search" onSubmit={search}><label>Pesquisar no arquivo<input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={100} /></label>{section === 'entities' && <AriaCategoryFilter selected={kinds} onChange={setKinds} disabled={busy} />}<Button disabled={busy}>Pesquisar</Button></form>
      {!page.items.length && <p>Nenhum conteúdo cadastrado nesta seleção.</p>}
      <div className="aria-cards">{page.items.map((row) => <section key={row._id} className="aria-card"><small>{section === 'entities' ? kindNames[row.data.kind] : section === 'facts' ? canonNames[row.data.status] : labels[section]}</small><h3>{section === 'entities' ? <Link to={'/aria/entidades/' + row._id}>{row.data.title}</Link> : row.data.title || row.data.type}</h3><p>{row.data.summary || row.data.description || row.data.statement || row.data.note}</p>
        {section === 'media' && <>{row.hasFile && <PrivateImage key={row._id + ':' + row.revision} id={row._id} thumbnail alt={row.data.alt} />}{row.hasFile && <PrivateDownload id={row._id} />}<label>Enviar imagem PNG, JPEG ou WebP<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => { upload(row, e.target.files[0]); e.target.value = ''; }} /></label><Button className="secondary" onClick={async () => { try { const usage = await api('aria/media/' + row._id + '/usage'); window.alert(usage.unreferenced ? 'Esta imagem ainda não tem referências editoriais.' : `Referências: ${usage.entities} entidades, ${usage.chapters} capítulos e ${usage.historical} revisões preservadas.`); } catch (e) { report(e); } }}>Consultar referências da imagem</Button></>}
        {section === 'relations' && <p>{allEntities.find((e) => e._id === row.data.from)?.data.title || 'Entidade'} → {allEntities.find((e) => e._id === row.data.to)?.data.title || 'Entidade'}</p>}
        <p>{row.published ? 'Possui revisão publicada internamente' : 'Rascunho privado'}</p><Button className="secondary" onClick={() => edit(row)}>Editar e revisar</Button>
      </section>)}</div>{page.nextCursor && <Button onClick={() => loadMore(section)}>Carregar mais</Button>}
    </>}
    {editing && <div className="aria-actions">{entities.nextCursor && <Button onClick={() => loadMore('entities', true)}>Carregar mais entidades para referências</Button>}{media.nextCursor && <Button onClick={() => loadMore('media')}>Carregar mais imagens para referências</Button>}</div>}
  </article>;
}
