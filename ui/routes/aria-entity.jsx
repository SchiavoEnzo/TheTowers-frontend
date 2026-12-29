import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useLoaderData, useNavigation, useSearchParams } from 'react-router';
import { api } from '../api';
import AriaContent, { PrivateImage, EntityReference } from '../components/AriaContent.jsx';
import AriaEditor from '../components/AriaEditor.jsx';
import { kindNames, canonNames } from '../components/aria.js';

export async function loader({ params, request }) {
  const mode = new URL(request.url).searchParams.get('modo') === 'publicado' ? 'published' : 'draft';
  const row = await api(`aria/entities/${params.id}?mode=${mode}`);
  const [context, entities, media, chapters, facts, relations] = await Promise.all([api('aria/bootstrap'), api('aria/entities?limit=100'), api('aria/media?limit=100'),
    api(`aria/entities/${params.id}/chapters?mode=${mode}`), api('aria/facts?entityId=' + params.id), api('aria/relations?limit=100')]);
  if (mode === 'published') {
    facts.items = await Promise.all((row.published.facts ?? []).map(async (f) => ({ _id: f._id, data: (await api('aria/revisions/' + f.revisionId)).data })));
    const pinned = await Promise.all((row.published.assets ?? []).map(async (a) => ({ _id: a._id, data: (await api('aria/revisions/' + a.revisionId)).data })));
    media.items = [...pinned, ...media.items.filter((m) => !pinned.some((p) => p._id === m._id))];
  }
  return { row, mode, context, entities, media, chapters, facts, relations };
}
export default function AriaEntity() {
  const initial = useLoaderData();
  return <EntityPage key={initial.row._id + ':' + initial.mode} initial={initial} />;
}
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }) {
  const chapterChanged = currentUrl.searchParams.get('capitulo') !== nextUrl.searchParams.get('capitulo');
  return chapterChanged && currentUrl.pathname === nextUrl.pathname && currentUrl.searchParams.get('modo') === nextUrl.searchParams.get('modo') ? false : defaultShouldRevalidate;
}
function EntityPage({ initial }) {
  const [row, setRow] = useState(initial.row), [chapters, setChapters] = useState(initial.chapters), [chapter, setChapter] = useState(null), [editing, setEditing] = useState(null), [error, setError] = useState('');
  const [search, setSearch] = useSearchParams(), navigating = useNavigation().state !== 'idle', selectedChapter = search.get('capitulo');
  const entities = initial.entities.items, assets = initial.media.items, published = initial.mode === 'published';
  function report(e) { setError(e instanceof Response ? 'Entre novamente para acessar o arquivo.' : e.message); }
  function openChapter(item) { if (navigating || selectedChapter === item._id) return; const next = new URLSearchParams(search); next.set('capitulo', item._id); setSearch(next, { replace: true, preventScrollReset: true }); }
  useEffect(() => {
    let active = true;
    if (!selectedChapter) { setChapter(null); return; }
    const item = chapters.items.find((c) => c._id === selectedChapter);
    if (published && !item) { setError('Este capítulo não integra a publicação selecionada.'); return; }
    const promise = item?.revisionId ? api('aria/revisions/' + item.revisionId).then((r) => ({ _id: item._id, data: r.data, revision: r.number })) : api('aria/chapters/' + selectedChapter);
    promise.then((data) => { if (!active) return; if (data.data.entityId !== row._id) throw new Error('Capítulo fora deste documento.'); setChapter(data); }).catch((e) => { if (active) report(e); });
    return () => { active = false; };
  }, [selectedChapter, row._id, initial.mode]);
  async function editEntity() { try { setEditing({ type: 'entities', row: await api('aria/entities/' + row._id) }); } catch (e) { report(e); } }
  async function refreshChapters() { setChapters(await api(`aria/entities/${row._id}/chapters?mode=${initial.mode}`)); }
  return <article className="aria-page"><Link to="/aria"><Icon name="back" size="auxiliary" /> Arquivo de Ária</Link><div className="aria-entity-heading"><small>THE TOWERS · {kindNames[row.data.kind]}</small><h1>{row.data.title}</h1>{row.data.subtitle && <p>{row.data.subtitle}</p>}<p className="aria-private">{published ? 'Revisão publicada internamente' : 'Leitura do rascunho'} · Acesso exclusivo do administrador</p></div>
    {error && <p role="alert">{error}</p>}
    {editing ? <AriaEditor key={editing.type + ':' + (editing.row?._id || 'new')} type={editing.type} record={editing.row} entityId={row._id} entities={entities} assets={assets} categories={initial.context.categories} onClose={() => { setEditing(null); refreshChapters().catch(report); }} onSaved={(saved) => { if (editing.type === 'entities') setRow(saved); if (editing.type === 'chapters') { setChapter(saved); refreshChapters().catch(report); } }} /> : <>
      <nav className="aria-actions" aria-label="Leitura e edição"><Button disabled={navigating} onClick={editEntity}>Editar entidade</Button>{!published && <Button disabled={navigating} onClick={() => setEditing({ type: 'chapters', row: null })}>Adicionar capítulo</Button>}{row.published && <Link to={`?modo=${published ? 'rascunho' : 'publicado'}`}>{published ? 'Ler rascunho atual' : 'Ler publicação fixada'}</Link>}</nav>
      {row.data.coverId && <PrivateImage id={row.data.coverId} revisionId={published ? row.published?.assets?.find((a) => a._id === row.data.coverId)?.revisionId : undefined} alt={assets.find((a) => a._id === row.data.coverId)?.data.alt || row.data.title} />}
      <p className="aria-introduction">{row.data.summary || 'Esta página aguarda o conteúdo do autor.'}</p>
      <dl>{[['Categoria', row.data.category], ['Autor real', row.data.realAuthor], ['Autor fictício', row.data.fictionalAuthor], ['Data de criação da entidade', row.data.fictionalCreationDate], ['Data de início / acontecimento conhecida', row.data.fictionalDate], ['Data de fim', row.data.fictionalEndDate], ['Perspectiva', ({ objective: 'Objetiva', belief: 'Crença', testimony: 'Testemunho', interpretation: 'Interpretação' })[row.data.perspective]]].filter(([, value]) => value).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      {row.data.parentId && <p>Contexto: <EntityReference id={row.data.parentId} entities={entities} /></p>}
      <div className="aria-document"><aside><h2>Sumário</h2><ol>{[...chapters.items].sort((a, b) => a.data.order - b.data.order).map((item) => <li key={item._id}><Button className="secondary" disabled={navigating} onClick={() => openChapter(item)} aria-pressed={chapter?._id === item._id}>{item.data.title}</Button></li>)}</ol>{!chapters.items.length && <p>Nenhum capítulo cadastrado.</p>}{chapters.nextCursor && <Button onClick={async () => { try { const page = await api(`aria/entities/${row._id}/chapters?before=${chapters.nextCursor}`); setChapters({ ...page, items: [...chapters.items, ...page.items] }); } catch (e) { report(e); } }}>Mais capítulos</Button>}</aside>
        <section>{chapter ? <><h2>{chapter.data.title}</h2>{!published && <Button className="secondary" onClick={() => setEditing({ type: 'chapters', row: chapter })}>Editar capítulo</Button>}<nav aria-label="Seções do capítulo">{chapter.data.blocks.filter((b) => b.type === 'heading').map((b) => <a className="aria-section-link" key={b.id} href={'#bloco-' + b.id}>{b.text}</a>)}</nav><AriaContent blocks={chapter.data.blocks} entities={entities} assets={assets} manifest={published ? row.published?.assets : []} /><div className="aria-actions">{(() => { const sorted = [...chapters.items].sort((a, b) => a.data.order - b.data.order), i = sorted.findIndex((c) => c._id === chapter._id); return <><Button disabled={navigating || i <= 0} onClick={() => openChapter(sorted[i - 1])}>Capítulo anterior</Button><Button disabled={navigating || i < 0 || i >= sorted.length - 1} onClick={() => openChapter(sorted[i + 1])}>Próximo capítulo</Button></>; })()}</div></> : <p>Escolha um capítulo para ler seu conteúdo.</p>}</section>
      </div>
      <section><h2>Afirmações e fontes</h2><p>Condição canônica, publicação e conhecimento dentro da ficção são classificações independentes.</p><ul>{initial.facts.items.map((fact) => <li key={fact._id}><strong>{fact.data.title}</strong> · {canonNames[fact.data.status]}<p>{fact.data.statement}</p><small>{fact.data.knowledge} · {fact.data.perspective}</small></li>)}</ul>{!initial.facts.items.length && <p>Nenhuma afirmação registrada.</p>}</section>
      <section><h2>Conexões</h2><ul>{initial.relations.items.filter((r) => [r.data.from, r.data.to].includes(row._id)).map((r) => <li key={r._id}>{r.data.type} · <EntityReference id={r.data.from === row._id ? r.data.to : r.data.from} entities={entities} /><p>{r.data.note}</p></li>)}</ul></section>
    </>}
  </article>;
}
