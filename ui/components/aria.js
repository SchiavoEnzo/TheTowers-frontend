export const kindNames = { universe: 'Universo', world: 'Mundo', kingdom: 'Reino', territory: 'Território', location: 'Localidade', character: 'Personagem', species: 'Espécie', faction: 'Organização', government: 'Governo', technology: 'Tecnologia', 'magic-system': 'Sistema mágico', article: 'Artigo', document: 'Documento', event: 'Acontecimento', period: 'Período histórico', calendar: 'Calendário', source: 'Fonte', 'campaign-reference': 'Referência de campanha' };
export const canonNames = { CONFIRMED: 'Confirmado', PROPOSED: 'Proposto', INFERRED: 'Inferido', UNKNOWN: 'Desconhecido', DISPUTED: 'Contestado', DEPRECATED: 'Superado' };
export const blockNames = { heading: 'Título', paragraph: 'Texto formatado', list: 'Lista', image: 'Imagem', gallery: 'Galeria', quote: 'Citação', table: 'Tabela', note: 'Nota', divider: 'Divisor', callout: 'Bloco informativo', reference: 'Referência a entidade', timeline: 'Acontecimentos relacionados', map: 'Referência cartográfica', details: 'Seção recolhível', attachment: 'Anexo de imagem' };
export function newBlock(type, id = crypto.randomUUID()) {
  const values = { heading: { text: 'Título da seção', level: 2 }, paragraph: { content: [] }, list: { ordered: false, items: [''] }, image: { assetId: '', caption: '' }, gallery: { assetIds: [], caption: '' }, quote: { text: '', attribution: '' }, table: { columns: ['Coluna 1', 'Coluna 2'], rows: [['', '']] }, note: { text: '' }, divider: {}, callout: { text: '', tone: 'info' }, reference: { entityId: '' }, timeline: { entityIds: [] }, map: { entityId: '' }, details: { summary: 'Detalhes', text: '' }, attachment: { assetId: '', title: 'Anexo' } };
  if (!Object.hasOwn(values, type)) throw new Error('Tipo de bloco desconhecido.');
  return { id, type, ...structuredClone(values[type]) };
}
export function moveBlock(blocks, index, direction) {
  const target = index + direction;
  if (index < 0 || index >= blocks.length || target < 0 || target >= blocks.length) return blocks;
  const next = [...blocks]; [next[index], next[target]] = [next[target], next[index]]; return next;
}
export const blankEntity = () => ({ kind: 'article', title: '', subtitle: '', summary: '', aliases: [], category: '', parentId: null, worldId: null, coverId: null, recordRef: null, realAuthor: '', fictionalAuthor: '', institutionId: null, fictionalCreationDate: '', fictionalDate: '', fictionalEndDate: '', perspective: 'objective' });
export function toRichDoc(content = []) {
  const paragraphs = [{ type: 'paragraph', content: [] }];
  for (const span of content) {
    const pieces = span.text.split('\n');
    pieces.forEach((text, index) => {
      if (index) paragraphs.push({ type: 'paragraph', content: [] });
      if (text) paragraphs.at(-1).content.push({ type: 'text', text, marks: [
        ...(span.marks ?? []).map((type) => ({ type })), ...(span.entityId ? [{ type: 'ariaReference', attrs: { entityId: span.entityId } }] : [])] });
    });
  }
  return { type: 'doc', content: paragraphs };
}
export function fromRichDoc(doc) {
  const result = [];
  for (const [index, paragraph] of (doc.content ?? []).entries()) {
    if (index) result.push({ text: '\n', marks: [], entityId: null });
    for (const node of paragraph.content ?? []) {
      if (node.type === 'hardBreak') { result.push({ text: '\n', marks: [], entityId: null }); continue; }
      if (node.type !== 'text') continue;
      const marks = node.marks ?? [];
      result.push({ text: node.text, marks: marks.map(({ type }) => type).filter((type) => ['bold', 'italic', 'strike', 'code', 'underline'].includes(type)), entityId: marks.find(({ type }) => type === 'ariaReference')?.attrs.entityId ?? null });
    }
  }
  return result;
}
