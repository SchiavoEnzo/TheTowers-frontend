import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import { useRef, useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import { api } from '../api.js';
import AriaChronogram from '../components/AriaChronogram.jsx';
import { dateRange } from '../components/chronology.js';

export async function loader() {
  await api('aria/bootstrap');
  const [page, worlds] = await Promise.all([api('aria/timeline'), api('aria/entities?kind=world&limit=100')]);
  return { page, worlds: worlds.items };
}
function parameters(selection, after) {
  return new URLSearchParams({ kinds: selection.kinds.join(','), ...(selection.worldId ? { worldId: selection.worldId } : {}), ...(after ? { after } : {}) });
}
export default function AriaTimeline() {
  const initial = useLoaderData(), [page, setPage] = useState(initial.page), [kinds, setKinds] = useState(['period', 'event']), [worldId, setWorldId] = useState('');
  const [applied, setApplied] = useState({ kinds: ['period', 'event'], worldId: '' }), [view, setView] = useState('line'), [zoom, setZoom] = useState(1), [selected, setSelected] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const detail = useRef(null);
  const placed = page.items.filter((row) => row.timeline.hasDate), unplaced = page.items.filter((row) => !row.timeline.hasDate);
  function select(row) { setSelected(row); if (window.matchMedia('(max-width: 800px)').matches) requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' })); }
  async function load(more = false) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const selection = more ? applied : { kinds, worldId };
      const result = await api('aria/timeline?' + parameters(selection, more ? page.nextCursor : null));
      setPage((old) => ({ ...result, items: more ? [...new Map([...old.items, ...result.items].map((row) => [row._id, row])).values()] : result.items }));
      if (!more) { setApplied(selection); setSelected(null); }
    } catch (e) { setError(e instanceof Response ? 'Entre novamente para acessar a cronologia.' : e.message); }
    finally { setBusy(false); }
  }
  return <article className="aria-page aria-timeline-page"><Link to="/aria"><Icon name="back" size="auxiliary" /> Arquivo de Ária</Link>
    <div className="aria-time-hero"><div><small>THE TOWERS · MEMÓRIA DE ÁRIA</small><h1>Linha cronológica</h1><p>Períodos que atravessam os anos. Acontecimentos que mudam o mundo.</p><p className="aria-private">Rascunhos do arquivo · Acesso exclusivo do administrador</p></div></div>
    <form className="aria-time-filters" onSubmit={(e) => { e.preventDefault(); load(); }}><fieldset disabled={busy}><legend>Explorar a história</legend>
      {[['period', 'Períodos históricos'], ['event', 'Acontecimentos']].map(([kind, label]) => <label key={kind}><input type="checkbox" checked={kinds.includes(kind)} onChange={(e) => setKinds(e.target.checked ? [...kinds, kind] : kinds.filter((k) => k !== kind))} />{label}</label>)}
      <label>Mundo<select aria-label="Mundo" value={worldId} onChange={(e) => setWorldId(e.target.value)}><option value="">Todos os mundos</option>{initial.worlds.map((w) => <option key={w._id} value={w._id}>{w.data.title}</option>)}<option value="none">Sem mundo definido</option></select></label><Button disabled={busy}>Filtrar cronologia</Button>
    </fieldset></form>
    {error && <p role="alert">{error}</p>}
    <div className="aria-actions" aria-label="Visualização da cronologia"><Button type="button" aria-pressed={view === 'line'} onClick={() => setView('line')}>Linha</Button><Button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</Button>
      {view === 'line' && <><Button type="button" disabled={zoom <= .75} onClick={() => setZoom((v) => Math.max(.75, v - .25))} aria-label="Reduzir escala">−</Button><output aria-label="Escala da cronologia">{Math.round(zoom * 100)}%</output><Button type="button" disabled={zoom >= 3} onClick={() => setZoom((v) => Math.min(3, v + .25))} aria-label="Ampliar escala">+</Button></>}
    </div>
    <p className="aria-time-legend">Uma linha, uma escala de anos. Faixas representam períodos; pontos representam acontecimentos no mesmo eixo. Setas indicam limites em aberto. “Hoje” representa o presente narrativo.</p>
    <p role="status">{page.items.length} de {page.total} registros · {page.undatedCount} sem posição cronológica definida</p>
    {!!page.pendingCount && <p>Algumas datas ainda aguardam organização na cronologia.</p>}
    <div className="aria-timeline-layout"><div className="aria-time-main">
        {view === 'line' && placed.length > 0 ? <AriaChronogram items={placed} zoom={zoom} selected={selected?._id} onSelect={select} /> : <ol className="aria-time-list">{placed.map((row) => <li key={row._id}><small>{row.data.kind === 'period' ? 'Período histórico' : 'Acontecimento'} · {dateRange(row)}</small><Button type="button" onClick={() => select(row)} aria-pressed={selected?._id === row._id}>{row.data.title}</Button></li>)}</ol>}
        {unplaced.length > 0 && <section className="aria-time-undated"><h3>Sem posição cronológica definida</h3><p>Estes registros preservam suas datas textuais e aguardam informação suficiente para posicionamento.</p><ul>{unplaced.map((row) => <li key={row._id}><Button type="button" onClick={() => select(row)}>{row.data.title}</Button><span>{dateRange(row)}</span></li>)}</ul></section>}
    {!page.items.length && <p>Nenhum período ou acontecimento nesta seleção.</p>}
    {page.nextCursor && <Button type="button" disabled={busy} onClick={() => load(true)}>Carregar mais história</Button>}</div>
      <aside ref={detail} className="aria-time-detail" aria-label="Detalhes do registro selecionado" aria-live="polite">{selected ? <><small>{selected.data.kind === 'period' ? 'Período histórico' : 'Acontecimento'}</small><h2>{selected.data.title}</h2><p className="aria-time-dates">{dateRange(selected)}</p><p>{selected.data.summary || 'Este registro aguarda uma descrição do autor.'}</p><Link to={'/aria/entidades/' + selected._id}>Ler no arquivo →</Link></> : <><h2>Explore a mesma linha</h2><p>Clique em um intervalo ou em um ponto para consultar seus detalhes aqui, sem sair da cronologia.</p></>}</aside>
    </div>
  </article>;
}
