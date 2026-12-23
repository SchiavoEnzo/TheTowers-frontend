import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';

export function PrivateDownload({ id, revisionId }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <><button className="secondary" disabled={busy} onClick={async () => {
    setBusy(true); setError('');
    try {
      const query = new URLSearchParams({ variant: 'original', ...(revisionId ? { revisionId } : {}) });
      const response = await fetch(`/api/aria/media/${encodeURIComponent(id)}/file?${query}`, { headers: { Authorization: 'Bearer ' + sessionStorage.getItem('torres.session') }, cache: 'no-store' });
      if (!response.ok) throw new Error('Arquivo original indisponível.');
      const blob = await response.blob(), url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'aria-original.' + ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[blob.type] || 'bin'); document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }}>Baixar original</button>{error && <p role="alert">{error}</p>}</>;
}

export function PrivateImage({ id, revisionId, thumbnail = false, alt = '', caption, download = false }) {
  const [url, setUrl] = useState(null), [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController(); let localUrl;
    setUrl(null); setError('');
    const query = new URLSearchParams({ variant: thumbnail ? 'thumbnail' : 'image', ...(revisionId ? { revisionId } : {}) });
    fetch(`/api/aria/media/${encodeURIComponent(id)}/file?${query}`, { headers: { Authorization: 'Bearer ' + sessionStorage.getItem('torres.session') }, signal: controller.signal, cache: 'no-store' })
      .then(async (res) => { if (!res.ok) throw new Error('Imagem indisponível.'); return res.blob(); })
      .then((blob) => { if (controller.signal.aborted) return; localUrl = URL.createObjectURL(blob); setUrl(localUrl); })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => { controller.abort(); if (localUrl) URL.revokeObjectURL(localUrl); };
  }, [id, revisionId, thumbnail]);
  return <figure>{url ? <><img src={url} alt={alt} loading="lazy" />{download && <PrivateDownload id={id} revisionId={revisionId} />}</> : <p role="status">{error || 'Carregando imagem…'}</p>}{caption && <figcaption>{caption}</figcaption>}</figure>;
}
export function EntityReference({ id, entities }) {
  const entity = entities.find(({ _id }) => _id === id);
  return <Link className="aria-reference" to={'/aria/entidades/' + id} title={entity?.data.summary || 'Abrir referência'}>{entity?.data.title || 'Consultar referência'}</Link>;
}
function Inline({ spans, entities }) {
  return spans.map((span, index) => {
    let content = span.text;
    for (const mark of span.marks ?? []) content = ({ bold: <strong>{content}</strong>, italic: <em>{content}</em>, strike: <s>{content}</s>, code: <code>{content}</code>, underline: <u>{content}</u> })[mark] ?? content;
    if (span.entityId) content = <Link to={'/aria/entidades/' + span.entityId}>{content}</Link>;
    return <React.Fragment key={index}>{content}</React.Fragment>;
  });
}
export default function AriaContent({ blocks, entities, assets, manifest = [] }) {
  const image = (id, caption, download) => { const asset = assets.find((a) => a._id === id); return <PrivateImage key={id} id={id} revisionId={manifest.find((a) => a._id === id)?.revisionId} alt={asset?.data.alt || 'Imagem do arquivo'} caption={caption || asset?.data.caption} download={download} />; };
  return <div className="aria-reading">{blocks.map((block) => <section key={block.id} id={'bloco-' + block.id}>
    {block.type === 'heading' && React.createElement('h' + (block.level + 1), {}, block.text)}
    {block.type === 'paragraph' && <p className="aria-rich-text"><Inline spans={block.content} entities={entities} /></p>}
    {block.type === 'list' && React.createElement(block.ordered ? 'ol' : 'ul', {}, block.items.map((item, i) => <li key={i}>{item}</li>))}
    {block.type === 'image' && image(block.assetId, block.caption)}
    {block.type === 'gallery' && <div className="aria-gallery">{block.assetIds.map((id) => image(id, block.caption))}</div>}
    {block.type === 'quote' && <blockquote>{block.text}{block.attribution && <cite>{block.attribution}</cite>}</blockquote>}
    {block.type === 'table' && <div className="aria-table-scroll"><table><thead><tr>{block.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{block.rows.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
    {['note', 'callout'].includes(block.type) && <aside className="aria-callout">{block.type === 'note' && <strong>Nota · </strong>}{block.text}</aside>}
    {block.type === 'divider' && <hr />}
    {['reference', 'map'].includes(block.type) && <p><EntityReference id={block.entityId} entities={entities} />{block.type === 'map' && ' · Referência cartográfica; o atlas será integrado na próxima fase.'}</p>}
    {block.type === 'timeline' && <ul>{block.entityIds.map((id) => <li key={id}><EntityReference id={id} entities={entities} /></li>)}</ul>}
    {block.type === 'details' && <details><summary>{block.summary}</summary><p>{block.text}</p></details>}
    {block.type === 'attachment' && <div><h3>{block.title}</h3>{image(block.assetId, '', true)}</div>}
  </section>)}</div>;
}
