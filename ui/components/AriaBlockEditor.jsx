import Button from './Button.jsx';
import React, { lazy, Suspense } from 'react';
import { blockNames, newBlock, moveBlock } from './aria.js';
const RichText = lazy(() => import('./AriaRichText.jsx'));
function TableEditor({ block, update }) {
  return <div><div className="aria-table-scroll"><table><thead><tr>{block.columns.map((value, column) => <th key={column}><input aria-label={`Nome da coluna ${column + 1}`} value={value} onChange={(e) => update({ columns: block.columns.map((v, i) => i === column ? e.target.value : v) })} /></th>)}</tr></thead><tbody>{block.rows.map((row, index) => <tr key={index}>{row.map((value, column) => <td key={column}><input aria-label={`Linha ${index + 1}, coluna ${column + 1}`} value={value} onChange={(e) => update({ rows: block.rows.map((r, i) => i === index ? r.map((v, j) => j === column ? e.target.value : v) : r) })} /></td>)}</tr>)}</tbody></table></div><div className="aria-actions"><Button type="button" disabled={block.columns.length >= 12} onClick={() => update({ columns: [...block.columns, 'Nova coluna'], rows: block.rows.map((r) => [...r, '']) })}>Adicionar coluna</Button><Button type="button" disabled={block.rows.length >= 100} onClick={() => update({ rows: [...block.rows, block.columns.map(() => '')] })}>Adicionar linha</Button><Button type="button" disabled={block.columns.length <= 1} onClick={() => update({ columns: block.columns.slice(0, -1), rows: block.rows.map((r) => r.slice(0, -1)) })}>Remover última coluna</Button><Button type="button" disabled={!block.rows.length} onClick={() => update({ rows: block.rows.slice(0, -1) })}>Remover última linha</Button></div></div>;
}
function Select({ label, value, onChange, options }) {
  return <label>{label}<select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Selecione</option>{options.map((v) => <option key={v._id} value={v._id}>{v.data.title}</option>)}</select></label>;
}
export default function AriaBlockEditor({ blocks, onChange, entities, assets, epoch }) {
  function change(index, value) { onChange(blocks.map((b, i) => i === index ? { ...b, ...value } : b)); }
  return <div>{blocks.map((block, index) => {
    const update = (value) => change(index, value);
    return <fieldset className="aria-block-editor" key={block.id}><legend>{index + 1}. {blockNames[block.type]}</legend>
      <div className="aria-actions"><Button type="button" disabled={index === 0} aria-label={`Subir bloco ${index + 1}`} onClick={() => onChange(moveBlock(blocks, index, -1))}>↑ Subir</Button><Button type="button" disabled={index === blocks.length - 1} aria-label={`Descer bloco ${index + 1}`} onClick={() => onChange(moveBlock(blocks, index, 1))}>↓ Descer</Button><Button type="button" className="secondary" onClick={() => { if (window.confirm('Remover este bloco do rascunho?')) onChange(blocks.filter((b) => b.id !== block.id)); }}>Remover bloco</Button></div>
      {block.type === 'paragraph' && <Suspense fallback={<p>Carregando editor…</p>}><RichText key={block.id + ':' + epoch} value={block.content} onChange={(content) => update({ content })} entities={entities} /></Suspense>}
      {Object.hasOwn(block, 'text') && <label>Texto<textarea rows={4} value={block.text} onChange={(e) => update({ text: e.target.value })} /></label>}
      {block.type === 'heading' && <label>Nível<select value={block.level} onChange={(e) => update({ level: Number(e.target.value) })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
      {block.type === 'list' && <><label><input type="checkbox" checked={block.ordered} onChange={(e) => update({ ordered: e.target.checked })} /> Lista numerada</label><label>Um item por linha<textarea value={block.items.join('\n')} onChange={(e) => update({ items: e.target.value.split('\n') })} /></label></>}
      {Object.hasOwn(block, 'assetId') && <Select label="Imagem cadastrada" value={block.assetId} onChange={(assetId) => update({ assetId })} options={assets} />}
      {block.type === 'gallery' && <fieldset><legend>Imagens da galeria</legend>{assets.map((asset) => <label key={asset._id}><input type="checkbox" checked={block.assetIds.includes(asset._id)} onChange={(e) => update({ assetIds: e.target.checked ? [...block.assetIds, asset._id] : block.assetIds.filter((id) => id !== asset._id) })} />{asset.data.title}</label>)}</fieldset>}
      {Object.hasOwn(block, 'entityId') && <Select label="Entidade referenciada" value={block.entityId} onChange={(entityId) => update({ entityId })} options={entities} />}
      {block.type === 'timeline' && <fieldset><legend>Acontecimentos cadastrados</legend>{entities.filter((e) => ['event', 'period'].includes(e.data.kind)).map((entity) => <label key={entity._id}><input type="checkbox" checked={block.entityIds.includes(entity._id)} onChange={(e) => update({ entityIds: e.target.checked ? [...block.entityIds, entity._id] : block.entityIds.filter((id) => id !== entity._id) })} />{entity.data.title}</label>)}</fieldset>}
      {['caption', 'attribution', 'summary', 'title'].filter((key) => Object.hasOwn(block, key)).map((key) => <label key={key}>{{ caption: 'Legenda', attribution: 'Atribuição', summary: 'Título da seção', title: 'Título' }[key]}<input value={block[key]} onChange={(e) => update({ [key]: e.target.value })} /></label>)}
      {block.type === 'table' && <TableEditor block={block} update={update} />}
    </fieldset>;
  })}<label>Adicionar bloco<select defaultValue="" onChange={(e) => { if (e.target.value) onChange([...blocks, newBlock(e.target.value)]); e.target.value = ''; }}><option value="">Escolha o tipo de conteúdo</option>{Object.entries(blockNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div>;
}
